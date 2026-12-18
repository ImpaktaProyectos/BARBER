import { json, err, fmtMin } from '@/lib/helpers';
import { store, uid } from '@/lib/store';
import { currentBusiness } from '@/lib/auth';
import { sendWaitlistOffer } from '@/lib/email';
export const dynamic = 'force-dynamic';
const STATUSES = ['booked', 'done', 'cancelled'];
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const b = await currentBusiness(); if (!b) return err('Sin sesión.', 401);
  const { status } = await req.json().catch(() => ({}));
  if (!STATUSES.includes(status)) return err('Estado no válido.');
  const appt = await store.getAppointment(b.id, params.id);
  if (!appt) return err('Cita no encontrada.', 404);
  await store.setAppointmentStatus(b.id, params.id, status);
  if (status === 'cancelled') await store.cancelPushForAppointment(params.id).catch(() => {});

  // Al cancelar: ofrecer el hueco al primero compatible de la lista de espera.
  let offer = null;
  if (status === 'cancelled' && appt.status !== 'cancelled') {
    const queue = (await store.listWaitlist(b.id)).filter((w) =>
      w.status === 'waiting' &&
      (!w.preferredDate || w.preferredDate === appt.date) &&
      (!w.serviceId || w.serviceId === appt.serviceId));
    if (queue.length) {
      const first = queue[0];
      offer = await store.createOffer({
        id: uid(), businessId: b.id, waitlistId: first.id, date: appt.date, startMin: appt.startMin,
        expiresAt: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(), status: 'pending',
        createdAt: new Date().toISOString(),
      });
      await store.setWaitlistStatus(b.id, first.id, 'offered');
      (offer as any).clientName = first.clientName;
      (offer as any).clientPhone = first.clientPhone;
      (offer as any).time = fmtMin(appt.startMin);
      (offer as any).whatsapp = 'pendiente/asistido: aún sin conexión GHL, avisa desde el panel';
      const email = await sendWaitlistOffer({ to: first.clientEmail, clientName: first.clientName, business: b.name, date: appt.date, time: fmtMin(appt.startMin), expiresAt: offer.expiresAt });
      (offer as any).emailStatus = email.status;
    }
  }
  return json({ ok: true, status, offer });
}
