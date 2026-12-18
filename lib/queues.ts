// Procesado de colas de avisos (push + WhatsApp).
// Vercel Hobby: cron nativo solo 1 vez/día -> insuficiente para recordatorios 2 h.
// Capas reales: 1) inmediato al reservar/suscribirse, 2) oportunista (con freno)
// en tráfico normal de la app, 3) cron externo cada 5 min (GitHub Actions en el
// repo, secreto CRON_SECRET) llamando a /api/cron/notifications, 4) cron diario Vercel.
import { processPushQueue } from './push';
import { processWhatsAppQueue } from './whatsapp';
let lastRun = 0; let running = false;
export async function processQueues(force = false) {
  const now = Date.now();
  if (running || (!force && now - lastRun < 60_000)) return { skipped: true };
  running = true; lastRun = now;
  try {
    const push = await processPushQueue().catch((e: any) => ({ error: e?.message }));
    const whatsapp = await processWhatsAppQueue().catch(() => []);
    return { push, whatsapp: { processed: (whatsapp as any[]).length } };
  } finally { running = false; }
}
// Dispara sin bloquear la respuesta (fire-and-forget con freno de 60 s por instancia).
export function processQueuesSoon() { processQueues().catch(() => {}); }
