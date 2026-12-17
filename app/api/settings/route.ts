import { json, err } from '@/lib/helpers';
import { store } from '@/lib/store';
import { currentBusiness, publicBusiness } from '@/lib/auth';
export const dynamic = 'force-dynamic';
export async function PATCH(req: Request) {
  const b = await currentBusiness(); if (!b) return err('Sin sesión.', 401);
  const d = await req.json().catch(() => ({}));
  const openHour = Math.min(23, Math.max(0, Number(d.openHour ?? b.openHour)));
  const closeHour = Math.min(24, Math.max(openHour + 1, Number(d.closeHour ?? b.closeHour)));
  const openDays = Array.isArray(d.openDays) ? d.openDays.filter((x: any) => Number.isInteger(x) && x >= 0 && x <= 6) : b.openDays;
  await store.updateHours(b.id, openHour, closeHour, openDays);
  const updated = await store.businessById(b.id);
  return json({ business: updated ? publicBusiness(updated) : null });
}
