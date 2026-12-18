import SalonSearch from './components/SalonSearch';
import LandingMotion,{BarberMotion} from './components/LandingMotion';
import { SHOT_HOY, SHOT_AGENDA, SHOT_RESERVAS, SHOT_CONFIRMACION, SHOT_AVISOS } from '@/lib/shots';
const I = ({ d }: { d: string }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const Shot = ({ src, alt, caption }: { src: string; alt: string; caption: string }) => (
  <figure className="l-shot reveal" data-parallax><img src={src} alt={alt} loading="lazy" />
    <figcaption>{caption} · Captura real, datos demo</figcaption></figure>
);
const features = [
  { icon: "M5 12h14M12 5v14", title: "Reservas 24/7 sin llamadas", text: "Tu cliente reserva desde tu enlace a cualquier hora, solo con nombre y teléfono. Sin registrarse y sin instalar nada." },
  { icon: "M12 8v4l3 2M21 12a9 9 0 1 1-9-9 9 9 0 0 1 9 9Z", title: "Calendario en un toque", text: "Al confirmar, tu cliente añade la cita a iPhone, Android, Google Calendar u Outlook, con recordatorios 24 h y 2 h antes." },
  { icon: "M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8M10.3 21a2 2 0 0 0 3.4 0", title: "Avisos en la pantalla de inicio", text: "Instálala como una app, sin tienda: nuevas reservas y recordatorios automáticos en tu móvil y en el de tu cliente." },
  { icon: "M4 6h16v12H4zM4 7l8 6 8-6", title: "Correos con tu marca", text: "Confirmación y cancelación por correo con tu nombre, tu color y tu dirección, con la cita adjunta para el calendario." },
  { icon: "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75", title: "Lista de espera que rellena huecos", text: "Si alguien cancela, el hueco se ofrece por orden de llegada. Sin mirar el móvil, sin perder esa media hora." },
  { icon: "M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9 6.6 19.8l1.1-6.1L3.2 9.4l6.1-.8z", title: "Reseñas sin perseguir a nadie", text: "Tu enlace de reseñas guardado en el salón y listo en el mensaje de gracias, para mandarlo correcto siempre." },
];
const faqs = [
  ["¿Mis clientes tienen que registrarse o bajar una app?", "No. Entran en tu enlace, eligen servicio, día y hora, dejan nombre y teléfono y reciben un código privado para consultar o cancelar. Si quieren avisos, pueden instalarla en su pantalla de inicio en dos toques."],
  ["¿La cita llega a su calendario?", "Sí. En la confirmación hay botones para iPhone/Android, Google Calendar y Outlook, con recordatorios 24 h y 2 h antes. El correo de confirmación lleva además la cita adjunta."],
  ["¿Y si ya cojo citas por WhatsApp?", "Puedes seguir. Pon tu enlace en la bio de Instagram y en tu estado de WhatsApp: quien quiera reserva solo, y tú dejas de contestar lo mismo todo el día. Los mensajes de aviso están preparados para enviar en un toque por WhatsApp."],
  ["¿Qué pasa cuando alguien cancela?", "El hueco se ofrece a la primera persona de la lista de espera, por orden de llegada. Si no lo acepta, pasa a la siguiente."],
  ["¿Es complicado de poner en marcha?", "Creas tu salón, añades servicios con precio y duración, marcas tu horario y compartes tu enlace. Está pensado para tocar los menos botones posibles, con las manos ocupadas."],
  ["¿Cuánto cuesta?", "23 €/mes por salón, IVA incluido. Sin marketplace: tu enlace, tu agenda y tus clientes son tuyos."],
];
export default function Home() {
  return (
    <main className="landing"><LandingMotion/>
      <header className="l-nav">
        <div className="logo">MAVIA HAIR</div>
        <span className="l-nav-links"><a className="l-login" href="#para-salones">¿Tienes una barbería?</a><a className="l-login" href="/login">Acceso salón</a></span>
      </header>
      <section className="l-hero">
        <p className="l-eyebrow">Reserva sin registrarte</p>
        <h1>Busco barbería</h1>
        <p className="l-sub">Encuentra tu peluquería o barbería, elige servicio y hora, y listo. Sin crear cuenta y sin bajar ninguna app.</p>
        <SalonSearch />
        <p className="l-note">¿Ya tienes el enlace de tu barbería? Ábrelo y guárdalo en tu pantalla de inicio: siempre abrirá tu salón.</p>
      </section>

      <section className="l-hero" id="para-salones">
        <p className="l-eyebrow">Para peluquerías y barberías</p>
        <h1>Tus clientes reservan solos. Tú sigues cortando.</h1>
        <p className="l-sub">Tu enlace de reservas, tu agenda clara en el móvil, avisos automáticos y una lista de espera que rellena los huecos. Sin llamadas, sin libreta y sin perseguir mensajes.</p>
        <div className="l-ctas">
          <a className="btn l-cta" href="/register">Crear mi salón</a>
          <a className="btn secondary l-cta" href="#precio">23 €/mes · IVA incluido</a>
        </div>
        <p className="l-note">Tu cliente reserva sin registrarse. Tú lo gestionas todo desde el móvil.</p><BarberMotion/>
        <Shot src={SHOT_HOY} alt="Pantalla Hoy de MAVIA HAIR con la próxima cita, métricas y huecos del día" caption="Pantalla Hoy: quién viene, cuánto llevas y qué huecos quedan" />
      </section>

      <section className="l-section reveal">
        <div className="l-split">
          <div>
            <h2>Lo que ve tu cliente</h2>
            <p>Una página limpia con tu nombre, tu color, tu dirección y tus precios. Elige servicio, día y hora en menos de un minuto.</p>
            <ul className="l-checks">
              <li>Servicios con precio, duración y ofertas desde la primera pantalla</li>
              <li>Solo huecos reales: imposible reservar dos veces la misma hora</li>
              <li>Código privado para consultar o cancelar sin crear cuenta</li>
              <li>Sin huecos, se apunta solo a la lista de espera</li>
            </ul>
            <a className="btn l-cta" href="/register">Crear mi página de reservas</a>
          </div>
          <Shot src={SHOT_RESERVAS} alt="Página pública de reservas con servicios y precios" caption="Reservas del cliente, paso 1 de 3" />
        </div>
      </section>

      <section className="l-section reveal">
        <div className="l-split">
          <Shot src={SHOT_CONFIRMACION} alt="Confirmación de reserva con botones de calendario y avisos" caption="Confirmación: calendario y avisos en un toque" />
          <div>
            <h2>Confirmada, en su calendario y con avisos</h2>
            <p>Al reservar, tu cliente guarda la cita en su calendario nativo o en Google Calendar con recordatorios, y puede activar los avisos en su pantalla de inicio.</p>
            <ul className="l-checks">
              <li>iPhone, Android, Google Calendar y Outlook en un toque</li>
              <li>Recordatorios automáticos 24 h y 2 h antes</li>
              <li>Correo de confirmación con tu marca y la cita adjunta</li>
              <li>Si cancela, la cita se retira de su calendario</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="l-section reveal">
        <h2>Todo lo que te quita faena</h2>
        <div className="l-grid2">
          {features.map((f) => (
            <div className="l-card l-feature reveal" key={f.title}>
              <span className="l-icon"><I d={f.icon} /></span>
              <div><h3>{f.title}</h3><p>{f.text}</p></div>
            </div>
          ))}
        </div>
      </section>

      <section className="l-section reveal">
        <h2>Así se ve por dentro</h2>
        <p className="l-lead">Capturas reales de la aplicación con un salón de demostración. Lo que ves es lo que usas.</p>
        <div className="l-shots">
          <Shot src={SHOT_AGENDA} alt="Agenda del día con citas y huecos" caption="Agenda: citas, huecos y bloqueos" />
          <Shot src={SHOT_AVISOS} alt="Avisos y notificaciones del salón" caption="Avisos: mensajes listos y notificaciones" />
          <Shot src={SHOT_HOY} alt="Pantalla Hoy con métricas pulsables" caption="Hoy: métricas que se tocan y se abren" />
        </div>
      </section>

      <section className="l-section reveal">
        <div className="l-band reveal">
          <h2>Cómo funciona</h2>
          <ol className="l-steps">
            <li><b>1</b><div><h3>Crea tu salón</h3><p>Nombre, horario, color y tus servicios con precio y duración. En minutos, desde el móvil.</p></div></li>
            <li><b>2</b><div><h3>Comparte tu enlace</h3><p>En la bio de Instagram, en WhatsApp y en Google. Tu cliente reserva solo, a cualquier hora.</p></div></li>
            <li><b>3</b><div><h3>La agenda se llena sola</h3><p>Reservas en tu panel, avisos en tu pantalla de inicio y huecos de cancelación ofrecidos a la lista de espera.</p></div></li>
          </ol>
        </div>
      </section>

      <section className="l-section" id="precio">
        <h2>Un precio claro</h2>
        <div className="l-price reveal">
          <p className="l-price-label">MAVIA HAIR</p>
          <p className="l-price-amount">23 €<span>/mes por salón · IVA incluido</span></p>
          <p>Reservas 24/7 con tu propio enlace, agenda en el móvil, calendario y avisos para tus clientes, lista de espera y reseñas.</p>
          <p className="l-price-note">Sin marketplace ni comisiones por cita: tu agenda y tus clientes son tuyos.</p>
          <a className="btn l-cta" href="/register">Crear mi salón</a>
        </div>
      </section>

      <section className="l-section reveal">
        <h2>Preguntas de siempre</h2>
        <div className="l-faq">
          {faqs.map(([q, a]) => (
            <details className="reveal" key={q}><summary>{q}</summary><p>{a}</p></details>
          ))}
        </div>
      </section>

      <section className="l-final reveal">
        <h2>Deja de coger citas con las manos ocupadas</h2>
        <p>Crea tu salón ahora y comparte tu enlace hoy mismo.</p>
        <div className="l-ctas"><a className="btn l-cta" href="/register">Crear mi salón · 23 €/mes IVA incluido</a></div>
      </section>
      <footer className="l-footer">MAVIA HAIR · Reservas y agenda para peluquerías y barberías · Capturas reales con datos de demostración</footer>
    </main>
  );
}
