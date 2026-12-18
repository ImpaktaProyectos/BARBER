'use client';
import { useEffect, useState } from 'react';
const eur = (c: number) => (c / 100).toFixed(2).replace('.', ',') + ' €';
const today = () => new Date().toISOString().slice(0, 10);

export default function PublicPage({ params }: { params: { slug: string } }) {
  const [biz, setBiz] = useState<any>(null);
  const [services, setServices] = useState<any[]>([]);
  const [serviceId, setServiceId] = useState('');
  const [date, setDate] = useState(today());
  const [slots, setSlots] = useState<any[]>([]);
  const [startMin, setStartMin] = useState<number | null>(null);
  const [name, setName] = useState(''); const [phone, setPhone] = useState(''); const [email, setEmail] = useState('');
  const [error, setError] = useState(''); const [done, setDone] = useState<any>(null);
  const [waitDone, setWaitDone] = useState<any>(null);

  useEffect(() => {
    fetch(`/api/public/${params.slug}`).then(async (r) => {
      if (!r.ok) { setError('Esta peluquería no existe.'); return; }
      const d = await r.json(); setBiz(d.business); setServices(d.services);
      if (d.services[0]) setServiceId(d.services[0].id);
    });
  }, [params.slug]);

  useEffect(() => {
    if (!serviceId || !date) return;
    setStartMin(null);
    fetch(`/api/public/${params.slug}/slots?date=${date}&serviceId=${serviceId}`)
      .then((r) => r.json()).then((d) => setSlots(d.slots || []));
  }, [params.slug, serviceId, date]);

  async function book(e: any) {
    e.preventDefault(); setError('');
    if (startMin === null) { setError('Elige una hora.'); return; }
    const r = await fetch(`/api/public/${params.slug}/book`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ clientName: name, clientPhone: phone, clientEmail: email || undefined, serviceId, date, startMin }) });
    const d = await r.json();
    if (r.ok) setDone(d); else setError(d.error || 'No se pudo reservar.');
  }
  async function joinWaitlist() {
    setError('');
    if (!name.trim() || !phone.trim()) { setError('Escribe tu nombre y teléfono para apuntarte.'); return; }
    const r = await fetch(`/api/public/${params.slug}/waitlist`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ clientName: name, clientPhone: phone, clientEmail: email || undefined, serviceId, preferredDate: date }) });
    const d = await r.json();
    if (r.ok) setWaitDone(d); else setError(d.error || 'No se pudo apuntar.');
  }

  if (error && !biz) return <main className="wrap"><div className="error">{error}</div></main>;
  if (!biz) return <main className="wrap"><p className="muted">Cargando…</p></main>;
  if (done) return (
    <main className="wrap"><div className="logo">MAVIA HAIR</div>
      <div className="card success"><h2>Reserva confirmada</h2>
        <p>{done.service} en {done.business}<br />{done.date} a las {done.time}</p>
        {done.emailStatus === 'sent' && <p className="small">Te hemos enviado la confirmación por correo.</p>}
        <p className="small muted">Tu código privado (guárdalo):</p><p className="code">{done.code}</p>
      </div></main>
  );

  return (
    <main className="wrap">
      <div className="logo">MAVIA HAIR</div>
      <h1>{biz.name}</h1>
      <p className="muted">Reserva sin cuenta: elige servicio, día y hora.</p>
      {error && <div className="error">{error}</div>}
      {waitDone && <div className="success">Estás en la lista de espera (posición {waitDone.position}). Te avisaremos si se libera un hueco.</div>}

      <h2>1. Servicio</h2>
      {services.map((s) => (
        <div key={s.id} className={`card svc ${serviceId === s.id ? 'on' : ''}`} style={{ padding: 14 }} onClick={() => setServiceId(s.id)}>
          <div className="row"><div><b>{s.name}</b> {s.featured && <span className="pill">Destacado</span>}<br /><span className="muted small">{s.durationMin} min</span></div>
            <div className="price" style={{ flex: 'none' }}>{s.offerPriceCents != null && <span className="strike">{eur(s.priceCents)}</span>}{eur(s.offerPriceCents ?? s.priceCents)}</div></div>
        </div>
      ))}

      <h2>2. Día y hora</h2>
      <div className="card">
        <label>Día<input type="date" min={today()} value={date} onChange={(e) => setDate(e.target.value)} /></label>
        {slots.length === 0
          ? <p className="muted">No hay huecos este día. Prueba otro día o apúntate a la lista de espera abajo.</p>
          : <div className="slotgrid">{slots.map((s) => (
              <button key={s.startMin} type="button" className={`slot ${startMin === s.startMin ? 'on' : ''}`} onClick={() => setStartMin(s.startMin)}>{s.time}</button>
            ))}</div>}
      </div>

      <h2>3. Tus datos</h2>
      <form className="card" onSubmit={book}>
        <label>Nombre<input required value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label>Teléfono<input required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="600 123 456" /></label>
        <label>Correo (opcional, para confirmarte la cita)<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.es" /></label>
        <button className="btn full" disabled={slots.length === 0}>Reservar</button>
        <button type="button" className="btn full secondary" style={{ marginTop: 10 }} onClick={joinWaitlist}>Apuntarme a la lista de espera</button>
      </form>
    </main>
  );
}
