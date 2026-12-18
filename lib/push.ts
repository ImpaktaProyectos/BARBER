// Web Push (PWA) sin WhatsApp ni GoHighLevel. SOLO SERVIDOR.
// VAPID: VAPID_PUBLIC_KEY + VAPID_PRIVATE_KEY (+ VAPID_SUBJECT mailto: o https:).
// La clave privada nunca sale del servidor. Sin claves no se envía nada:
// estado honesto 'skipped_no_vapid' y la cola queda pendiente.
import crypto from 'crypto';
import { store, uid, type Business, type Appointment, type PushSubscription, type PushQueueItem } from './store';
import { NOTIF_DEFAULTS, fillTemplate } from './notifications';
import { madridToUtc } from './whatsapp';

const b64url = (b: Buffer) => b.toString('base64url');
const fromB64url = (s: string) => Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64');

export function vapidConfig() {
  const publicKey = process.env.VAPID_PUBLIC_KEY || process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || '';
  const privateKey = process.env.VAPID_PRIVATE_KEY || '';
  const subject = process.env.VAPID_SUBJECT || 'mailto:soporte@mavia-hair.vercel.app';
  let valid = false;
  try { valid = fromB64url(publicKey).length === 65 && fromB64url(publicKey)[0] === 4 && fromB64url(privateKey).length === 32; } catch { valid = false; }
  return { publicKey, privateKey, subject, configured: valid };
}
export const pushConfigured = () => vapidConfig().configured;
export const pushPublicStatus = () => {
  const c = vapidConfig();
  return { configured: c.configured, provider: 'Web Push (PWA)',
    note: c.configured ? 'Activo: los avisos salen como notificación web a los dispositivos suscritos.'
      : 'Sin activar en el servidor: faltan las claves VAPID (VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY). La suscripción se guarda, pero no saldrá ninguna notificación hasta ponerlas.' };
};

function vapidJwt(endpoint: string): string {
  const { publicKey, privateKey, subject } = vapidConfig();
  const pub = fromB64url(publicKey);
  const key = crypto.createPrivateKey({ key: { kty: 'EC', crv: 'P-256', d: privateKey, x: b64url(pub.subarray(1, 33)), y: b64url(pub.subarray(33, 65)) } as any, format: 'jwk' });
  const header = b64url(Buffer.from(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const payload = b64url(Buffer.from(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject })));
  const sig = crypto.sign('sha256', Buffer.from(`${header}.${payload}`), { key, dsaEncoding: 'ieee-p1363' });
  return `${header}.${payload}.${b64url(sig)}`;
}

// Cifrado aes128gcm RFC 8291 con crypto de Node (sin dependencias).
function encryptPayload(sub: PushSubscription, plaintext: string): Buffer {
  const uaPublic = fromB64url(sub.p256dh);
  const authSecret = fromB64url(sub.auth);
  const ecdh = crypto.createECDH('prime256v1');
  const asPublic = ecdh.generateKeys();
  const secret = ecdh.computeSecret(uaPublic);
  const prkKey = crypto.createHmac('sha256', authSecret).update(secret).digest();
  const keyInfo = Buffer.concat([Buffer.from('WebPush: info\0'), uaPublic, asPublic]);
  const ikm = crypto.createHmac('sha256', prkKey).update(Buffer.concat([keyInfo, Buffer.from([1])])).digest();
  const salt = crypto.randomBytes(16);
  const prk = crypto.createHmac('sha256', salt).update(ikm).digest();
  const cek = crypto.createHmac('sha256', prk).update(Buffer.concat([Buffer.from('Content-Encoding: aes128gcm\0'), Buffer.from([1])])).digest().subarray(0, 16);
  const nonce = crypto.createHmac('sha256', prk).update(Buffer.concat([Buffer.from('Content-Encoding: nonce\0'), Buffer.from([1])])).digest().subarray(0, 12);
  const cipher = crypto.createCipheriv('aes-128-gcm', cek, nonce);
  const body = Buffer.concat([cipher.update(Buffer.concat([Buffer.from(plaintext), Buffer.from([2])])), cipher.final(), cipher.getAuthTag()]);
  const rs = Buffer.alloc(4); rs.writeUInt32BE(4096);
  return Buffer.concat([salt, rs, Buffer.from([asPublic.length]), asPublic, body]);
}

export type PushResult = { status: 'sent' | 'skipped_no_vapid' | 'expired' | 'error'; httpStatus?: number; error?: string };
export async function sendPush(sub: PushSubscription, payload: { title: string; body: string; url: string; tag?: string }): Promise<PushResult> {
  const cfg = vapidConfig();
  if (!cfg.configured) return { status: 'skipped_no_vapid' };
  try {
    const r = await fetch(sub.endpoint, {
      method: 'POST',
      headers: {
        Authorization: `vapid t=${vapidJwt(sub.endpoint)}, k=${cfg.publicKey}`,
        'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream',
        TTL: '86400', Urgency: 'high',
        ...(payload.tag ? { Topic: crypto.createHash('sha256').update(payload.tag).digest('base64url').slice(0, 32) } : {}),
      },
      body: new Uint8Array(encryptPayload(sub, JSON.stringify(payload))),
    });
    if (r.status === 404 || r.status === 410) return { status: 'expired', httpStatus: r.status };
    if (!r.ok) return { status: 'error', httpStatus: r.status, error: `HTTP ${r.status}` };
    return { status: 'sent', httpStatus: r.status };
  } catch (e: any) { return { status: 'error', error: e?.message || 'network' }; }
}

