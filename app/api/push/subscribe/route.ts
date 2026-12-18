import { json, err } from '@/lib/helpers';
import { store, uid } from '@/lib/store';
import { currentBusiness } from '@/lib/auth';
import { enqueueClientPush, processPushQueue, pushConfigured } from '@/lib/push';
export const dynamic = 'force-dynamic';
const b64len = (s: any) => { try { return typeof s === 'string' ? Buffer.from(s.replace(/-/g,'+').replace(/_/g,'/'), 'base64').length : 0; } catch { return 0; } };
export async function POST(req: Request) {
  const d = await req.json().catch(() => ({}));
  const sub = d.subscription || {};
  if (typeof sub.endpoint !== 'string' || !sub.endpoint.startsWith('https://') || sub.endpoint.length > 2000) return err('Suscripción no válida.');
  if (b64len(sub.keys?.p256dh) !== 65 || b64len(sub.keys?.auth) < 16) return err('Claves de suscripción no válidas.');
  let business = null, appointment = null, audience = 'panel';
  if (d.audience === 'client') {
    audience = 'client';
    business = d.slug ? await store.businessBySlug(String(d.slug)) : null;
    if (!business) return err('Peluquería no encontrada.', 404);
    const code = String(d.code || '').trim().toUpperCase();
    // Sin cuenta y sin código: suscripción al salón. Al reservar, el código la liga a la cita y programa recordatorios.
    if (code) {
      appointment = (await store.listAppointments(business.id)).find((a) => a.code === code && a.status !== 'cancelled') || null;
      if (!appointment) return err('No encontramos esa reserva.', 404);
    }
  } else {
    business = await currentBusiness();
    if (!business) return err('Sin sesión.', 401);
  }
  const saved = await store.upsertPushSub({
    id: uid(), businessId: business.id, audience, endpoint: sub.endpoint,
    p256dh: sub.keys.p256dh, auth: sub.keys.auth,
    appointmentId: appointment?.id ?? null, clientPhone: appointment?.clientPhone ?? null,
    userAgent: (req.headers.get('user-agent') || '').slice(0, 300) || null,
    active: true, createdAt: new Date().toISOString(), lastSeenAt: new Date().toISOString(),
  });
  let queued = 0;
  if (audience === 'client' && appointment) {
    const svc = await store.getService(business.id, appointment.serviceId);
    queued = (await enqueueClientPush(business, appointment, svc?.name || 'tu servicio', `${new URL(req.url).origin}/${business.slug}`, saved)).length;
  }
  const processed = await processPushQueue().catch(() => null);
  return json({ ok: true, audience, configured: pushConfigured(), queued, push: processed,
    note: pushConfigured() ? 'Dispositivo suscrito.' : 'Suscripción guardada, pero el servidor aún no tiene claves VAPID: no saldrá ninguna notificación hasta activarlas.' }, 201);
}
