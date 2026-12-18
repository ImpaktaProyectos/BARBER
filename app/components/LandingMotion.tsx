'use client';
import { useEffect } from 'react';
export default function LandingMotion(){
 useEffect(()=>{
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const els=[...document.querySelectorAll<HTMLElement>('.reveal')];
  if(reduced||!('IntersectionObserver' in window)){els.forEach(e=>e.classList.add('in'));return;}
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}}),{threshold:.12,rootMargin:'0px 0px -6% 0px'});
  els.forEach(e=>io.observe(e));
  let raf=0;
  const par=[...document.querySelectorAll<HTMLElement>('[data-parallax]')];
  const onScroll=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{const vh=innerHeight;par.forEach(el=>{const r=el.getBoundingClientRect();const p=(r.top+r.height/2-vh/2)/vh;el.style.transform=`translate3d(0,${(-p*18).toFixed(1)}px,0)`;});});};
  addEventListener('scroll',onScroll,{passive:true});onScroll();
  return ()=>{io.disconnect();removeEventListener('scroll',onScroll);cancelAnimationFrame(raf);};
 },[]);
 return null;
}
export function BarberMotion(){
 return (<div className="barber-motion" aria-hidden="true">
  <svg viewBox="0 0 520 120" fill="none">
   <defs><clipPath id="poleClip"><rect x="452" y="14" width="34" height="92" rx="17"/></clipPath></defs>
   <path className="cut-line" d="M8 82 C110 30 190 108 292 58 S430 34 512 62" stroke="currentColor" strokeWidth="2" strokeDasharray="7 9"/>
   <g className="scissors" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
    <circle cx="74" cy="88" r="11"/><circle cx="74" cy="52" r="11"/>
    <path className="blade b1" d="M82 82 L150 48"/><path className="blade b2" d="M82 58 L150 92"/>
   </g>
   <g className="razor" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <path d="M250 84 L338 42 L352 58 L276 94 Z"/><path d="M250 84 L222 104"/>
   </g>
   <rect x="452" y="14" width="34" height="92" rx="17" stroke="currentColor" strokeWidth="3"/>
   <g clipPath="url(#poleClip)" className="pole-stripes"><path d="M440 118 L500 52 M440 92 L500 26 M440 66 L500 0 M440 144 L500 78" stroke="currentColor" strokeWidth="13"/></g>
  </svg>
 </div>);
}
