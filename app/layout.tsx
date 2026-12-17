import './globals.css';
export const metadata = { title: 'MAVIA HAIR — Reservas para peluquerías y barberías', description: 'Agenda, reservas online sin cuenta y lista de espera automática para tu peluquería.' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="es"><body>{children}</body></html>;
}
