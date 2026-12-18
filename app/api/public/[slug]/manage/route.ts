import { json, err, fmtMin } from '@/lib/helpers';
import { store } from '@/lib/store';
import { sendBookingConfirmation, bookingCalendar } from '@/lib/email';
export const dynamic = 'force-dynamic';
async function find(slug: string, code: string) {
  const b = await store.businessBySlug(slug); if (!b) return null;
  const appt = (await store.listAppointments(b.id)).find((a) => a.code === code.trim().toUpperCase());
  if (!appt) return null;
  const service = await store.getService(b.id, appt.serviceId);
  return { b, appt, service };
}
const view = (x: any, origin: string) => json({ service: x.service?.name || 'Cita', business: x.b.name, date: x.appt.date,
  time: fmtMin(x.appt.startMin), endTime: fmtMin(x.appt.endMin), status: x.appt.status,
  calendar: bookingCalendar({ clientName: x.appt.clientName, brand: x.b, service: x.service?.name || 'Cita', date: x.appt.date,
    time: fmtMin(x.appt.startMin), startMin: x.appt.startMin, endMin: x.appt.endMin, code: x.appt.code,
    appointmentId: x.appt.id, origin, cancelled: x.appt.status === 'cancelled' }) });
export async function GET(req: Request, { params }: { params: { slug: string } }) {
  const code = req.headers.get('x-booking-code') || '';
  if (!code) return err('Escribe tu código privado.');
  const x = await find(params.slug, code); if (!x) return err('No encontramos esa cita.', 404);
  return view(x, new URL(req.url).origin);
}
export async function POST(req: Request, { params }: { params: { slug: string } }) {
  const { code, action } = await req.json().catch(() => ({}));
  if (!code || action !== 'cancel') return err('Acción no válida.');
  const x = await find(params.slug, code); if (!x) return err('No encontramos esa cita.', 404);
  if (x.appt.status !== 'cancelled') {
    await store.setAppointmentStatus(x.b.id, x.appt.id, 'cancelled');
    await store.cancelPushForAppointment(x.appt.id).catch(() => {});
    x.appt.status = 'cancelled';
    // Correo de cancelación con .ics METHOD:CANCEL (mismo UID: el calendario la retira)
    if (x.appt.clientEmail) await sendBookingConfirmation({ to: x.appt.clientEmail, clientName: x.appt.clientName, brand: x.b,
      service: x.service?.name || 'Cita', date: x.appt.date, time: fmtMin(x.appt.startMin), startMin: x.appt.startMin,
      endMin: x.appt.endMin, code: x.appt.code, appointmentId: x.appt.id, origin: new URL(req.url).origin, cancelled: true }).catch(() => null);
  }
  return view(x, new URL(req.url).origin);
}
