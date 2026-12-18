import { Onest } from 'next/font/google';
import {
  ArrowRight, MagnifyingGlass, UserCircleMinus, DeviceMobile, CalendarCheck, Check, X, ClockCounterClockwise, ArrowsClockwise, CheckCircle,
} from '@phosphor-icons/react/dist/ssr';
import Reveal from '../components/landing/Reveal';
import StudioHero3D from '../components/landing/StudioHero3D';
import FeatureTabs from '../components/landing/FeatureTabs';
import SalonSearch from '../components/SalonSearch';
import { SHOT_HOY, SHOT_AGENDA, SHOT_RESERVAS, SHOT_CONFIRMACION } from '@/lib/shots';
import s from './studio.module.css';

const sans = Onest({ subsets: ['latin'], weight: ['400', '500', '600', '700', '800'], variable: '--f-sans' });

export const metadata = {
  title: 'MAVIA HAIR | La agenda de tu barbería se llena sola (propuesta B)',
  description: 'Reservas online para barberías: tus clientes eligen hora desde tu enlace, sin registrarse. Agenda, avisos y lista de espera.',
  robots: { index: false, follow: false },
};

const tabs = [
  { key: 'hoy', title: 'Hoy', text: 'Próximo cliente, huecos y caja del día.', shot: SHOT_HOY, alt: 'Pantalla Hoy con próxima cita, métricas y huecos', note: 'Abre la app y sabes quién viene y cuánto falta.' },
  { key: 'agenda', title: 'Agenda', text: 'Día y semana, con finalizar y cancelar en un toque.', shot: SHOT_AGENDA, alt: 'Agenda del día con citas reservadas', note: 'Pensada para tocar pocos botones con las manos ocupadas.' },
  { key: 'reserva', title: 'Reserva del cliente', text: 'Tu marca, tus precios, solo huecos reales.', shot: SHOT_RESERVAS, alt: 'Página pública de reservas con servicios y precios', note: 'Tu cliente no crea cuenta ni baja ninguna app.' },
  { key: 'confirmacion', title: 'Confirmación', text: 'Código privado y cita directa a su calendario.', shot: SHOT_CONFIRMACION, alt: 'Confirmación con código privado y botones de calendario', note: 'Recordatorios 24 h y 2 h antes. Menos plantones.' },
];

const faqs = [
  ['¿Mis clientes tienen que registrarse?', 'No. Entran en tu enlace, eligen servicio y hora y dejan nombre y teléfono. Reciben un código privado para consultar o cancelar.'],
  ['¿Necesitan descargar una app?', 'No. Funciona en el navegador. Si quieren avisos, pueden añadirla a su pantalla de inicio en dos toques.'],
  ['¿Puedo seguir usando WhatsApp?', 'Sí. Pon tu enlace en la bio de Instagram y en tu estado: quien quiera reserva solo y tú contestas menos.'],
  ['¿Qué pasa si alguien cancela?', 'El hueco se ofrece al primero de la lista de espera, por orden de llegada. Si no lo acepta, pasa al siguiente.'],
  ['¿Cuánto cuesta?', '23 € al mes por salón, IVA incluido. Sin comisiones por cita.'],
];

