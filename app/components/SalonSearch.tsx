'use client';
import { useEffect, useRef, useState } from 'react';
const eur = (c: number) => { const v = c / 100; return (Number.isInteger(v) ? String(v) : v.toFixed(2).replace('.', ',')) + ' €'; };
// Entrada del cliente SIN registro: buscar barbería/peluquería y reservar.
// Si la PWA se instaló desde un salón (o hay salón favorito) y se abre instalada, va directo a ese salón.
export default function SalonSearch() {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<any[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [fav, setFav] = useState<any>(null);
  const [saved, setSaved] = useState<any>(null);
  const timer = useRef<any>(null);
  useEffect(() => {
    try {
      const f = JSON.parse(localStorage.getItem('mh-favorite-salon') || 'null');
      if (f?.slug) {
        setFav(f);
        const standalone = window.matchMedia?.('(display-mode: standalone)').matches || (navigator as any).standalone;
        if (standalone && !sessionStorage.getItem('mh-pwa-redirected')) {
          sessionStorage.setItem('mh-pwa-redirected', '1');
          location.replace('/' + f.slug + '?desde=pwa');
          return;
        }
      }
      const d = JSON.parse(localStorage.getItem('mh-client-data') || 'null');
      if (d?.name) setSaved(d);
    } catch {}
  }, []);
  function search(v: string) {
    setQ(v);
    clearTimeout(timer.current);
    if (v.trim().length < 2) { setResults(null); return; }
    timer.current = setTimeout(async () => {
      setBusy(true);
      try {
        const r = await fetch('/api/public/search?q=' + encodeURIComponent(v.trim()));
        const d = await r.json();
        setResults(d.results || []);
      } catch { setResults([]); } finally { setBusy(false); }
    }, 300);
  }
  function forget() {
    try { localStorage.removeItem('mh-client-data'); } catch {}
    setSaved(null);
  }
  return (
    <div className="finder">
      {fav && (
        <a className="finder-fav" href={'/' + fav.slug}>
          <span><b>Tu barbería: {fav.name}</b><small>Reserva en un toque, sin registrarte</small></span>
          <span aria-hidden="true">→</span>
        </a>
      )}
      <div className="finder-head">
        <label className="finder-label" htmlFor="finder-q">Encuentra tu barbería</label>
        <p>Busca como quieras: por el <b>nombre de la barbería</b>, el <b>nombre de tu peluquero o barbero</b>, tu <b>ciudad</b> o el <b>servicio</b> que necesitas.</p>
      </div>
      <div className="finder-box">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        <input id="finder-q" value={q} onChange={(e) => search(e.target.value)} placeholder="Ej. Barbería Norte, Roberto, Cuenca o corte…"
          autoComplete="off" enterKeyHint="search" aria-describedby="finder-help" />
        {q && <button type="button" className="finder-clear" aria-label="Borrar búsqueda" onClick={() => search('')}>×</button>}
      </div>
      <div className="finder-chips" id="finder-help" aria-label="Ejemplos de búsqueda">
        {[['Nombre del salón','barbería'],['Peluquero','Roberto'],['Ciudad','Cuenca'],['Corte','corte'],['Barba','barba'],['Tinte','tinte']].map(([label,v])=>(
          <button key={label} type="button" onClick={() => search(v)}>{label}</button>))}
      </div>
      <p className="muted small finder-note">Sin crear cuenta: elige tu salón, el servicio y la hora. Solo te pedimos nombre y teléfono al confirmar.</p>
      {busy && <p className="muted small" role="status">Buscando salones…</p>}
      {results !== null && !busy && results.length === 0 && (
        <div className="finder-empty" role="status">
          <b>No encontramos salones con «{q}» todavía</b>
          <p>Prueba solo con el nombre de tu peluquero, tu ciudad o un servicio como «corte». Si tu barbería te dio su enlace directo, ábrelo y guárdalo en tu pantalla de inicio.</p>
          <div className="finder-chips">{['corte','barba','tinte'].map(v=><button key={v} type="button" onClick={()=>search(v)}>Buscar {v}</button>)}</div>
        </div>
      )}
      {results && results.length > 0 && (
        <>
        <p className="finder-count" role="status">{results.length} {results.length===1?'salón encontrado':'salones encontrados'} · toca para reservar</p>
        <div className="finder-results">
          {results.map((r) => (
            <a key={r.slug} className="finder-card" href={'/' + r.slug}>
              {r.coverUrl ? <img src={r.coverUrl} alt="" /> :
                <span className="finder-thumb" style={{ background: r.themeColor || '#2451DC' }} aria-hidden="true">{r.name.slice(0, 1)}</span>}
              <span className="finder-main">
                <b>{r.name}</b>
                {r.professionals?.length>0 && <small className="finder-pro">Con {r.professionals.join(', ')}</small>}
                {r.address && <small>{r.address}</small>}
                <small>{r.services.map((s: any) => s.name).join(' · ')}{r.serviceCount > r.services.length ? '…' : ''}</small>
                {r.matchedBy?.length>0 && <span className="finder-match">Coincide por {r.matchedBy.map((m:string)=>({salon:'nombre del salón',profesional:'peluquero',ciudad:'ciudad',servicio:'servicio'} as any)[m]).join(' · ')}</span>}
              </span>
              <span className="finder-price"><small>desde</small><b>{eur(r.fromPriceCents)}</b><span className="finder-go">Reservar →</span></span>
            </a>
          ))}
        </div>
        </>
      )}
      {saved && (
        <p className="muted small">Tus datos están guardados solo en este dispositivo ({saved.name}) para reservar más rápido.{' '}
          <button type="button" className="finder-forget" onClick={forget}>Borrar mis datos guardados</button></p>
      )}
    </div>
  );
}
