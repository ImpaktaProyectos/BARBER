import { json, err, isDate } from '@/lib/helpers';
import { store } from '@/lib/store';
import { freeSlots } from '@/lib/slots';
import { processQueuesSoon } from '@/lib/queues';
export const dynamic = 'force-dynamic';
export async function GET(req: Request, { params }: { params: { slug: string } }) {
  processQueuesSoon(); // recordatorios puntuales también con tráfico normal
  const b = await store.businessBySlug(params.slug);
  if (!b) return err('Peluquería no encontrada.', 404);
  const q = new URL(req.url).searchParams;
  const date = q.get('date') || '';
  const serviceId = q.get('serviceId') || '';
  if (!isDate(date)) return err('Fecha no válida (YYYY-MM-DD).');
  const service = await store.getService(b.id, serviceId);
  if (!service || !service.active) return err('Servicio no encontrado.', 404);
  return json({ date, slots: await freeSlots(b, service, date) });
}
