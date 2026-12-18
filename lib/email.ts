// Correos transaccionales vía Resend (API HTTPS, sin SDK).
// Sin RESEND_API_KEY o EMAIL_FROM no se envía nada y se devuelve el estado
// real (skipped_*), nunca se simula un envío.
export type EmailStatus = 'sent' | 'skipped_no_email' | 'skipped_no_key' | 'skipped_no_from' | 'error';
export type EmailResult = { status: EmailStatus; id?: string; error?: string };

export const emailConfigured = () => !!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

export async function sendEmail(to: string | null | undefined, subject: string, html: string, text: string): Promise<EmailResult> {
  if (!to) return { status: 'skipped_no_email' };
  if (!process.env.RESEND_API_KEY) { console.log(`[email] no enviado (sin RESEND_API_KEY): "${subject}"`); return { status: 'skipped_no_key' }; }
  if (!process.env.EMAIL_FROM) { console.log(`[email] no enviado (sin EMAIL_FROM): "${subject}"`); return { status: 'skipped_no_from' }; }
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, html, text }),
    });
    const data: any = await r.json().catch(() => ({}));
    if (!r.ok) { console.error('[email] Resend error', r.status, data?.message || ''); return { status: 'error', error: data?.message || `HTTP ${r.status}` }; }
    return { status: 'sent', id: data.id };
  } catch (e: any) {
    console.error('[email] fallo de red', e?.message);
    return { status: 'error', error: e?.message || 'network' };
  }
}

const wrap = (title: string, lines: string[]) =>
  `<div style="font-family:Arial,sans-serif;color:#17141f"><h2>${esc(title)}</h2>${lines.map((l) => `<p>${esc(l)}</p>`).join('')}<p style="color:#6b6478;font-size:13px">MAVIA HAIR</p></div>`;

export function sendBookingConfirmation(o: { to?: string | null; clientName: string; business: string; service: string; date: string; time: string; code: string }) {
  const lines = [`Hola ${o.clientName}, tu cita está confirmada.`, `${o.service} en ${o.business}`, `${o.date} a las ${o.time}`, `Tu código privado: ${o.code}`];
  return sendEmail(o.to, `Cita confirmada · ${o.business} · ${o.date} ${o.time}`, wrap('Reserva confirmada', lines), lines.join('\n'));
}

export function sendWaitlistOffer(o: { to?: string | null; clientName: string; business: string; date: string; time: string; expiresAt: string }) {
  const lines = [`Hola ${o.clientName}, se ha liberado un hueco en ${o.business}.`, `${o.date} a las ${o.time}`, `La oferta caduca el ${new Date(o.expiresAt).toLocaleString('es-ES', { timeZone: 'Europe/Madrid' })}. Contacta con la barbería para confirmarla antes de que pase al siguiente de la lista.`];
  return sendEmail(o.to, `Hueco libre · ${o.business} · ${o.date} ${o.time}`, wrap('Se ha liberado un hueco', lines), lines.join('\n'));
}
