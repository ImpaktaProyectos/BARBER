import { json, err } from '@/lib/helpers';
import { store } from '@/lib/store';
import { currentBusiness } from '@/lib/auth';
export const dynamic = 'force-dynamic';
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const b = await currentBusiness(); if (!b) return err('Sin sesión.', 401);
  const d = await req.json().catch(() => ({}));
  const patch: any = {};
  if (d.name !== undefined) patch.name = String(d.name).trim();
  if (d.price !== undefined) patch.priceCents = Math.max(0, Math.round(Number(d.price) * 100));
  if (d.durationMin !== undefined) patch.durationMin = Math.min(480, Math.max(5, Number(d.durationMin)));
  if (d.featured !== undefined) patch.featured = !!d.featured;
  if (d.active !== undefined) patch.active = !!d.active;
  if (d.offerPrice !== undefined) patch.offerPriceCents = d.offerPrice === null || d.offerPrice === '' ? null : Math.max(0, Math.round(Number(d.offerPrice) * 100));
  const s = await store.updateService(b.id, params.id, patch);
  if (!s) return err('Servicio no encontrado.', 404);
  return json({ service: s });
}
