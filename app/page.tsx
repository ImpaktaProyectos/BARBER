const I = ({ d }: { d: string }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const Scissors = () => (
  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#6d28d9" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.5 7.8 20 19M8.5 16.2 20 5"/></svg>
);

const features = [
  { icon: "M4 6h16M4 12h16M4 18h10", title: "Agenda clara en el móvil", text: "Al abrir ves quién viene ahora, quién sigue y los huecos del día. Sin libreta, sin buscar entre chats." },
  { icon: "M12 8v4l3 2M21 12a9 9 0 1 1-9-9 9 9 0 0 1 9 9Z", title: "Reservas 24/7 sin llamadas", text: "Tu cliente reserva desde tu enlace a cualquier hora, solo con nombre y teléfono. Sin registrarse y sin instalar nada." },
  { icon: "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75", title: "Clientes con su ficha", text: "Teléfono a un toque, enlace directo a WhatsApp y el servicio que viene a hacerse, todo en la misma tarjeta." },
  { icon: "M3 3v18h18M18 17V9M13 17V5M8 17v-3", title: "Tu negocio de un vistazo", text: "Cortes de hoy, de la semana y del mes, y tus servicios con precio, duración y ofertas. Sin hojas de cálculo." },
];

const faqs = [
  ["¿Mis clientes tienen que registrarse o bajar una app?", "No. Entran en tu enlace, eligen servicio, día y hora, dejan nombre y teléfono y reciben un código privado para consultar o cancelar su cita."],
  ["¿Y si ya cojo citas por WhatsApp?", "Puedes seguir haciéndolo. Pon tu enlace de reservas en la bio de Instagram y en tu estado de WhatsApp: quien quiera, reserva solo; tú dejas de contestar lo mismo todo el día."],
  ["¿Qué pasa cuando alguien cancela?", "El hueco se ofrece a la primera persona de la lista de espera, por orden de llegada. Si no lo acepta, pasa a la siguiente. Así un hueco no se queda vacío por no haber mirado el móvil."],
  ["¿Es complicado de poner en marcha?", "Creas tu salón, añades tus servicios con precio y duración, marcas tu horario y compartes tu enlace. Está pensado para tocar los menos botones posibles, con las manos ocupadas."],
  ["¿Cuánto cuesta?", "23 €/mes por salón, IVA incluido. Sin marketplace: tu enlace, tu agenda y tus clientes son tuyos."],
  ["¿Los avisos salen solos?", "El enlace directo a WhatsApp funciona desde el primer día y el correo de confirmación está preparado para activarse con tu remitente. No te prometemos automatismos que aún no estén conectados en tu cuenta."],
];

export default function Home() {
  return (
    <main className="landing">
      <header className="l-nav">
        <div className="logo"><Scissors /> MAVIA HAIR</div>
        <a className="l-login" href="/login">Ya tengo cuenta</a>
      </header>

      <section className="l-hero">
        <p className="l-eyebrow">Para peluquerías y barberías</p>
        <h1>Tus clientes reservan solos. Tú sigues cortando.</h1>
        <p className="l-sub">Un enlace de reservas para tu salón, una agenda clara en el móvil y una lista de espera que rellena los huecos cuando alguien cancela. Sin llamadas, sin libreta y sin perseguir mensajes.</p>
        <div className="l-ctas">
          <a className="btn l-cta" href="/register">Crear mi salón</a>
          <a className="btn secondary l-cta" href="/login">Ya tengo cuenta</a>
        </div>
        <p className="l-note">Tu cliente reserva sin registrarse y sin instalar nada.</p>

        <div className="l-phone" aria-label="Ejemplo de la pantalla de hoy">
          <div className="l-phone-head"><span>Hoy</span><span className="pill">Siguiente cliente</span></div>
          <div className="l-next">
            <div><strong>10:30 · Corte + barba</strong><span>En 25 min · 18 €</span></div>
            <span className="l-chev">Detalle ▾</span>
          </div>
          <div className="l-day">
            <span><b>9</b> cortes hoy</span><span><b>38</b> esta semana</span><span><b>2</b> huecos libres</span>
          </div>
          <p className="l-phone-foot">Ejemplo ilustrativo de la pantalla principal.</p>
        </div>
      </section>

      <section className="l-section">
        <h2>El problema no es cortar. Es todo lo demás.</h2>
        <div className="l-grid3">
          <div className="l-card"><h3>El teléfono suena con las manos ocupadas</h3><p>Cada llamada para pedir hora te saca de la silla. Y la que no coges, es una cita que se va a otro sitio.</p></div>
          <div className="l-card"><h3>WhatsApp no es una agenda</h3><p>Citas entre fotos, audios y «luego te confirmo». Al final del día nadie sabe seguro quién viene mañana.</p></div>
          <div className="l-card"><h3>Una cancelación es un hueco vacío</h3><p>Si no avisas a tiempo a quien esperaba, esa media hora se pierde. Y era dinero ya ganado.</p></div>
        </div>
      </section>

      <section className="l-section l-alt">
        <h2>Cómo funciona</h2>
        <ol className="l-steps">
          <li><b>1</b><div><h3>Crea tu salón</h3><p>Nombre, horario y tus servicios con precio y duración. En minutos, desde el móvil.</p></div></li>
          <li><b>2</b><div><h3>Comparte tu enlace</h3><p>En la bio de Instagram, en WhatsApp y en Google. Tu cliente elige servicio, día y hora sin registrarse.</p></div></li>
          <li><b>3</b><div><h3>La agenda se llena sola</h3><p>Las reservas entran en tu panel y, si alguien cancela, el hueco se ofrece a la lista de espera por orden de llegada.</p></div></li>
        </ol>
      </section>

      <section className="l-section">
        <h2>Lo que ves dentro</h2>
        <div className="l-grid2">
          {features.map((f) => (
            <div className="l-card l-feature" key={f.title}>
              <span className="l-icon"><I d={f.icon} /></span>
              <div><h3>{f.title}</h3><p>{f.text}</p></div>
            </div>
          ))}
        </div>
      </section>

      <section className="l-section l-alt">
        <h2>Y lo que ve tu cliente</h2>
        <p className="l-lead">Una página limpia con tu nombre, tus servicios y tus precios. Elige, reserva en menos de un minuto y guarda su código privado para consultar o cancelar. Si no hay huecos, se apunta a la lista de espera y le avisamos cuando se libere uno.</p>
        <div className="l-client">
          <span>Corte</span><span>30 min</span><strong>14 €</strong>
        </div>
        <div className="l-client">
          <span>Corte + barba</span><span>45 min</span><strong>18 €</strong>
        </div>
        <p className="l-note">Precios de ejemplo: los tuyos los pones tú, con tus ofertas si quieres.</p>
      </section>

      <section className="l-section">
        <h2>Hecho para salones como el tuyo</h2>
        <div className="l-grid3">
          <div className="l-card"><h3>Barbería de barrio</h3><p>Un sillón o dos, clientela de siempre y el móvil echando humo. Tu enlace hace de recepcionista.</p></div>
          <div className="l-card"><h3>Peluquería pequeña</h3><p>Color, mechas y tiempos largos: servicios con su duración real para que la agenda no se solape.</p></div>
          <div className="l-card"><h3>Autónoma/o a domicilio o en local</h3><p>Tu horario, tus servicios y tus clientes en un solo sitio, sin depender de una plataforma de terceros.</p></div>
        </div>
      </section>

      <section className="l-section" id="precio">
        <h2>Un precio claro</h2>
        <div className="l-price">
          <p className="l-price-label">MAVIA HAIR</p>
          <p className="l-price-amount">23 €<span>/mes por salón · IVA incluido</span></p>
          <p>Reservas 24/7 con tu propio enlace, agenda en el móvil, clientes con su ficha y lista de espera que rellena los huecos.</p>
          <p className="l-price-note">Sin marketplace: tu agenda y tus clientes son tuyos.</p>
          <a className="btn l-cta" href="/register">Crear mi salón</a>
        </div>
      </section>

      <section className="l-section l-alt">
        <h2>Preguntas de siempre</h2>
        <div className="l-faq">
          {faqs.map(([q, a]) => (
            <details key={q}><summary>{q}</summary><p>{a}</p></details>
          ))}
        </div>
      </section>

      <section className="l-final">
        <h2>Deja de coger citas con las tijeras en la mano.</h2>
        <p>Crea tu salón, comparte tu enlace y mira cómo entra la primera reserva sin que suene el teléfono.</p>
        <div className="l-ctas">
          <a className="btn l-cta" href="/register">Crear mi salón</a>
          <a className="btn secondary l-cta" href="/login">Ya tengo cuenta</a>
        </div>
      </section>

      <footer className="l-footer">MAVIA HAIR · Reservas y agenda para peluquerías y barberías</footer>
    </main>
  );
}
