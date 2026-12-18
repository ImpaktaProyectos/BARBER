import { json } from '@/lib/helpers';
import { store, isTestBusiness } from '@/lib/store';
export const dynamic = 'force-dynamic';
const norm = (s: string) => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export async function GET(req: Request) {
  const q = norm(new URL(req.url).searchParams.get('q') || '').trim();
  if (q.length < 2) return json({ results: [], hint: 'Escribe al menos 2 letras: barbería, peluquero, ciudad o servicio.' });
  const terms = q.split(/\s+/).filter(Boolean);
  const businesses = await store.listBusinesses();
  const scored: any[] = [];
  for (const b of businesses) {
    if (isTestBusiness(b)) continue; // solo barberías reales
    const services = await store.listServices(b.id, true);
    if (!services.length) continue;
    const pros = [...new Set([...(b.professionals || []), ...(b.ownerName ? [b.ownerName] : [])])];
    const fields: [string, string][] = [
      ['salon', norm(b.name + ' ' + b.slug.replace(/-/g, ' '))],
      ['profesional', norm(pros.join(' '))],
      ['ciudad', norm(b.address || '')],
      ['servicio', norm(services.map((x) => x.name).join(' '))],
    ];
    const hay = fields.map((f) => f[1]).join(' ');
    if (!terms.every((t) => hay.includes(t))) continue;
    let score = 0; const matched = new Set<string>();
    for (const t of terms) for (const [kind, text] of fields) if (text.includes(t)) { matched.add(kind); score += kind === 'salon' || kind === 'profesional' ? 4 : kind === 'ciudad' ? 3 : 2; if (text.startsWith(t)) score += 2; }
    const prices = services.map((x) => x.offerPriceCents ?? x.priceCents);
    scored.push({ score, name: b.name, slug: b.slug, address: b.address ?? null, themeColor: b.themeColor ?? null,
      coverUrl: b.coverUrl ?? null, professionals: pros.slice(0, 4), matchedBy: [...matched],
      services: services.slice(0, 4).map((x) => ({ id: x.id, name: x.name, durationMin: x.durationMin, priceCents: x.offerPriceCents ?? x.priceCents })),
      fromPriceCents: Math.min(...prices), serviceCount: services.length });
  }
  scored.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  return json({ results: scored.slice(0, 30).map(({ score, ...r }) => r) });
}
