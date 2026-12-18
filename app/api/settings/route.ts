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
  const brand: any = {};
  if (typeof d.themeColor === 'string') brand.themeColor = /^#[0-9a-f]{6}$/i.test(d.themeColor) ? d.themeColor : null;
  if (typeof d.address === 'string') brand.address = d.address.trim().slice(0, 200) || null;
  if (typeof d.coverUrl === 'string') brand.coverUrl = /^https:\/\//.test(d.coverUrl.trim()) ? d.coverUrl.trim().slice(0, 500) : null;
  if (typeof d.ownerName === 'string') brand.ownerName = d.ownerName.trim().slice(0, 80) || null;
  if (typeof d.professionals === 'string') brand.professionals = d.professionals.split(',').map((x: string) => x.trim().slice(0, 60)).filter(Boolean).slice(0, 20);
  if (Object.keys(brand).length) await store.updateBranding(b.id, brand);
  const updated = await store.businessById(b.id);
  return json({ business: updated ? publicBusiness(updated) : null });
}
