import { json, err } from '@/lib/helpers';
import { store } from '@/lib/store';
import { currentBusiness } from '@/lib/auth';
import { processQueuesSoon } from '@/lib/queues';
export const dynamic = 'force-dynamic';
export async function GET(req: Request) {
  processQueuesSoon(); // recordatorios puntuales también con tráfico normal
  const b = await currentBusiness(); if (!b) return err('Sin sesión.', 401);
  const date = new URL(req.url).searchParams.get('date') || undefined;
  const [appointments, services] = await Promise.all([store.listAppointments(b.id, date), store.listServices(b.id)]);
  return json({ appointments, services });
}
import { uid } from '@/lib/store';
import crypto from 'crypto';
export async function POST(req: Request) {
  const b = await currentBusiness(); if (!b) return err('Sin sesión.', 401);
  const d = await req.json().catch(() => ({}));
  const date = d.date, startMin = Number(d.startMin);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '') || !Number.isInteger(startMin)) return err('Fecha u hora no válidas.');
  if (d.block) {
    const dur = Math.max(5, Math.min(480, Number(d.durationMin) || 30));
    if (await store.hasOverlap(b.id, date, startMin, startMin + dur)) return err('Ese tramo ya está ocupado.', 409);
    const a = await store.createAppointment({ id: uid(), businessId: b.id, serviceId: '', clientName: d.label?.trim() || 'Bloqueo', clientPhone: '', date, startMin, endMin: startMin + dur, status: 'blocked', code: crypto.randomBytes(3).toString('hex').toUpperCase(), createdAt: new Date().toISOString() });
    return json({ appointment: a }, 201);
  }
  if (!d.clientName?.trim()) return err('Nombre obligatorio.');
  const service = await store.getService(b.id, d.serviceId);
  if (!service) return err('Servicio no encontrado.', 404);
  const endMin = startMin + service.durationMin;
  if (await store.hasOverlap(b.id, date, startMin, endMin)) return err('Ese hueco ya está ocupado.', 409);
  const a = await store.createAppointment({ id: uid(), businessId: b.id, serviceId: service.id, clientName: d.clientName.trim(), clientPhone: (d.clientPhone || '').trim(), date, startMin, endMin, status: 'booked', code: crypto.randomBytes(3).toString('hex').toUpperCase(), createdAt: new Date().toISOString() });
  return json({ appointment: a }, 201);
}
