'use client';
import { useEffect } from 'react';
// Aparición al entrar en pantalla para [data-reveal]. Con movimiento reducido, todo visible al instante.
export default function Reveal() {
  useEffect(() => {
    const els = [...document.querySelectorAll<HTMLElement>('[data-reveal]')];
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !('IntersectionObserver' in window)) { els.forEach((e) => e.setAttribute('data-in', '1')); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.setAttribute('data-in', '1'); io.unobserve(e.target); }
    }), { threshold: 0.14, rootMargin: '0px 0px -8% 0px' });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);
  return null;
}
