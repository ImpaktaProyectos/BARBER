import { json, err } from '@/lib/helpers';
import { store } from '@/lib/store';
import { verifyPassword, setSession, publicBusiness } from '@/lib/auth';
export const dynamic = 'force-dynamic';
export async function POST(req: Request) {
  const { email, password } = await req.json().catch(() => ({}));
  const b = email ? await store.businessByEmail(String(email).toLowerCase().trim()) : null;
  if (!b || !password || !verifyPassword(password, b.passwordHash)) return err('Email o contraseña incorrectos.', 401);
  setSession(b.id);
  return json({ business: publicBusiness(b) });
}
