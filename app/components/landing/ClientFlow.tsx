'use client';
import { useEffect, useRef, useState } from 'react';

type Step = { title: string; text: string; shot: string; alt: string; focus: string; zoom?: number };
// Pasos del cliente con móvil fijo (sticky) que cambia de pantalla según el paso visible.
export default function ClientFlow({ steps, s }: { steps: Step[]; s: Record<string, string> }) {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLLIElement | null)[]>([]);
  useEffect(() => {
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i)); });
    }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
    refs.current.forEach((r) => r && io.observe(r));
    return () => io.disconnect();
  }, []);
  return (
    <div className={s.flow}>
      <ol className={s.flowSteps}>
        {steps.map((st, i) => (
          <li key={st.title} data-i={i} ref={(el) => { refs.current[i] = el; }} className={i === active ? s.flowOn : undefined}>
            <span className={s.flowNum} aria-hidden="true">{i + 1}</span>
            <div>
              <h3>{st.title}</h3>
              <p>{st.text}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className={s.flowStick}>
        <div className={s.phone}>
          {steps.map((st, i) => (
            <img key={st.title} src={st.shot} alt={st.alt} loading="lazy" className={i === active ? s.phoneOn : undefined}
              style={{ objectPosition: st.focus, transform: `scale(${st.zoom ?? 1})`, transformOrigin: st.focus }} />
          ))}
        </div>
      </div>
    </div>
  );
}
