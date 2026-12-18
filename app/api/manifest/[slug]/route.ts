import { store } from '@/lib/store';
export const dynamic = 'force-dynamic';
export async function GET(_req: Request, { params }: { params: { slug: string } }) {
  const b = await store.businessBySlug(params.slug);
  if (!b) return new Response('No encontrado', { status: 404 });
  const color = /^#[0-9a-f]{6}$/i.test(b.themeColor || '') ? b.themeColor : '#2451DC';
  const icons: any[] = [
    { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ];
  if (b.coverUrl && /^https:\/\//.test(b.coverUrl)) icons.unshift({ src: b.coverUrl, sizes: '512x512', purpose: 'any' });
  const manifest = {
    name: b.name, short_name: b.name.slice(0, 24), lang: 'es',
    description: `Reserva tu cita en ${b.name} sin registrarte.`,
    id: `/${b.slug}`, start_url: `/${b.slug}?desde=pwa`, scope: `/${b.slug}`,
    display: 'standalone', display_override: ['standalone', 'minimal-ui'],
    background_color: '#F4F6F9', theme_color: color, categories: ['lifestyle'],
    icons,
    shortcuts: [{ name: 'Reservar cita', url: `/${b.slug}`, icons: [{ src: '/icon-192.png', sizes: '192x192' }] }],
  };
  return new Response(JSON.stringify(manifest), { headers: { 'Content-Type': 'application/manifest+json; charset=utf-8', 'Cache-Control': 'no-store' } });
}
