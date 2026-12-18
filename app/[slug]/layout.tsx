import { store } from '@/lib/store';
export async function generateMetadata({ params }: { params: { slug: string } }) {
  const b = await store.businessBySlug(params.slug).catch(() => null);
  const name = b?.name || 'MAVIA HAIR';
  const color = b && /^#[0-9a-f]{6}$/i.test(b.themeColor || '') ? b.themeColor : '#2451DC';
  return {
    title: `${name} — Reserva tu cita`,
    description: `Reserva online en ${name} sin registrarte.`,
    manifest: `/api/manifest/${params.slug}`,
    appleWebApp: { capable: true, statusBarStyle: 'default', title: name.slice(0, 24) },
    icons: { icon: '/icon-192.png', apple: '/icon-192.png' },
    other: { 'theme-color': color },
  };
}
export default function SlugLayout({ children }: { children: React.ReactNode }) { return children; }