/* ---------- Cola de avisos programados ---------- */
const fmtMin = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const tplOf = (b: Business, key: string) => {
  const def = NOTIF_DEFAULTS.find((t) => t.key === key)!;
  return { text: b.notifications?.[key]?.text ?? def.text, enabled: b.notifications?.[key]?.enabled ?? true, label: def.label };
};
const varsOf = (b: Business, a: Appointment, serviceName: string, link: string) => ({
  nombre: a.clientName, salon: b.name, servicio: serviceName, fecha: a.date, hora: fmtMin(a.startMin),
  profesional: b.name, enlace: link, resenas: b.reviewUrl || link,
});
async function enqueue(sub: PushSubscription, b: Business, a: Appointment | null, key: string, title: string, body: string, url: string, when: number) {
  return store.enqueuePush({
    id: uid(), businessId: b.id, subscriptionId: sub.id, appointmentId: a?.id ?? null, templateKey: key,
    title, body, url, sendAt: new Date(when).toISOString(), status: 'pending', attempts: 0, error: null,
    dedupeKey: `${sub.id}:${a?.id ?? 'panel'}:${key}:${key === 'prueba' ? Date.now() : ''}`, createdAt: new Date().toISOString(),
  });
}
// Cliente suscrito tras reservar: confirmación inmediata + recordatorios 24 h / 2 h.
export async function enqueueClientPush(b: Business, a: Appointment, serviceName: string, link: string, sub: PushSubscription) {
  const vars = varsOf(b, a, serviceName, link);
  const start = madridToUtc(a.date, a.startMin).getTime();
  const plan: [string, number][] = [['confirmacion', Date.now()], ['recordatorio_24h', start - 24 * 3600e3], ['recordatorio_2h', start - 2 * 3600e3]];
  const out: PushQueueItem[] = [];
  for (const [key, when] of plan) {
    const t = tplOf(b, key); if (!t.enabled) continue;
    if (key !== 'confirmacion' && when <= Date.now()) continue;
    out.push(await enqueue(sub, b, a, key, b.name, fillTemplate(t.text, vars), link, when));
  }
  return out;
}
// Dueño suscrito en el panel: aviso de nueva reserva a sus dispositivos.
export async function enqueuePanelNewBooking(b: Business, a: Appointment, serviceName: string, link: string) {
  const t = tplOf(b, 'nueva_reserva_dueno'); if (!t.enabled) return [];
  const subs = await store.listPushSubs(b.id, 'panel');
  const body = fillTemplate(t.text, varsOf(b, a, serviceName, link));
  const out: PushQueueItem[] = [];
  for (const sub of subs) out.push(await enqueue(sub, b, a, 'nueva_reserva_dueno', `Nueva reserva · ${b.name}`, body, '/panel', Date.now()));
  return out;
}
export async function enqueueTestPush(b: Business) {
  const subs = await store.listPushSubs(b.id, 'panel');
  const out: PushQueueItem[] = [];
  for (const sub of subs) out.push(await enqueue(sub, b, null, 'prueba', `Prueba · ${b.name}`, 'Si ves esto, las notificaciones web de MAVIA HAIR funcionan en este dispositivo.', '/panel', Date.now()));
  return out;
}
export async function processPushQueue(limit = 50) {
  const cfg = vapidConfig();
  const due = await store.duePush(new Date().toISOString(), limit);
  if (!cfg.configured) return { configured: false, processed: 0, pending: due.length, results: due.map((q) => ({ id: q.id, status: 'skipped_no_vapid' })) };
  const results: { id: string; status: string }[] = [];
  for (const item of due) {
    if (Date.now() - new Date(item.sendAt).getTime() > 12 * 3600e3) {
      await store.updatePush(item.id, { status: 'expired', error: 'aviso caducado' }); results.push({ id: item.id, status: 'expired' }); continue;
    }
    if (item.appointmentId && item.templateKey.startsWith('recordatorio')) {
      const a = await store.getAppointment(item.businessId, item.appointmentId);
      if (!a || a.status === 'cancelled') { await store.updatePush(item.id, { status: 'cancelled' }); results.push({ id: item.id, status: 'cancelled' }); continue; }
    }
    const sub = await store.getPushSub(item.subscriptionId);
    if (!sub || !sub.active) { await store.updatePush(item.id, { status: 'expired', error: 'sin suscripción activa' }); results.push({ id: item.id, status: 'expired' }); continue; }
    const r = await sendPush(sub, { title: item.title, body: item.body, url: item.url, tag: item.dedupeKey });
    if (r.status === 'sent') await store.updatePush(item.id, { status: 'sent', attempts: item.attempts + 1, error: null });
    else if (r.status === 'expired') { await store.deactivatePushSub(sub.id); await store.updatePush(item.id, { status: 'expired', attempts: item.attempts + 1, error: r.error ?? `HTTP ${r.httpStatus}` }); }
    else if (item.attempts + 1 < 3) await store.updatePush(item.id, { status: 'pending', attempts: item.attempts + 1, error: r.error ?? null, sendAt: new Date(Date.now() + 5 * 60e3).toISOString() });
    else await store.updatePush(item.id, { status: 'error', attempts: item.attempts + 1, error: r.error ?? null });
    results.push({ id: item.id, status: r.status });
  }
  return { configured: true, processed: results.length, pending: 0, results };
}
