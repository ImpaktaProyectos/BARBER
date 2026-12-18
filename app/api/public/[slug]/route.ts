import { json, err } from '@/lib/helpers';
import { store } from '@/lib/store';
export const dynamic = 'force-dynamic';
export async function GET(_req: Request, { params }: { params: { slug: string } }) {
  const b = await store.businessBySlug(params.slug);
  if (!b) return err('Peluquería no encontrada.', 404);
  const services = await store.listServices(b.id, true);
  return json({ business: { name: b.name, slug: b.slug, openHour: b.openHour, closeHour: b.closeHour, openDays: b.openDays, themeColor: b.themeColor ?? null, address: b.address ?? null, coverUrl: b.coverUrl ?? null }, services });
}
