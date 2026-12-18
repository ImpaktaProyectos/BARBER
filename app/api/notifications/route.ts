import { json, err } from '@/lib/helpers';
import { store } from '@/lib/store';
import { currentBusiness } from '@/lib/auth';
import { NOTIF_DEFAULTS } from '@/lib/notifications';
import { whatsappPublicStatus } from '@/lib/whatsapp';
import { pushPublicStatus, processPushQueue } from '@/lib/push';
import { processQueuesSoon } from '@/lib/queues';
export const dynamic = 'force-dynamic';
const merged = (b: any) => NOTIF_DEFAULTS.map((t) => ({
  ...t,
  text: b.notifications?.[t.key]?.text ?? t.text,
  enabled: b.notifications?.[t.key]?.enabled ?? true,
}));
function validReviewUrl(v: any): string | null | undefined {
  if (v === undefined) return undefined;
  if (v === null || (typeof v === 'string' && !v.trim())) return null;
  if (typeof v !== 'string' || v.trim().length > 500) return undefined;
  try {
    const u = new URL(v.trim());
    if (!['http:', 'https:'].includes(u.protocol) || !u.hostname.includes('.')) return undefined;
    return u.toString();
  } catch { return undefined; }
}
export async function GET() {
  processQueuesSoon(); // recordatorios puntuales también con tráfico normal
  const b = await currentBusiness(); if (!b) return err('Sin sesión.', 401);
  await processPushQueue().catch(() => null); // oportunista: si el dueño abre el panel, sale lo vencido
  const subs = await store.listPushSubs(b.id);
  return json({
    templates: merged(b), ownerPhone: b.ownerPhone || '', reviewUrl: b.reviewUrl || '',
    automatic: whatsappPublicStatus(b.slug),
    push: { ...pushPublicStatus(), panelDevices: subs.filter((s) => s.audience === 'panel').length, clientDevices: subs.filter((s) => s.audience === 'client').length },
    queue: (await store.listWhatsApp(b.id)).map(q => ({ templateKey: q.templateKey, sendAt: q.sendAt, status: q.status })),
    pushQueue: (await store.listPushQueue(b.id)).map(q => ({ templateKey: q.templateKey, sendAt: q.sendAt, status: q.status })),
  });
}
export async function PATCH(req: Request) {
  const b = await currentBusiness(); if (!b) return err('Sin sesión.', 401);
  const d = await req.json().catch(() => ({}));
  const reviewUrl = validReviewUrl(d.reviewUrl);
  if (d.reviewUrl !== undefined && reviewUrl === undefined) return err('El enlace de reseñas no es una URL válida (debe empezar por https://).');
  if (d.templates !== undefined || d.ownerPhone !== undefined) {
    const out: any = {};
    for (const t of NOTIF_DEFAULTS) {
      const v = d.templates?.[t.key];
      out[t.key] = { text: typeof v?.text === 'string' && v.text.trim() ? v.text.slice(0, 1000) : (b.notifications?.[t.key]?.text ?? t.text), enabled: v?.enabled !== false };
    }
    const ownerPhone = typeof d.ownerPhone === 'string' ? d.ownerPhone.replace(/[^\d+ ]/g, '').slice(0, 20) : (b.ownerPhone || null);
    await store.updateNotifications(b.id, out, ownerPhone || null);
  }
  if (reviewUrl !== undefined) await store.updateReviewUrl(b.id, reviewUrl);
  const updated = await store.businessById(b.id);
  return json({ templates: updated ? merged(updated) : [], ownerPhone: updated?.ownerPhone || '', reviewUrl: updated?.reviewUrl || '' });
}
