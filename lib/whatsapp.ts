// WhatsApp directo vía Cloud API de Meta (graph.facebook.com), sin GoHighLevel.
// SOLO SERVIDOR: los tokens viven en variables de entorno, nunca llegan al cliente.
// Config por salón: WHATSAPP_SALONS_JSON = {"<slug>":{"phoneNumberId":"...","token":"...","wabaId":"...","templates":{"confirmacion":"mavia_confirmacion_es"}}}
// Piloto de 1 número: WHATSAPP_PHONE_NUMBER_ID + WHATSAPP_ACCESS_TOKEN (vale para cualquier salón sin config propia).
// Sin credenciales no se envía nada: estado real skipped_no_credentials, nunca simulado.
import { store, uid, type Business, type Appointment, type WaQueueItem } from './store';
import { NOTIF_DEFAULTS } from './notifications';

export type WaStatus = 'sent' | 'skipped_no_credentials' | 'skipped_no_phone' | 'error';
export type WaResult = { status: WaStatus; messageId?: string; error?: string };
type SalonCfg = { phoneNumberId?: string; token?: string; wabaId?: string; templates?: Record<string, string> };

const graphVersion = () => process.env.WHATSAPP_GRAPH_VERSION || 'v23.0';
function salonCfg(slug: string): SalonCfg {
  try { const all = JSON.parse(process.env.WHATSAPP_SALONS_JSON || '{}'); if (all[slug]) return all[slug]; } catch { /* JSON inválido: se trata como sin config */ }
  if (process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.WHATSAPP_ACCESS_TOKEN)
    return { phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID, token: process.env.WHATSAPP_ACCESS_TOKEN, wabaId: process.env.WHATSAPP_WABA_ID };
  return {};
}
export const whatsappConfigured = (slug: string) => { const c = salonCfg(slug); return !!(c.phoneNumberId && c.token); };
// Estado público seguro para el panel: jamás token ni phoneNumberId completo.
export const whatsappPublicStatus = (slug: string) => {
  const c = salonCfg(slug); const connected = !!(c.phoneNumberId && c.token);
  return { connected, provider: 'WhatsApp Cloud API (Meta, directo)', note: connected ? 'Conectado: los avisos automáticos salen por la Cloud API de Meta.' : 'Sin conectar: hoy el envío es en un toque con wa.me. Para automático directo hace falta el número en la Cloud API de Meta (ver guía).' };
};
// Categoría Meta por aviso: utilidad = ligado a una cita pedida; marketing = invitación a volver.
const MARKETING = new Set(['gracias_resena', 'proximo_corte', 'mantenimiento_color', 'inactivo', 'cumpleanos']);
export const waCategory = (key: string) => (MARKETING.has(key) ? 'marketing' : 'utility');
export const waTemplateName = (slug: string, key: string) => salonCfg(slug).templates?.[key] || `mavia_${key}_es`;
export const normalizePhone = (phone: string) => { const d = (phone || '').replace(/\D/g, ''); return d.length === 9 ? '34' + d : d; };
// Parámetros posicionales {{1}}.. en el orden en que aparecen las variables del texto editable.
export function templateParams(text: string, vars: Record<string, string>): string[] {
  const seen: string[] = [];
  for (const m of text.matchAll(/\{(\w+)\}/g)) if (!seen.includes(m[1])) seen.push(m[1]);
  return seen.map((k) => vars[k] ?? '');
}

