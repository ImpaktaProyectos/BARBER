import './globals.css';
export const metadata = {
  title: 'MAVIA HAIR — Reservas para peluquerías y barberías',
  description: 'Agenda, reservas online sin cuenta y lista de espera automática para tu peluquería.',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, statusBarStyle: 'default', title: 'MAVIA HAIR' },
  icons: { icon: '/icon-192.png', apple: '/icon-192.png' },
};
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#2451DC' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="es" suppressHydrationWarning><body>
    <script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem('mh-theme');if(t==='dark'||t==='light')document.documentElement.dataset.theme=t}catch(e){}if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){})})}` }} />
    {children}</body></html>;
}
