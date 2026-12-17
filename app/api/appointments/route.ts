import { json, err } from '@/lib/helpers';
import { store } from '@/lib/store';
import { currentBusiness } from '@/lib/auth';
export const dynamic = 'force-dynamic';
export async function GET(req: Request) {
  const b = await currentBusiness(); if (!b) return err('Sin sesión.', 401);
  const date = new URL(req.url).searchParams.get('date') || undefined;
  const [appointments, services] = await Promise.all([store.listAppointments(b.id, date), store.listServices(b.id)]);
  return json({ appointments, services });
}
