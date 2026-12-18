'use client';
import { useEffect, useState, useCallback } from 'react';

const fmtMin = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const eur = (c: number) => (c / 100).toFixed(2).replace('.', ',') + ' €';
const today = () => new Date().toISOString().slice(0, 10);
const STATUS: any = { booked: 'Reservada', done: 'Terminó', cancelled: 'Cancelada' };
const DAYS = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];

export default function Panel() {
  const [biz, setBiz] = useState<any>(null);
  const [tab, setTab] = useState('hoy');
  const [appts, setAppts] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [waitlist, setWaitlist] = useState<any[]>([]);
  const [offers, setOffers] = useState<any[]>([]);
  const [date, setDate] = useState(today());
  const [msg, setMsg] = useState('');
  const [svcForm, setSvcForm] = useState<any>({ name: '', price: '', durationMin: 30, featured: false, offerPrice: '' });
  const [editId, setEditId] = useState<string | null>(null);
  const [now, setNow] = useState(new Date());
  const [nextOpen, setNextOpen] = useState(false);
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t); }, []);

  const load = useCallback(async () => {
    const me = await fetch('/api/auth/me');
    if (!me.ok) { location.href = '/login'; return; }
    setBiz((await me.json()).business);
    const [a, w] = await Promise.all([fetch('/api/appointments').then((r) => r.json()), fetch('/api/waitlist').then((r) => r.json())]);
    setAppts(a.appointments || []); setServices(a.services || []);
    setWaitlist(w.waitlist || []); setOffers(w.offers || []);
  }, []);
  useEffect(() => { load(); }, [load]);

  if (!biz) return <main className="wrap"><p className="muted">Cargando tu panel…</p></main>;
  const svcName = (id: string) => services.find((s) => s.id === id)?.name || 'Servicio';
  const active = appts.filter((a) => a.status !== 'cancelled');
  const inRange = (from: string, to: string) => active.filter((a) => a.date >= from && a.date <= to).length;
  const d = new Date(); const dow = (d.getDay() + 6) % 7;
  const monday = new Date(d); monday.setDate(d.getDate() - dow);
  const sunday = new Date(monday); sunday.setDate(monday.getDate() + 6);
  const iso = (x: Date) => x.toISOString().slice(0, 10);
  const publicUrl = typeof location !== 'undefined' ? `${location.origin}/${biz.slug}` : `/${biz.slug}`;
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const upcoming = active.filter((a) => a.status !== 'done' && (a.date > today() || (a.date === today() && a.endMin > nowMin)))
    .sort((x, y) => x.date.localeCompare(y.date) || x.startMin - y.startMin);
  const next = upcoming[0] || null;
  const afterNext = upcoming[1] || null;
  const nextSvc = next ? services.find((x) => x.id === next.serviceId) : null;
  const minsToNext = next ? (next.date === today() ? next.startMin - nowMin : null) : null;
  const waPhone = (ph: string) => { const dgt = (ph || '').replace(/\D/g, ''); return dgt.length === 9 ? '34' + dgt : dgt; };

  async function setStatus(id: string, status: string) {
    const r = await fetch(`/api/appointments/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) });
    const data = await r.json();
    if (data.offer) setMsg(`Hueco ofrecido a ${data.offer.clientName} (${data.offer.date} ${data.offer.time}). Aviso WhatsApp asistido (sin GHL)${data.offer.emailStatus === 'sent' ? ' y correo enviado' : data.offer.emailStatus ? `; correo: ${data.offer.emailStatus}` : ''}.`);
    else setMsg('');
    load();
  }
  async function saveService(e: any) {
    e.preventDefault();
    const url = editId ? `/api/services/${editId}` : '/api/services';
    await fetch(url, { method: editId ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(svcForm) });
    setSvcForm({ name: '', price: '', durationMin: 30, featured: false, offerPrice: '' }); setEditId(null); load();
  }
  async function offerAction(id: string, action: string) {
    const r = await fetch(`/api/offers/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action }) });
    const data = await r.json();
    setMsg(r.ok ? (action === 'accept' ? 'Cita creada para el cliente de la lista de espera.' : 'Oferta rechazada; el cliente vuelve a la cola.') : data.error);
    load();
  }
  async function saveHours(e: any) {
    e.preventDefault();
    await fetch('/api/settings', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ openHour: biz.openHour, closeHour: biz.closeHour, openDays: biz.openDays }) });
    setMsg('Horario guardado.'); load();
  }

  const ApptRow = ({ a }: any) => (
    <div className="card" style={{ padding: 14 }}>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <div><b>{fmtMin(a.startMin)}</b> · {a.clientName}<br /><span className="muted small">{svcName(a.serviceId)} · {a.clientPhone} · código {a.code}</span></div>
        <span className={`pill ${a.status}`} style={{ flex: 'none' }}>{STATUS[a.status]}</span>
      </div>
      {a.status !== 'cancelled' && a.status !== 'done' && (
        <div className="row" style={{ marginTop: 10 }}>
          <button className="btn small ok" onClick={() => setStatus(a.id, 'done')}>Terminó</button>
          <button className="btn small danger" onClick={() => setStatus(a.id, 'cancelled')}>Cancelar</button>
        </div>
      )}
    </div>
  );

  return (
    <main className="wrap">
      <div className="row"><div className="logo">MAVIA HAIR</div>
        <button className="btn small secondary" style={{ flex: 'none' }} onClick={async () => { await fetch('/api/auth/logout', { method: 'POST' }); location.href = '/'; }}>Salir</button>
      </div>
      <h1 style={{ fontSize: 30 }}>{biz.name}</h1>
      <div className="card">
        <b>Tu enlace de reservas</b>
        <p className="small" style={{ wordBreak: 'break-all' }}>{publicUrl}</p>
        <div className="row">
          <button className="btn small" onClick={() => { navigator.clipboard?.writeText(publicUrl); setMsg('Enlace copiado.'); }}>Copiar enlace</button>
          <a className="btn small secondary" href={`/${biz.slug}`} target="_blank">Ver página</a>
        </div>
      </div>
      {msg && <div className="success">{msg}</div>}
      <nav className="tabs">
        {[['hoy', 'Hoy'], ['agenda', 'Agenda'], ['servicios', 'Servicios'], ['espera', `Lista de espera (${waitlist.filter((w) => w.status === 'waiting').length})`], ['ajustes', 'Horario']].map(([k, label]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{label}</button>
        ))}
      </nav>

      {tab === 'hoy' && <>
        {next ? (
          <div className="card" style={{ padding: 14 }}>
            <button type="button" aria-expanded={nextOpen} onClick={() => setNextOpen(!nextOpen)}
              style={{ width: '100%', background: 'none', border: 0, padding: 0, textAlign: 'left', cursor: 'pointer', font: 'inherit', color: 'inherit' }}>
              <span className="row" style={{ alignItems: 'center' }}>
                <span><b>Siguiente: {next.clientName}</b> · {next.date === today() ? 'hoy' : next.date} {fmtMin(next.startMin)}{minsToNext !== null ? (minsToNext > 0 ? ` · en ${minsToNext} min` : ' · ahora') : ''} · {svcName(next.serviceId)}</span>
                <span className="pill" style={{ flex: 'none' }}>{nextOpen ? 'Plegar ▴' : 'Detalle ▾'}</span>
              </span>
            </button>
            {nextOpen && <>
              <p className="muted small" style={{ margin: '10px 0 0' }}>
                {svcName(next.serviceId)}{nextSvc ? ` · ${eur(nextSvc.offerPriceCents ?? nextSvc.priceCents)} · ${nextSvc.durationMin} min` : ''} · código {next.code}
                <br /><a href={`tel:${next.clientPhone}`}>{next.clientPhone}</a>
                {next.clientEmail && <><br /><a href={`mailto:${next.clientEmail}`}>{next.clientEmail}</a></>}
                {afterNext && <><br />Después: {afterNext.clientName} · {afterNext.date === today() ? fmtMin(afterNext.startMin) : `${afterNext.date} ${fmtMin(afterNext.startMin)}`}</>}
              </p>
              <div className="row" style={{ marginTop: 12 }}>
                <a className="btn small secondary" href={`tel:${next.clientPhone}`}>Llamar</a>
                <a className="btn small secondary" target="_blank" href={`https://wa.me/${waPhone(next.clientPhone)}?text=${encodeURIComponent(`Hola ${next.clientName}, te esperamos en ${biz.name} ${next.date === today() ? 'hoy' : 'el ' + next.date} a las ${fmtMin(next.startMin)}.`)}`}>WhatsApp</a>
                <button className="btn small ok" onClick={() => setStatus(next.id, 'done')}>Terminó · cobrar</button>
              </div>
            </>}
          </div>
        ) : <p className="muted">Sin próximos clientes. Comparte tu enlace para recibir reservas.</p>}
        <div className="grid">
          <div className="card stat"><b>{inRange(today(), today())}</b><span className="muted small">citas hoy</span></div>
          <div className="card stat"><b>{inRange(iso(monday), iso(sunday))}</b><span className="muted small">esta semana</span></div>
          <div className="card stat"><b>{inRange(today().slice(0, 8) + '01', today().slice(0, 8) + '31')}</b><span className="muted small">este mes</span></div>
        </div>
        <h2>Citas de hoy</h2>
        {appts.filter((a) => a.date === today()).length === 0 && <p className="muted">Sin citas hoy. Comparte tu enlace para recibir reservas.</p>}
        {appts.filter((a) => a.date === today()).map((a) => <ApptRow key={a.id} a={a} />)}
      </>}

      {tab === 'agenda' && <>
        <label>Día<input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
        {appts.filter((a) => a.date === date).length === 0 && <p className="muted">Sin citas ese día.</p>}
        {appts.filter((a) => a.date === date).map((a) => <ApptRow key={a.id} a={a} />)}
      </>}

      {tab === 'servicios' && <>
        {services.map((s) => (
          <div className="card" key={s.id} style={{ padding: 14 }}>
            <div className="row"><div><b>{s.name}</b> {s.featured && <span className="pill">Destacado</span>} {!s.active && <span className="pill cancelled">Oculto</span>}
              <br /><span className="muted small">{s.durationMin} min</span></div>
              <div className="price" style={{ flex: 'none' }}>{s.offerPriceCents != null && <span className="strike">{eur(s.priceCents)}</span>}{eur(s.offerPriceCents ?? s.priceCents)}</div></div>
            <button className="btn small secondary" style={{ marginTop: 8 }} onClick={() => { setEditId(s.id); setSvcForm({ name: s.name, price: s.priceCents / 100, durationMin: s.durationMin, featured: s.featured, offerPrice: s.offerPriceCents != null ? s.offerPriceCents / 100 : '', active: s.active }); }}>Editar</button>
          </div>
        ))}
        <form className="card" onSubmit={saveService}>
          <h2>{editId ? 'Editar servicio' : 'Nuevo servicio'}</h2>
          <label>Nombre<input required value={svcForm.name} onChange={(e) => setSvcForm({ ...svcForm, name: e.target.value })} /></label>
          <div className="row">
            <label>Precio €<input type="number" step="0.5" min="0" value={svcForm.price} onChange={(e) => setSvcForm({ ...svcForm, price: e.target.value })} /></label>
            <label>Duración min<input type="number" min="5" step="5" value={svcForm.durationMin} onChange={(e) => setSvcForm({ ...svcForm, durationMin: e.target.value })} /></label>
            <label>Oferta € (opcional)<input type="number" step="0.5" min="0" value={svcForm.offerPrice} onChange={(e) => setSvcForm({ ...svcForm, offerPrice: e.target.value })} /></label>
          </div>
          <label className="small"><input type="checkbox" style={{ width: 'auto' }} checked={svcForm.featured} onChange={(e) => setSvcForm({ ...svcForm, featured: e.target.checked })} /> Destacar</label>
          {editId && <label className="small" style={{ marginLeft: 14 }}><input type="checkbox" style={{ width: 'auto' }} checked={svcForm.active !== false} onChange={(e) => setSvcForm({ ...svcForm, active: e.target.checked })} /> Visible</label>}
          <button className="btn full" style={{ marginTop: 10 }}>{editId ? 'Guardar cambios' : 'Añadir servicio'}</button>
        </form>
      </>}

      {tab === 'espera' && <>
        <h2>Ofertas de hueco</h2>
        <p className="muted small">Al cancelar una cita, el hueco se ofrece automáticamente al primero compatible. El aviso por WhatsApp queda asistido (pendiente conexión GHL): usa el botón para abrir WhatsApp con el mensaje listo.</p>
        {offers.length === 0 && <p className="muted">Aún no hay ofertas.</p>}
        {offers.map((o) => {
          const w = waitlist.find((x) => x.id === o.waitlistId);
          const text = encodeURIComponent(`Hola ${w?.clientName || ''}, se ha liberado un hueco en ${biz.name} el ${o.date} a las ${fmtMin(o.startMin)}. ¿Te viene bien?`);
          const phone = (w?.clientPhone || '').replace(/\D/g, '');
          return <div className="card" key={o.id} style={{ padding: 14 }}>
            <b>{w?.clientName || 'Cliente'}</b> · {o.date} {fmtMin(o.startMin)} <span className="pill offer">{o.status}</span>
            <br /><span className="muted small">Caduca {new Date(o.expiresAt).toLocaleString('es-ES')} · {w?.clientPhone}</span>
            {o.status === 'pending' && <div className="row" style={{ marginTop: 10 }}>
              <a className="btn small secondary" target="_blank" href={`https://wa.me/${phone}?text=${text}`}>Avisar por WhatsApp</a>
              <button className="btn small ok" onClick={() => offerAction(o.id, 'accept')}>Confirmar cita</button>
              <button className="btn small danger" onClick={() => offerAction(o.id, 'reject')}>Rechazar</button>
            </div>}
          </div>;
        })}
        <h2>Cola por orden de llegada</h2>
        {waitlist.length === 0 && <p className="muted">Nadie en espera.</p>}
        {waitlist.map((w, i) => (
          <div className="card" key={w.id} style={{ padding: 14 }}>
            <b>{i + 1}. {w.clientName}</b> <span className="pill">{w.status}</span>
            <br /><span className="muted small">{w.clientPhone}{w.clientEmail ? ` · ${w.clientEmail}` : ''}{w.serviceId ? ` · ${svcName(w.serviceId)}` : ''}{w.preferredDate ? ` · prefiere ${w.preferredDate}` : ''}</span>
          </div>
        ))}
      </>}

      {tab === 'ajustes' && (
        <form className="card" onSubmit={saveHours}>
          <h2>Horario de reservas</h2>
          <div className="row">
            <label>Abre a las<input type="number" min="0" max="23" value={biz.openHour} onChange={(e) => setBiz({ ...biz, openHour: Number(e.target.value) })} /></label>
            <label>Cierra a las<input type="number" min="1" max="24" value={biz.closeHour} onChange={(e) => setBiz({ ...biz, closeHour: Number(e.target.value) })} /></label>
          </div>
          <p className="small muted">Días abiertos</p>
          <div className="row">{DAYS.map((label, i) => (
            <button type="button" key={i} className={`slot ${biz.openDays.includes(i) ? 'on' : ''}`}
              onClick={() => setBiz({ ...biz, openDays: biz.openDays.includes(i) ? biz.openDays.filter((x: number) => x !== i) : [...biz.openDays, i] })}>{label}</button>
          ))}</div>
          <button className="btn full" style={{ marginTop: 14 }}>Guardar horario</button>
        </form>
      )}
    </main>
  );
}
