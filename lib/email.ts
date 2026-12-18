// Correos corporativos personalizados por salón vía Resend.
// Remitente: "Nombre del salón <slug@EMAIL_DOMAIN>" si hay dominio propio verificado
// (EMAIL_DOMAIN o dominio de EMAIL_FROM); reply-to = correo del salón.
// Sin RESEND_API_KEY / dominio no se envía nada: estado real skipped_*, nunca simulado.
import { buildIcs, calendarLinks, type CalEvent } from './calendar';
export type EmailStatus = 'sent' | 'skipped_no_email' | 'skipped_no_key' | 'skipped_no_from' | 'error';
export type EmailResult = { status: EmailStatus; id?: string; error?: string; from?: string };
export type SalonBrand = { name: string; slug?: string; email?: string; themeColor?: string|null; address?: string|null; coverUrl?: string|null; reviewUrl?: string|null };
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c] as string));
export function emailDomain(): string {
  if (process.env.EMAIL_DOMAIN) return process.env.EMAIL_DOMAIN.trim().toLowerCase();
  const m = (process.env.EMAIL_FROM || '').match(/@([a-z0-9.-]+\.[a-z]{2,})/i);
  return m ? m[1].toLowerCase() : '';
}
export const emailConfigured = () => !!(process.env.RESEND_API_KEY && emailDomain());
export function salonFrom(b: SalonBrand): string {
  const domain = emailDomain();
  const local = (b.slug || 'citas').toLowerCase().replace(/[^a-z0-9._-]/g, '-').slice(0, 40) || 'citas';
  const name = b.name.replace(/["<>]/g, '').trim() || 'MAVIA HAIR';
  return domain ? `${name} <${local}@${domain}>` : (process.env.EMAIL_FROM || '');
}
type Attachment = { filename: string; content: string; content_type: string };
export async function sendEmail(to: string|null|undefined, subject: string, html: string, text: string,
  opts: { brand?: SalonBrand; attachments?: Attachment[]; headers?: Record<string,string> } = {}): Promise<EmailResult> {
  if (!to) return { status: 'skipped_no_email' };
  if (!process.env.RESEND_API_KEY) return { status: 'skipped_no_key' };
  const from = opts.brand ? salonFrom(opts.brand) : (process.env.EMAIL_FROM || '');
  if (!from || !emailDomain()) return { status: 'skipped_no_from' };
  const replyTo = opts.brand?.email || process.env.EMAIL_REPLY_TO || undefined;
  try {
    const r = await fetch('https://api.resend.com/emails', { method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [to], subject, html, text,
        ...(replyTo ? { reply_to: replyTo } : {}),
        ...(opts.attachments?.length ? { attachments: opts.attachments } : {}),
        ...(opts.headers ? { headers: opts.headers } : {}) }) });
    const data: any = await r.json().catch(() => ({}));
    if (!r.ok) return { status: 'error', error: data?.message || `HTTP ${r.status}`, from };
    return { status: 'sent', id: data.id, from };
  } catch (e: any) { return { status: 'error', error: e?.message || 'network', from }; }
}
const color = (b: SalonBrand) => /^#[0-9a-f]{6}$/i.test(b.themeColor || '') ? b.themeColor! : '#2451DC';
function layout(b: SalonBrand, title: string, bodyHtml: string, cta?: { label: string; url: string }) {
  const c = color(b);
  return `<!doctype html><html lang="es"><body style="margin:0;background:#F4F6F9;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#151D2B">
<div style="max-width:560px;margin:0 auto;padding:24px 16px">
 ${b.coverUrl ? `<img src="${esc(b.coverUrl)}" alt="" style="width:100%;height:150px;object-fit:cover;border-radius:18px 18px 0 0;display:block">` : ''}
 <div style="background:#fff;border-radius:${b.coverUrl ? '0 0 18px 18px' : '18px'};padding:28px 24px;border:1px solid #E1E6EE">
  <div style="width:44px;height:44px;border-radius:12px;background:${c};color:#fff;font-size:20px;font-weight:700;text-align:center;line-height:44px">${esc(b.name.slice(0,1).toUpperCase())}</div>
  <p style="margin:14px 0 2px;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#586579">${esc(b.name)}</p>
  <h1 style="margin:0 0 14px;font-size:24px;line-height:1.25">${esc(title)}</h1>
  ${bodyHtml}
  ${cta ? `<p style="margin:22px 0 0"><a href="${esc(cta.url)}" style="display:inline-block;background:${c};color:#fff;text-decoration:none;font-weight:600;padding:13px 22px;border-radius:12px">${esc(cta.label)}</a></p>` : ''}
  ${b.reviewUrl ? `<p style="margin:18px 0 0;font-size:14px"><a href="${esc(b.reviewUrl)}" style="color:${c}">¿Nos dejas una reseña? ⭐</a></p>` : ''}
  <p style="margin:22px 0 0;font-size:12px;color:#586579">${esc(b.name)}${b.address ? ' · ' + esc(b.address) : ''}<br>Reservas con MAVIA HAIR · Responde a este correo y te lee el salón.</p>
 </div></div></body></html>`;
}
const row = (k: string, v: string) => `<p style="margin:6px 0;font-size:16px"><span style="color:#586579">${esc(k)}:</span> <b>${esc(v)}</b></p>`;
const fechaEs = (date: string, time: string) => {
  try { return new Date(date + 'T12:00:00Z').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Madrid' }) + ' a las ' + time; }
  catch { return `${date} a las ${time}`; }
};
export type BookingMail = { to?: string|null; clientName: string; brand: SalonBrand; service: string;
  date: string; time: string; endTime?: string; startMin: number; endMin: number; code: string;
  appointmentId: string; origin: string; cancelled?: boolean };
function calFor(o: BookingMail): CalEvent {
  return { uid: `${o.appointmentId}@mavia-hair`, title: `${o.service} · ${o.brand.name}`,
    description: `Cita de ${o.clientName} en ${o.brand.name}. Código privado: ${o.code}. Gestiona tu cita: ${o.origin}/${o.brand.slug || ''}`,
    location: o.brand.address || o.brand.name, url: `${o.origin}/${o.brand.slug || ''}`,
    date: o.date, startMin: o.startMin, endMin: o.endMin, organizerName: o.brand.name,
    organizerEmail: emailDomain() ? `${o.brand.slug || 'citas'}@${emailDomain()}` : o.brand.email,
    attendeeName: o.clientName, attendeeEmail: o.to, method: o.cancelled ? 'CANCEL' : 'REQUEST' };
}
export function bookingCalendar(o: BookingMail) {
  const icsUrl = `${o.origin}/api/public/${o.brand.slug}/calendar?code=${encodeURIComponent(o.code)}`;
  return calendarLinks(calFor(o), icsUrl);
}
export function sendBookingConfirmation(o: BookingMail) {
  const links = bookingCalendar(o);
  const title = o.cancelled ? 'Tu cita se ha cancelado' : 'Reserva confirmada';
  const body = `<p style="font-size:16px;margin:0 0 12px">Hola ${esc(o.clientName)}, ${o.cancelled ? 'tu cita ha quedado cancelada.' : 'tu cita está confirmada. Te esperamos.'}</p>`
    + row('Servicio', o.service) + row('Cuándo', fechaEs(o.date, o.time)) + row('Dónde', o.brand.address || o.brand.name)
    + row('Código privado', o.code)
    + (o.cancelled ? '' : `<p style="font-size:14px;margin:16px 0 0">Añádela a tu calendario en un toque (con recordatorios 24 h y 2 h antes):<br>
       <a href="${esc(links.ics)}">Apple / Android (.ics)</a> · <a href="${esc(links.google)}">Google Calendar</a> · <a href="${esc(links.outlook)}">Outlook</a><br>
       <span style="color:#586579">También va adjunta a este correo: toca el adjunto y se guarda sola.</span></p>`);
  const text = [`Hola ${o.clientName}, ${o.cancelled ? 'tu cita ha quedado cancelada.' : 'tu cita está confirmada.'}`,
    `${o.service} en ${o.brand.name}`, fechaEs(o.date, o.time), `Código privado: ${o.code}`,
    o.cancelled ? '' : `Añadir al calendario: ${links.ics}\nGoogle: ${links.google}`].filter(Boolean).join('\n');
  const ics = buildIcs(calFor(o));
  return sendEmail(o.to, `${o.cancelled ? 'Cita cancelada' : 'Cita confirmada'} · ${o.brand.name} · ${o.date} ${o.time}`,
    layout(o.brand, title, body, { label: o.cancelled ? 'Reservar otra cita' : 'Gestionar mi cita', url: `${o.origin}/${o.brand.slug || ''}` }), text,
    { brand: o.brand, attachments: [{ filename: 'cita.ics', content: Buffer.from(ics).toString('base64'), content_type: `text/calendar; method=${o.cancelled ? 'CANCEL' : 'REQUEST'}; charset=utf-8` }] });
}
export function sendWaitlistOffer(o: { to?: string|null; clientName: string; brand: SalonBrand; service?: string; date: string; time: string; expiresAt: string; origin: string }) {
  const exp = new Date(o.expiresAt).toLocaleString('es-ES', { timeZone: 'Europe/Madrid' });
  const body = `<p style="font-size:16px">Hola ${esc(o.clientName)}, se ha liberado un hueco para ti.</p>`
    + row('Cuándo', fechaEs(o.date, o.time)) + (o.service ? row('Servicio', o.service) : '')
    + `<p style="font-size:14px">La oferta caduca el ${esc(exp)}. Confírmala antes de que pase a la siguiente persona de la lista.</p>`;
  return sendEmail(o.to, `Hueco libre · ${o.brand.name} · ${o.date} ${o.time}`,
    layout(o.brand, 'Se ha liberado un hueco', body, { label: 'Ver y reservar', url: `${o.origin}/${o.brand.slug || ''}` }),
    `Hola ${o.clientName}, hueco libre en ${o.brand.name}: ${fechaEs(o.date, o.time)}. Caduca el ${exp}.`,
    { brand: o.brand });
}
export function sendOtpEmail(o: { brand: SalonBrand; code: string; purpose: string }) {
  const what = o.purpose === 'login' ? 'entrar en tu panel desde un dispositivo no reconocido'
    : o.purpose === 'recovery' ? 'restablecer tu contraseña'
    : o.purpose === 'password_change' ? 'cambiar tu contraseña' : 'confirmar una acción sensible';
  const body = `<p style="font-size:16px">Tu código para ${esc(what)} es:</p>
    <p style="font-size:34px;font-weight:700;letter-spacing:8px;margin:14px 0">${esc(o.code)}</p>
    <p style="font-size:14px;color:#586579">Caduca en 10 minutos y solo sirve una vez. Si no has sido tú, cambia tu contraseña cuanto antes y no compartas este código con nadie.</p>`;
  return sendEmail(o.brand.email, `Tu código de acceso · ${o.brand.name}: ${o.code}`,
    layout(o.brand, 'Código de verificación', body),
    `Tu código para ${what} en ${o.brand.name} es ${o.code}. Caduca en 10 minutos, un solo uso.`,
    { brand: o.brand });
}
