import { json, err } from '@/lib/helpers';
import { store } from '@/lib/store';
import { currentBusiness } from '@/lib/auth';
import { NOTIF_DEFAULTS } from '@/lib/notifications';
export const dynamic = 'force-dynamic';
const merged = (b: any) => NOTIF_DEFAULTS.map((t) => ({
  ...t,
  text: b.notifications?.[t.key]?.text ?? t.text,
  enabled: b.notifications?.[t.key]?.enabled ?? true,
}));
export async function GET() {
  const b = await currentBusiness(); if (!b) return err('Sin sesión.', 401);
  return json({ templates: merged(b), ownerPhone: b.ownerPhone || '', automatic: { connected: false, provider: 'GoHighLevel / WhatsApp API', note: 'Sin conectar: hoy el envío es en un toque con wa.me.' } });
}
export async function PATCH(req: Request) {
  const b = await currentBusiness(); if (!b) return err('Sin sesión.', 401);
  const d = await req.json().catch(() => ({}));
  const out: any = {};
  for (const t of NOTIF_DEFAULTS) {
    const v = d.templates?.[t.key];
    out[t.key] = { text: typeof v?.text === 'string' && v.text.trim() ? v.text.slice(0, 1000) : t.text, enabled: v?.enabled !== false };
  }
  const ownerPhone = typeof d.ownerPhone === 'string' ? d.ownerPhone.replace(/[^\d+ ]/g, '').slice(0, 20) : (b.ownerPhone || null);
  await store.updateNotifications(b.id, out, ownerPhone || null);
  const updated = await store.businessById(b.id);
  return json({ templates: updated ? merged(updated) : [], ownerPhone: updated?.ownerPhone || '' });
}
