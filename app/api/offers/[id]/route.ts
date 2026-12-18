import { json, err } from '@/lib/helpers';
import { store, uid } from '@/lib/store';
import { currentBusiness } from '@/lib/auth';
import crypto from 'crypto';
import { sendBookingConfirmation } from '@/lib/email';
import { fmtMin } from '@/lib/helpers';
export const dynamic = 'force-dynamic';
// action: 'accept' crea la cita para el cliente de la lista de espera si el hueco sigue libre.
// action: 'reject' devuelve al cliente a la cola.
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const b = await currentBusiness(); if (!b) return err('Sin sesión.', 401);
  const { action } = await req.json().catch(() => ({}));
  const offer = (await store.listOffers(b.id)).find((o) => o.id === params.id);
  if (!offer) return err('Oferta no encontrada.', 404);
  if (offer.status !== 'pending') return err('Esta oferta ya no está pendiente.', 409);
  const entry = (await store.listWaitlist(b.id)).find((w) => w.id === offer.waitlistId);
  if (!entry) return err('Cliente de lista de espera no encontrado.', 404);

  if (action === 'reject') {
    await store.setOfferStatus(b.id, offer.id, 'rejected');
    await store.setWaitlistStatus(b.id, entry.id, 'waiting');
    return json({ ok: true });
  }
  if (action !== 'accept') return err('Acción no válida.');
  if (new Date(offer.expiresAt) < new Date()) return err('La oferta ha caducado.', 409);
  const services = await store.listServices(b.id, true);
  const service = services.find((s) => s.id === entry.serviceId) || services[0];
  if (!service) return err('No hay servicio activo para crear la cita.');
  const endMin = offer.startMin + service.durationMin;
  if (await store.hasOverlap(b.id, offer.date, offer.startMin, endMin)) return err('El hueco ya está ocupado.', 409);
  const appt = await store.createAppointment({
    id: uid(), businessId: b.id, serviceId: service.id, clientName: entry.clientName, clientPhone: entry.clientPhone, clientEmail: entry.clientEmail ?? null,
    date: offer.date, startMin: offer.startMin, endMin, status: 'booked',
    code: crypto.randomBytes(3).toString('hex').toUpperCase(), createdAt: new Date().toISOString(),
  });
  await store.setOfferStatus(b.id, offer.id, 'accepted');
  await store.setWaitlistStatus(b.id, entry.id, 'booked');
  const email = await sendBookingConfirmation({ to: entry.clientEmail, clientName: entry.clientName, brand: b, service: service.name, date: offer.date, time: fmtMin(offer.startMin), startMin: offer.startMin, endMin, code: appt.code, appointmentId: appt.id, origin: new URL(req.url).origin });
  return json({ ok: true, appointment: appt, emailStatus: email.status });
}
