import { json, err } from '@/lib/helpers';
import { currentBusiness, publicBusiness } from '@/lib/auth';
export const dynamic = 'force-dynamic';
export async function GET() {
  const b = await currentBusiness();
  if (!b) return err('Sin sesión.', 401);
  return json({ business: publicBusiness(b) });
}
