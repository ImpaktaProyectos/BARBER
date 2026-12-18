import { json, err } from '@/lib/helpers';
import { currentBusiness } from '@/lib/auth';
import { enqueueTestPush, processPushQueue, pushConfigured } from '@/lib/push';
export const dynamic = 'force-dynamic';
// Prueba SOLO a los dispositivos del panel de este salón (sesión obligatoria).
export async function POST() {
  const b = await currentBusiness(); if (!b) return err('Sin sesión.', 401);
  const queued = await enqueueTestPush(b);
  if (!queued.length) return json({ ok: false, status: 'no_subscriptions', configured: pushConfigured(), note: 'Este salón aún no tiene ningún dispositivo del panel suscrito. Activa las notificaciones en este móvil primero.' });
  const processed = await processPushQueue();
  const mine = processed.results.filter((r) => queued.some((q) => q.id === r.id));
  return json({ ok: mine.some((r) => r.status === 'sent'), configured: pushConfigured(), queued: queued.length, results: mine,
    note: pushConfigured() ? 'Prueba enviada a tus dispositivos suscritos.' : 'Sin claves VAPID en el servidor: la prueba queda en cola y no sale hasta activarlas.' });
}
