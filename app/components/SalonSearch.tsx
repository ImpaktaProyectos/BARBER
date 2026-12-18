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
      <label className="finder-label" htmlFor="finder-q">Busco barbería</label>
      <div className="finder-box">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        <input id="finder-q" value={q} onChange={(e) => search(e.target.value)} placeholder="Nombre, ciudad o servicio (ej. corte, Cuenca…)"
          autoComplete="off" enterKeyHint="search" />
      </div>
      <p className="muted small">Sin crear cuenta: elige tu salón, el servicio y la hora. Solo te pedimos nombre y teléfono al confirmar.</p>
      {busy && <p className="muted small" role="status">Buscando…</p>}
      {results !== null && !busy && results.length === 0 && (
        <p className="muted small">No encontramos salones con eso todavía. Prueba con el nombre o la ciudad, o pide a tu barbería su enlace directo.</p>
      )}
      {results && results.length > 0 && (
        <div className="finder-results">
          {results.map((r) => (
            <a key={r.slug} className="finder-card" href={'/' + r.slug}>
              {r.coverUrl ? <img src={r.coverUrl} alt="" /> :
                <span className="finder-thumb" style={{ background: r.themeColor || '#2451DC' }} aria-hidden="true">{r.name.slice(0, 1)}</span>}
              <span className="finder-main">
                <b>{r.name}</b>
                {r.address && <small>{r.address}</small>}
                <small>{r.services.map((s: any) => s.name).join(' · ')}{r.serviceCount > r.services.length ? '…' : ''}</small>
              </span>
              <span className="finder-price"><small>desde</small><b>{eur(r.fromPriceCents)}</b><span className="finder-go">Reservar →</span></span>
            </a>
          ))}
        </div>
      )}
      {saved && (
        <p className="muted small">Tus datos están guardados solo en este dispositivo ({saved.name}) para reservar más rápido.{' '}
          <button type="button" className="finder-forget" onClick={forget}>Borrar mis datos guardados</button></p>
      )}
    </div>
  );
}
