const Icon = () => (
  <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#6d28d9" strokeWidth="1.8" strokeLinecap="round"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.5 7.8 20 19M8.5 16.2 20 5"/></svg>
);
export default function Home() {
  return (
    <main className="wrap">
      <div className="logo"><Icon /> MAVIA HAIR</div>
      <h1>Tu peluquería con reservas online, sin que el cliente se registre.</h1>
      <p className="muted">Agenda, servicios, enlace público de reservas y lista de espera que ofrece sola el hueco cuando alguien cancela.</p>
      <div className="card">
        <div className="row">
          <a className="btn" href="/register">Crear mi peluquería</a>
          <a className="btn secondary" href="/login">Ya tengo cuenta</a>
        </div>
      </div>
      <div className="grid">
        <div className="card"><h3>Reservas sin cuenta</h3><p className="muted small">Tu cliente elige servicio, día y hora con solo nombre y teléfono. Recibe un código privado.</p></div>
        <div className="card"><h3>Lista de espera</h3><p className="muted small">Si no hay huecos, se apunta. Al cancelar una cita, el hueco se ofrece al primero de la cola.</p></div>
        <div className="card"><h3>Panel simple</h3><p className="muted small">Hoy, agenda, servicios y espera en pocos toques, pensado para el móvil.</p></div>
      </div>
    </main>
  );
}
