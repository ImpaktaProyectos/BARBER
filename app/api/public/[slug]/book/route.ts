import { json, err, isDate, fmtMin } from '@/lib/helpers';
import { store, uid } from '@/lib/store';
import crypto from 'crypto';
export const dynamic = 'force-dynamic';
export async function POST(req: Request, { params }: { params: { slug: string } }) {
  const b = await store.businessBySlug(params.slug);
  if (!b) return err('Peluquería no encontrada.', 404);
  const d = await req.json().catch(() => ({}));
  if (!d.clientName?.trim() || !d.clientPhone?.trim()) return err('Nombre y teléfono obligatorios.');
  if (!isDate(d.date)) return err('Fecha no válida.');
  if (d.date < new Date().toISOString().slice(0, 10)) return err('Esa fecha ya ha pasado.');
  const service = await store.getService(b.id, d.serviceId);
  if (!service || !service.active) return err('Servicio no encontrado.', 404);
  const startMin = Number(d.startMin);
  const dow = new Date(d.date + 'T12:00:00Z').getUTCDay();
  if (!b.openDays.includes(dow)) return err('Ese día está cerrado.');
  if (!Number.isInteger(startMin) || startMin < b.openHour * 60 || startMin + service.durationMin > b.closeHour * 60)
    return err('Hora fuera del horario.');
  const endMin = startMin + service.durationMin;
  if (await store.hasOverlap(b.id, d.date, startMin, endMin))
    return err('Ese hueco acaba de ocuparse. Elige otra hora o apúntate a la lista de espera.', 409);
  const appt = await store.createAppointment({
    id: uid(), businessId: b.id, serviceId: service.id,
    clientName: d.clientName.trim(), clientPhone: d.clientPhone.trim(),
    date: d.date, startMin, endMin, status: 'booked',
    code: crypto.randomBytes(3).toString('hex').toUpperCase(), createdAt: new Date().toISOString(),
  });
  return json({ ok: true, code: appt.code, date: appt.date, time: fmtMin(startMin), service: service.name, business: b.name }, 201);
}
