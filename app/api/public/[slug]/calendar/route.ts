import { err } from '@/lib/helpers';
import { store } from '@/lib/store';
import { buildIcs } from '@/lib/calendar';
import { emailDomain } from '@/lib/email';
export const dynamic = 'force-dynamic';
// Descarga .ics de UNA cita con su código privado: Apple/Android/Outlook la abren y la guardan.
export async function GET(req: Request, { params }: { params: { slug: string } }) {
  const code = (new URL(req.url).searchParams.get('code') || '').trim().toUpperCase();
  if (!code) return err('Falta el código privado.');
  const b = await store.businessBySlug(params.slug); if (!b) return err('Peluquería no encontrada.', 404);
  const appt = (await store.listAppointments(b.id)).find((a) => a.code === code);
  if (!appt) return err('No encontramos esa cita.', 404);
  const service = await store.getService(b.id, appt.serviceId);
  const origin = new URL(req.url).origin;
  const ics = buildIcs({ uid: `${appt.id}@mavia-hair`, title: `${service?.name || 'Cita'} · ${b.name}`,
    description: `Cita en ${b.name}. Código privado: ${appt.code}. Gestiona tu cita: ${origin}/${b.slug}`,
    location: b.address || b.name, url: `${origin}/${b.slug}`, date: appt.date, startMin: appt.startMin, endMin: appt.endMin,
    organizerName: b.name, organizerEmail: emailDomain() ? `${b.slug}@${emailDomain()}` : b.email,
    attendeeName: appt.clientName, attendeeEmail: appt.clientEmail,
    method: appt.status === 'cancelled' ? 'CANCEL' : 'REQUEST' });
  return new Response(ics, { headers: { 'Content-Type': 'text/calendar; charset=utf-8',
    'Content-Disposition': 'attachment; filename="cita.ics"', 'Cache-Control': 'no-store' } });
}
