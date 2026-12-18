import './globals.css';
export const metadata = { title: 'MAVIA HAIR — Reservas para peluquerías y barberías', description: 'Agenda, reservas online sin cuenta y lista de espera automática para tu peluquería.' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="es" suppressHydrationWarning><body>
    <script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem('mh-theme');if(t==='dark'||t==='light')document.documentElement.dataset.theme=t}catch(e){}` }} />
    {children}</body></html>;
}