export default function PropuestaB() {
  return (
    <main className={`${s.page} ${sans.variable}`}>
      <Reveal />
      <header className={s.nav}>
        <a href="/propuesta-b" className={s.brand} aria-label="MAVIA HAIR, inicio"><span className={s.mark} aria-hidden="true">M</span>MAVIA HAIR</a>
        <nav className={s.navLinks} aria-label="Secciones">
          <a href="#clientes">Clientes</a>
          <a href="#producto">Producto</a>
          <a href="#precio">Precio</a>
        </nav>
        <div className={s.navRight}>
          <a className={s.navLogin} href="/login">Acceso salón</a>
          <a className={`${s.btn} ${s.btnSm}`} href="/register">Crear mi salón</a>
        </div>
      </header>

      <section className={s.hero}>
        <div className={s.heroCopy}>
          <h1 className={s.h1}>Tu agenda se llena <span>sola.</span></h1>
          <p className={s.lead}>Reservas online para barberías: tus clientes eligen hora desde tu enlace, sin registrarse. Tú solo cortas.</p>
          <div className={s.ctas}>
            <a className={s.btn} href="/register">Crear mi salón <ArrowRight size={18} weight="bold" /></a>
            <a className={`${s.btn} ${s.btnLine}`} href="#clientes"><MagnifyingGlass size={18} weight="bold" /> Busco barbería</a>
          </div>
        </div>
        <StudioHero3D s={s} />
      </section>

      <section id="clientes" className={s.duo}>
        <article className={s.duoClient} data-reveal>
          <p className={s.eyebrow}>Si vas a cortarte el pelo</p>
          <h2 className={s.h2}>Reserva en 30 segundos. Sin registro.</h2>
          <ul className={s.mini}>
            <li><UserCircleMinus size={22} weight="duotone" aria-hidden="true" />Sin cuenta ni contraseña</li>
            <li><DeviceMobile size={22} weight="duotone" aria-hidden="true" />Sin descargar ninguna app</li>
            <li><CalendarCheck size={22} weight="duotone" aria-hidden="true" />Directo a tu calendario</li>
          </ul>
          <div className={s.finder}><SalonSearch /></div>
        </article>
        <article className={s.duoBarber} data-reveal>
          <h2 className={s.h2}>Si tienes una barbería</h2>
          <p className={s.duoLead}>Deja de contestar «¿tienes hueco?» todo el día. Comparte tu enlace y las citas entran solas, también de noche.</p>
          <ul className={s.duoList}>
            {['Tu página de reservas con tu marca', 'Agenda y caja del día en el móvil', 'Avisos de cada reserva nueva', 'Lista de espera que rellena cancelaciones'].map((t) => (
              <li key={t}><Check size={18} weight="bold" aria-hidden="true" />{t}</li>
            ))}
          </ul>
          <a className={`${s.btn} ${s.btnWhite}`} href="/register">Crear mi salón <ArrowRight size={18} weight="bold" /></a>
        </article>
      </section>

      <section id="producto" className={s.section}>
        <div className={s.head} data-reveal>
          <h2 className={s.h2}>Todo el día de la barbería en una pantalla.</h2>
          <p className={s.sub}>Capturas reales de la aplicación con un salón de demostración.</p>
        </div>
        <FeatureTabs tabs={tabs} s={s} />
      </section>

      <section className={s.wait}>
        <div className={s.waitInner}>
          <div className={s.head} data-reveal>
            <h2 className={s.h2}>Una cancelación ya no es un hueco perdido.</h2>
            <p className={s.sub}>La lista de espera ofrece la hora libre por orden de llegada, sin que tengas que mirar el móvil.</p>
          </div>
          <ol className={s.chain} data-reveal>
            <li><ClockCounterClockwise size={26} weight="duotone" aria-hidden="true" /><b>Marcos cancela</b><span className={s.time}>17:15</span></li>
            <li><ArrowsClockwise size={26} weight="duotone" aria-hidden="true" /><b>Se ofrece a Lucía</b><span>primera en la lista</span></li>
            <li><CheckCircle size={26} weight="duotone" aria-hidden="true" /><b>Hueco cubierto</b><span>sin una llamada</span></li>
          </ol>
        </div>
      </section>

      <section className={s.section}>
        <div className={s.head} data-reveal><h2 className={s.h2}>Antes y después de MAVIA HAIR.</h2></div>
        <div className={s.compare}>
          <div className={s.before} data-reveal>
            <h3>Libreta y WhatsApp</h3>
            <ul>
              {['Contestar mensajes mientras cortas', 'Citas apuntadas a mano', 'Cancelaciones que dejan huecos', 'Clientes que se olvidan de la cita'].map((t) => (
                <li key={t}><X size={16} weight="bold" aria-hidden="true" />{t}</li>
              ))}
            </ul>
          </div>
          <div className={s.after} data-reveal>
            <h3>Con MAVIA HAIR</h3>
            <ul>
              {['Reservas solas, 24 horas', 'Agenda ordenada en el móvil', 'La lista de espera rellena el hueco', 'Recordatorios 24 h y 2 h antes'].map((t) => (
                <li key={t}><Check size={16} weight="bold" aria-hidden="true" />{t}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="precio" className={s.section}>
        <div className={s.price} data-reveal>
          <div className={s.priceLeft}>
            <p className={s.eyebrow}>Precio</p>
            <p className={s.amount}>23 €<span>/mes</span></p>
            <p className={s.priceNote}>Por salón, IVA incluido. Sin comisiones por cita.</p>
            <a className={s.btn} href="/register">Crear mi salón <ArrowRight size={18} weight="bold" /></a>
          </div>
          <ul className={s.priceList}>
            {['Enlace de reservas 24/7', 'Clientes sin registro', 'Agenda, métricas y caja', 'Calendario y recordatorios', 'Lista de espera automática', 'Avisos y correos con tu marca', 'Enlace de reseñas de Google', 'Instalable como app'].map((t) => (
              <li key={t}><Check size={16} weight="bold" aria-hidden="true" />{t}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className={`${s.section} ${s.faqWrap}`}>
        <h2 className={s.h2} data-reveal>Preguntas frecuentes</h2>
        <div className={s.faq}>
          {faqs.map(([q, a]) => (
            <details key={q} data-reveal><summary>{q}</summary><p>{a}</p></details>
          ))}
        </div>
      </section>

      <section className={s.final}>
        <div className={s.finalInner} data-reveal>
          <h2 className={s.h2}>Comparte tu enlace hoy. Mañana ya tienes citas.</h2>
          <a className={`${s.btn} ${s.btnWhite}`} href="/register">Crear mi salón <ArrowRight size={18} weight="bold" /></a>
        </div>
      </section>

      <footer className={s.footer}>
        <span className={s.brand}><span className={s.mark} aria-hidden="true">M</span>MAVIA HAIR</span>
        <span>Reservas y agenda para barberías y peluquerías</span>
        <a href="/login">Acceso salón</a>
      </footer>
    </main>
  );
}
