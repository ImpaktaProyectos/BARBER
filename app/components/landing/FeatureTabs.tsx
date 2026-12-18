'use client';
import { useEffect, useRef, useState } from 'react';

type Tab = { key: string; title: string; text: string; shot: string; alt: string; note: string };
// Pestañas con avance automático (se detiene al interactuar) y móvil con transición entre pantallas.
export default function FeatureTabs({ tabs, s }: { tabs: Tab[]; s: Record<string, string> }) {
  const [i, setI] = useState(0);
  const [auto, setAuto] = useState(true);
  const host = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.3 });
    if (host.current) io.observe(host.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!auto || !inView || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setTimeout(() => setI((v) => (v + 1) % tabs.length), 5200);
    return () => clearTimeout(t);
  }, [i, auto, inView, tabs.length]);
  return (
    <div ref={host} className={s.tabs}>
      <div className={s.tabList} role="tablist" aria-label="Funciones de la aplicación">
        {tabs.map((t, n) => (
          <button key={t.key} role="tab" type="button" aria-selected={n === i} aria-controls={`panel-${t.key}`} id={`tab-${t.key}`}
            className={n === i ? s.tabOn : s.tab} onClick={() => { setI(n); setAuto(false); }}>
            <span className={s.tabTitle}>{t.title}</span>
            <span className={s.tabText}>{t.text}</span>
            {n === i && auto && inView && <span className={s.tabBar} aria-hidden="true" />}
          </button>
        ))}
      </div>
      <div className={s.tabStage} role="tabpanel" id={`panel-${tabs[i].key}`} aria-labelledby={`tab-${tabs[i].key}`}>
        <div className={s.device}>
          {tabs.map((t, n) => <img key={t.key} src={t.shot} alt={n === i ? t.alt : ''} aria-hidden={n !== i} loading="lazy" className={n === i ? s.deviceOn : undefined} />)}
        </div>
        <p key={tabs[i].key} className={s.tabNote}>{tabs[i].note}</p>
      </div>
    </div>
  );
}
