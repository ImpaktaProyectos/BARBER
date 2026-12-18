import { Bricolage_Grotesque, Manrope } from 'next/font/google';
import {
  ArrowRight, MagnifyingGlass, ClockCountdown, BellRinging, CalendarCheck, Star, Queue, CalendarDots, Check, Scissors, ShareNetwork, Storefront,
} from '@phosphor-icons/react/dist/ssr';
import Stage3D from '../components/landing/Stage3D';
import Reveal from '../components/landing/Reveal';
import ClientFlow from '../components/landing/ClientFlow';
import SalonSearch from '../components/SalonSearch';
import { SHOT_HOY, SHOT_AGENDA, SHOT_RESERVAS, SHOT_CONFIRMACION } from '@/lib/shots';
import s from './noir.module.css';

const display = Bricolage_Grotesque({ subsets: ['latin'], weight: ['500', '600', '700', '800'], variable: '--f-display' });
const body = Manrope({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--f-body' });

export const metadata = {
  title: 'MAVIA HAIR | Reservas online para barberías (propuesta A)',
  description: 'Tus clientes reservan solos desde tu enlace, sin registrarse. Agenda, avisos y lista de espera para barberías.',
  robots: { index: false, follow: false },
};

const chats = [
  '¿Tienes hueco mañana por la tarde?', '¿A qué hora cierras hoy?', 'Llego 10 min tarde, perdona', '¿Me puedes coger a las 6?',
  '¿Cuánto cuesta corte y barba?', 'Al final no puedo ir, lo siento', '¿El sábado abres?', '¿Me guardas la de siempre?',
];

const steps = [
  { title: 'Elige servicio', text: 'Precios y duración claros desde la primera pantalla. Sin crear cuenta, sin contraseña, sin bajar nada.', shot: SHOT_RESERVAS, alt: 'Página de reservas de una barbería con servicios y precios', focus: 'center top', zoom: 1 },
  { title: 'Elige la hora', text: 'Solo ve huecos reales de tu agenda. Es imposible que dos personas reserven la misma hora.', shot: SHOT_RESERVAS, alt: 'Servicio seleccionado listo para ver horarios', focus: 'center 38%', zoom: 1.28 },
  { title: 'Confirmada y en su calendario', text: 'Nombre y teléfono, y listo. Recibe un código privado y guarda la cita en iPhone, Android, Google u Outlook.', shot: SHOT_CONFIRMACION, alt: 'Confirmación de reserva con código privado y botones de calendario', focus: 'center top', zoom: 1 },
];

const faqs = [
  ['¿Mis clientes tienen que registrarse o bajar una app?', 'No. Entran en tu enlace, eligen servicio y hora, dejan nombre y teléfono y reciben un código privado para consultar o cancelar.'],
  ['¿Y si ya cojo citas por WhatsApp?', 'Puedes seguir. Pon tu enlace en la bio de Instagram y en tu estado de WhatsApp: quien quiera reserva solo y tú dejas de contestar lo mismo todo el día.'],
  ['¿Qué pasa cuando alguien cancela?', 'El hueco se ofrece a la primera persona de la lista de espera, por orden de llegada. Si no lo acepta, pasa a la siguiente.'],
  ['¿Es complicado ponerlo en marcha?', 'Creas tu salón, añades servicios con precio y duración, marcas tu horario y compartes tu enlace. Se hace desde el móvil en minutos.'],
  ['¿La cita llega al calendario del cliente?', 'Sí. Con botones para iPhone, Android, Google Calendar y Outlook, y recordatorios 24 h y 2 h antes.'],
  ['¿Cuánto cuesta?', '23 € al mes por salón, IVA incluido. Sin comisiones por cita: tu enlace, tu agenda y tus clientes son tuyos.'],
];

export default function PropuestaA() {
  return (
    <main className={`${s.page} ${display.variable} ${body.variable}`}>
      <Reveal />
      <header className={s.nav}>
        <a href="/propuesta-a" className={s.brand} aria-label="MAVIA HAIR, inicio">
          <span className={s.brandPole} aria-hidden="true" />MAVIA HAIR
        </a>
        <nav className={s.navLinks} aria-label="Secciones">
          <a href="#clientes">Para clientes</a>
          <a href="#funciones">Funciones</a>
          <a href="#precio">Precio</a>
          <a href="/login">Acceso salón</a>
        </nav>
        <a className={`${s.btn} ${s.btnSm}`} href="/register">Crear mi salón</a>
      </header>

      <section className={s.hero}>
        <div className={s.heroCopy}>
          <p className={s.eyebrow}>Reservas online para barberías</p>
          <h1 className={s.h1}>Tu barbería llena.<br /><em>Sin coger el teléfono.</em></h1>
          <p className={s.lead}>Tus clientes reservan solos desde tu enlace, sin registrarse. Tú sigues cortando y la agenda se organiza sola.</p>
          <div className={s.ctas}>
            <a className={s.btn} href="/register">Crear mi salón <ArrowRight size={18} weight="bold" /></a>
            <a className={`${s.btn} ${s.btnGhost}`} href="#buscar"><MagnifyingGlass size={18} weight="bold" /> Busco barbería</a>
          </div>
        </div>
        <Stage3D variant="noir" className={s.stage} label="Poste de barbero en 3D con tijeras, navaja, peine y citas confirmadas flotando" />
      </section>

      <section className={s.pain} aria-labelledby="pain-h">
        <h2 id="pain-h" className={s.painH} data-reveal>Cada «¿tienes hueco?» es un corte que no estás haciendo.</h2>
        <div className={s.marquee} aria-hidden="true">
          <div className={s.marqueeTrack}>
            {[...chats, ...chats].map((c, i) => <span className={s.bubble} key={i}>{c}</span>)}
          </div>
        </div>
        <p className={s.painFoot} data-reveal>Con MAVIA HAIR esos mensajes se convierten en reservas confirmadas, sin que sueltes la máquina.</p>
      </section>

      <section id="clientes" className={s.section}>
        <div className={s.sectionHead} data-reveal>
          <p className={s.eyebrow}>Para tus clientes</p>
          <h2 className={s.h2}>Reservar es cosa de 30 segundos. Y sin registro.</h2>
          <p className={s.sub}>Una experiencia premium con tu nombre y tu color. Tan fácil que tus clientes lo harán a la primera.</p>
        </div>
        <ClientFlow steps={steps} s={s} />
      </section>

      <section id="buscar" className={s.finderWrap}>
        <div className={s.finderCard} data-reveal>
          <div className={s.finderIntro}>
            <MagnifyingGlass size={28} weight="duotone" aria-hidden="true" />
            <h2 className={s.h3}>¿Buscas barbería? Reserva ahora</h2>
            <p>Busca por ciudad, nombre del barbero, salón o servicio. Sin cuenta: solo nombre y teléfono al confirmar.</p>
          </div>
          <SalonSearch />
        </div>
      </section>

      <section id="funciones" className={s.section}>
        <div className={s.sectionHead} data-reveal>
          <h2 className={s.h2}>Todo lo que te quita faena, en tu móvil.</h2>
        </div>
        <div className={s.bento}>
          <article className={`${s.cell} ${s.cellHoy}`} data-reveal>
            <div>
              <ClockCountdown size={26} weight="duotone" aria-hidden="true" />
              <h3>Hoy, de un vistazo</h3>
              <p>Quién viene ahora, cuánto falta, qué huecos te quedan y cuánto llevas facturado.</p>
            </div>
            <div className={s.cellPhone}><img src={SHOT_HOY} alt="Pantalla Hoy con la próxima cita, métricas y huecos del día" loading="lazy" /></div>
          </article>
          <article className={`${s.cell} ${s.cellQueue}`} data-reveal>
            <Queue size={26} weight="duotone" aria-hidden="true" />
            <h3>Cancelan y el hueco se rellena</h3>
            <p>La lista de espera ofrece la hora libre al primero de la cola. Esa media hora no se pierde.</p>
            <div className={s.queue} aria-hidden="true">
              <span className={s.slot}>17:15 libre</span>
              <span className={s.q}>JM</span><span className={s.q}>AR</span><span className={s.q}>LP</span>
            </div>
          </article>
          <article className={`${s.cell} ${s.cellPush}`} data-reveal>
            <BellRinging size={26} weight="duotone" aria-hidden="true" />
            <h3>Avisos al instante</h3>
            <p>Nuevas reservas en tu pantalla de inicio, sin tienda de apps.</p>
            <div className={s.toast} aria-hidden="true"><Scissors size={16} weight="bold" /><span><b>Nueva reserva</b> Marcos, mañana 10:30</span></div>
          </article>
          <article className={`${s.cell} ${s.cellCal}`} data-reveal>
            <CalendarCheck size={26} weight="duotone" aria-hidden="true" />
            <h3>Directo a su calendario</h3>
            <p>Con recordatorios 24 h y 2 h antes. Menos plantones.</p>
            <div className={s.chips} aria-hidden="true"><span>iPhone</span><span>Android</span><span>Google</span><span>Outlook</span></div>
          </article>
          <article className={`${s.cell} ${s.cellAgenda}`} data-reveal>
            <div>
              <CalendarDots size={26} weight="duotone" aria-hidden="true" />
              <h3>Agenda por día y semana</h3>
              <p>Citas, huecos y bloqueos claros. Termina o cancela con un toque, con las manos ocupadas.</p>
            </div>
            <div className={s.cellShot}><img src={SHOT_AGENDA} alt="Agenda del día con citas reservadas y botones de finalizar y cancelar" loading="lazy" /></div>
          </article>
          <article className={`${s.cell} ${s.cellStars}`} data-reveal>
            <div className={s.stars} aria-hidden="true">{[0, 1, 2, 3, 4].map((i) => <Star key={i} size={22} weight="fill" />)}</div>
            <h3>Más reseñas en Google</h3>
            <p>Tu enlace de reseñas va listo en el mensaje de gracias.</p>
          </article>
        </div>
      </section>

      <section className={s.section}>
        <div className={s.sectionHead} data-reveal>
          <h2 className={s.h2}>En marcha hoy mismo.</h2>
        </div>
        <ol className={s.timeline} data-reveal>
          <li><Storefront size={28} weight="duotone" aria-hidden="true" /><h3>Crea tu salón</h3><p>Nombre, color, horario y servicios con precio. Desde el móvil, en minutos.</p></li>
          <li><ShareNetwork size={28} weight="duotone" aria-hidden="true" /><h3>Comparte tu enlace</h3><p>En la bio de Instagram, en WhatsApp y en Google Maps.</p></li>
          <li><Scissors size={28} weight="duotone" aria-hidden="true" /><h3>Tú cortas</h3><p>Las reservas entran solas y los huecos de cancelación se rellenan.</p></li>
        </ol>
      </section>

      <section id="precio" className={s.price}>
        <div className={s.priceMain} data-reveal>
          <p className={s.eyebrow}>Un precio, todo incluido</p>
          <p className={s.amount}>23 €<span>/mes</span></p>
          <p className={s.sub}>Por salón, IVA incluido. Sin comisiones por cita.</p>
          <a className={s.btn} href="/register">Crear mi salón <ArrowRight size={18} weight="bold" /></a>
        </div>
        <ul className={s.priceList} data-reveal>
          {['Tu enlace de reservas 24/7', 'Clientes sin registro ni app', 'Agenda y métricas en el móvil', 'Calendario y recordatorios para el cliente', 'Lista de espera automática', 'Avisos y correos con tu marca', 'Enlace de reseñas listo'].map((t) => (
            <li key={t}><Check size={18} weight="bold" aria-hidden="true" />{t}</li>
          ))}
        </ul>
      </section>

      <section className={s.section}>
        <div className={s.sectionHead} data-reveal><h2 className={s.h2}>Preguntas frecuentes</h2></div>
        <div className={s.faq}>
          {faqs.map(([q, a]) => (
            <details key={q} data-reveal><summary>{q}</summary><p>{a}</p></details>
          ))}
        </div>
      </section>

      <section className={s.final}>
        <div className={s.finalPole} aria-hidden="true" />
        <h2 className={s.h2} data-reveal>Tu próxima cita puede entrar mientras cortas.</h2>
        <a className={s.btn} href="/register">Crear mi salón <ArrowRight size={18} weight="bold" /></a>
      </section>

      <footer className={s.footer}>
        <span className={s.brand}><span className={s.brandPole} aria-hidden="true" />MAVIA HAIR</span>
        <span>Reservas y agenda para barberías y peluquerías</span>
        <a href="/login">Acceso salón</a>
      </footer>
    </main>
  );
}