export async function sendWhatsAppTemplate(o: { slug: string; to: string; templateKey: string; text: string; vars: Record<string, string>; language?: string }): Promise<WaResult> {
  const cfg = salonCfg(o.slug);
  const to = normalizePhone(o.to);
  if (!to) return { status: 'skipped_no_phone' };
  if (!cfg.phoneNumberId || !cfg.token) { console.log(`[whatsapp] no enviado (sin credenciales) plantilla ${o.templateKey}`); return { status: 'skipped_no_credentials' }; }
  const params = templateParams(o.text, o.vars);
  try {
    const r = await fetch(`https://graph.facebook.com/${graphVersion()}/${cfg.phoneNumberId}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cfg.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messaging_product: 'whatsapp', recipient_type: 'individual', to, type: 'template',
        template: { name: waTemplateName(o.slug, o.templateKey), language: { code: o.language || 'es' },
          ...(params.length ? { components: [{ type: 'body', parameters: params.map((p) => ({ type: 'text', text: p })) }] } : {}) },
      }),
    });
    const data: any = await r.json().catch(() => ({}));
    if (!r.ok) { console.error('[whatsapp] Meta error', r.status, data?.error?.message || ''); return { status: 'error', error: data?.error?.message || `HTTP ${r.status}` }; }
    return { status: 'sent', messageId: data?.messages?.[0]?.id };
  } catch (e: any) { console.error('[whatsapp] fallo de red', e?.message); return { status: 'error', error: e?.message || 'network' }; }
}

/* ---------- Cola programada de recordatorios ---------- */
const fmtMin = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
// Fecha+hora de pared Europe/Madrid -> instante UTC (offset real vía Intl, con DST).
export function madridToUtc(date: string, startMin: number): Date {
  const [y, mo, d] = date.split('-').map(Number);
  const guess = Date.UTC(y, mo - 1, d, Math.floor(startMin / 60), startMin % 60);
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Madrid', hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(guess));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour') % 24, get('minute'));
  return new Date(guess - (asUtc - guess));
}
const tplOf = (b: Business, key: string) => {
  const def = NOTIF_DEFAULTS.find((t) => t.key === key)!;
  return { text: b.notifications?.[key]?.text ?? def.text, enabled: b.notifications?.[key]?.enabled ?? true };
};
// Encola confirmación inmediata + recordatorios 24h/2h desde las plantillas de Avisos.
// Idempotente por cita+aviso (dedupeKey): re-llamar no duplica.
export async function enqueueAppointmentWhatsApp(b: Business, a: Appointment, serviceName: string, link: string) {
  if (!a.clientPhone) return [];
  const vars = { nombre: a.clientName, salon: b.name, servicio: serviceName, fecha: a.date, hora: fmtMin(a.startMin), profesional: b.name, enlace: link, resenas: b.reviewUrl || link };
  const start = madridToUtc(a.date, a.startMin).getTime();
  const plan: [string, number][] = [['confirmacion', Date.now()], ['recordatorio_24h', start - 24 * 3600e3], ['recordatorio_2h', start - 2 * 3600e3]];
  const out: WaQueueItem[] = [];
  for (const [key, when] of plan) {
    const t = tplOf(b, key); if (!t.enabled) continue;
    if (key !== 'confirmacion' && when <= Date.now()) continue; // recordatorio ya pasado: no encolar
    out.push(await store.enqueueWhatsApp({
      id: uid(), businessId: b.id, slug: b.slug, appointmentId: a.id, templateKey: key, category: waCategory(key),
      toPhone: normalizePhone(a.clientPhone), text: t.text, vars, sendAt: new Date(when).toISOString(),
      status: 'pending', messageId: null, error: null, dedupeKey: `${a.id}:${key}`, createdAt: new Date().toISOString(),
    }));
  }
  return out;
}
// Procesa vencidos. Sin credenciales quedan 'skipped_no_credentials' (honesto, no se reintenta en bucle).
export async function processWhatsAppQueue(limit = 50) {
  const due = await store.dueWhatsApp(new Date().toISOString(), limit);
  const results: { id: string; status: string }[] = [];
  for (const item of due) {
    // Si la cita se canceló, el recordatorio no sale.
    if (item.appointmentId && item.templateKey.startsWith('recordatorio')) {
      const a = await store.getAppointment(item.businessId, item.appointmentId);
      if (!a || a.status === 'cancelled') { await store.updateWhatsApp(item.id, { status: 'cancelled' }); results.push({ id: item.id, status: 'cancelled' }); continue; }
    }
    const r = await sendWhatsAppTemplate({ slug: item.slug, to: item.toPhone, templateKey: item.templateKey, text: item.text, vars: item.vars });
    await store.updateWhatsApp(item.id, { status: r.status, messageId: r.messageId ?? null, error: r.error ?? null });
    results.push({ id: item.id, status: r.status });
  }
  return results;
}
