import { json, err } from '@/lib/helpers';
import { store } from '@/lib/store';
import { currentBusiness } from '@/lib/auth';
export const dynamic = 'force-dynamic';
export async function GET() {
  const b = await currentBusiness(); if (!b) return err('Sin sesión.', 401);
  const [waitlist, offers] = await Promise.all([store.listWaitlist(b.id), store.listOffers(b.id)]);
  return json({ waitlist, offers });
}
