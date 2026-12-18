import { NextResponse } from 'next/server';
export const json = (data: any, status = 200) => NextResponse.json(data, { status });
export const err = (msg: string, status = 400) => NextResponse.json({ error: msg }, { status });
export const fmtMin = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const todayStr = () => new Date().toISOString().slice(0, 10);
export const isDate = (s: any) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s));
export const RESERVED = ['login', 'register', 'panel', 'api', 'admin', 'health', 'propuesta-a', 'propuesta-b'];
export function slugify(s: string) {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
}
export const isEmail = (s: any) => typeof s === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());
