import { json, err, isDate, isEmail } from '@/lib/helpers';
import { store, uid } from '@/lib/store';
export const dynamic = 'force-dynamic';
export async function POST(req: Request, { params }: { params: { slug: string } }) {
  const b = await store.businessBySlug(params.slug);
  if (!b) return err('Peluquería no encontrada.', 404);
  const d = await req.json().catch(() => ({}));
  if (!d.clientName?.trim() || !d.clientPhone?.trim()) return err('Nombre y teléfono obligatorios.');
  const clientEmail = d.clientEmail?.trim() ? d.clientEmail.trim().toLowerCase() : null;
  if (clientEmail && !isEmail(clientEmail)) return err('Correo no válido.');
  let serviceId: string | null = null;
  if (d.serviceId) {
    const s = await store.getService(b.id, d.serviceId);
    if (!s) return err('Servicio no encontrado.', 404);
    serviceId = s.id;
  }
  const entry = await store.addWaitlist({
    id: uid(), businessId: b.id, serviceId,
    clientName: d.clientName.trim(), clientPhone: d.clientPhone.trim(), clientEmail,
    preferredDate: isDate(d.preferredDate) ? d.preferredDate : null,
    status: 'waiting', createdAt: new Date().toISOString(),
  });
  const queue = (await store.listWaitlist(b.id)).filter((w) => w.status === 'waiting');
  const position = queue.findIndex((w) => w.id === entry.id) + 1;
  return json({ ok: true, position, message: 'Te avisaremos si se libera un hueco.' }, 201);
}
