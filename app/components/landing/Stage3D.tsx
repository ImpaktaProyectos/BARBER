'use client';
import { useEffect, useRef } from 'react';

type Props = { variant: 'noir' | 'studio'; className?: string; label: string; onBook?: (d: { day: string; time: string; count: number }) => void };

// Lienzo WebGL aislado: carga three.js solo en el cliente y cuando hace falta.
export default function Stage3D({ variant, className, label, onBook }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cb = useRef(onBook);
  cb.current = onBook;
  useEffect(() => {
    let dispose: (() => void) | undefined;
    let cancelled = false;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    (async () => {
      try {
        if (variant === 'noir') {
          const { mountNoir } = await import('../three/noirScene');
          if (!cancelled && canvas.current && host.current) dispose = mountNoir(canvas.current, host.current, reduced);
        } else {
          const { mountStudio } = await import('../three/studioScene');
          if (!cancelled && canvas.current && host.current) dispose = mountStudio(canvas.current, host.current, reduced, (d) => cb.current?.(d));
        }
        host.current?.setAttribute('data-ready', '1');
      } catch {
        host.current?.setAttribute('data-fallback', '1');
      }
    })();
    return () => { cancelled = true; dispose?.(); };
  }, [variant]);
  return (
    <div ref={host} className={className} role="img" aria-label={label}>
      <canvas ref={canvas} style={{ width: '100%', height: '100%', display: 'block' }} />
    </div>
  );
}
