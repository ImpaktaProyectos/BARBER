import { json, err } from '@/lib/helpers';
import { store, uid } from '@/lib/store';
import { currentBusiness } from '@/lib/auth';
export const dynamic = 'force-dynamic';
export async function GET() {
  const b = await currentBusiness(); if (!b) return err('Sin sesión.', 401);
  return json({ services: await store.listServices(b.id) });
}
export async function POST(req: Request) {
  const b = await currentBusiness(); if (!b) return err('Sin sesión.', 401);
  const d = await req.json().catch(() => ({}));
  if (!d.name?.trim()) return err('El servicio necesita nombre.');
  const s = await store.createService({
    id: uid(), businessId: b.id, name: d.name.trim(),
    priceCents: Math.max(0, Math.round(Number(d.price ?? 0) * 100)),
    durationMin: Math.min(480, Math.max(5, Number(d.durationMin ?? 30))),
    featured: !!d.featured,
    offerPriceCents: d.offerPrice != null && d.offerPrice !== '' ? Math.max(0, Math.round(Number(d.offerPrice) * 100)) : null,
    active: d.active !== false,
  });
  return json({ service: s }, 201);
}
