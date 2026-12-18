import { json } from '@/lib/helpers';
import { store } from '@/lib/store';
export const dynamic = 'force-dynamic';
const norm = (s: string) => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export async function GET(req: Request) {
  const q = norm(new URL(req.url).searchParams.get('q') || '').trim();
  if (q.length < 2) return json({ results: [], hint: 'Escribe al menos 2 letras: nombre, ciudad o servicio.' });
  const terms = q.split(/\s+/).filter(Boolean);
  const businesses = await store.listBusinesses();
  const results = [];
  for (const b of businesses) {
    const services = await store.listServices(b.id, true);
    if (!services.length) continue;
    const hay = norm([b.name, b.slug.replace(/-/g, ' '), b.address || '', ...services.map((x) => x.name)].join(' '));
    if (!terms.every((t) => hay.includes(t))) continue;
    const prices = services.map((x) => x.offerPriceCents ?? x.priceCents);
    results.push({ name: b.name, slug: b.slug, address: b.address ?? null, themeColor: b.themeColor ?? null,
      coverUrl: b.coverUrl ?? null, services: services.slice(0, 4).map((x) => ({ id: x.id, name: x.name, durationMin: x.durationMin, priceCents: x.offerPriceCents ?? x.priceCents })),
      fromPriceCents: Math.min(...prices), serviceCount: services.length });
    if (results.length >= 30) break;
  }
  return json({ results });
}
