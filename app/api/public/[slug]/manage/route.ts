import { json, err, fmtMin } from '@/lib/helpers';
import { store } from '@/lib/store';
export const dynamic = 'force-dynamic';
async function find(slug: string, code: string) {
  const b = await store.businessBySlug(slug); if (!b) return null;
  const appt = (await store.listAppointments(b.id)).find((a) => a.code === code.trim().toUpperCase());
  if (!appt) return null;
  const service = await store.getService(b.id, appt.serviceId);
  return { b, appt, service };
}
const view = (x: any) => json({ service: x.service?.name || 'Cita', business: x.b.name, date: x.appt.date, time: fmtMin(x.appt.startMin), status: x.appt.status });
export async function GET(req: Request, { params }: { params: { slug: string } }) {
  const code = req.headers.get('x-booking-code') || '';
  if (!code) return err('Escribe tu código privado.');
  const x = await find(params.slug, code); if (!x) return err('No encontramos esa cita.', 404);
  return view(x);
}
export async function POST(req: Request, { params }: { params: { slug: string } }) {
  const { code, action } = await req.json().catch(() => ({}));
  if (!code || action !== 'cancel') return err('Acción no válida.');
  const x = await find(params.slug, code); if (!x) return err('No encontramos esa cita.', 404);
  if (x.appt.status !== 'cancelled') await store.setAppointmentStatus(x.b.id, x.appt.id, 'cancelled');
  x.appt.status = 'cancelled'; return view(x);
}
