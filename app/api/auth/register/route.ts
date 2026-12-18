import { json, err, slugify, RESERVED } from '@/lib/helpers';
import { store, uid } from '@/lib/store';
import { hashPassword, setSession, publicBusiness } from '@/lib/auth';
import { setDeviceCookie, audit } from '@/lib/twofactor';
export const dynamic = 'force-dynamic';
export async function POST(req: Request) {
  const { name, slug: rawSlug, email, password } = await req.json().catch(() => ({}));
  if (!name?.trim() || !email?.includes('@') || !password || password.length < 8)
    return err('Nombre, email válido y contraseña de al menos 8 caracteres.');
  const slug = slugify(rawSlug || name);
  if (!slug || RESERVED.includes(slug)) return err('Ese enlace (slug) no está disponible.');
  if (await store.businessBySlug(slug)) return err('Ese enlace ya está en uso. Prueba otro.', 409);
  if (await store.businessByEmail(email.toLowerCase().trim())) return err('Ya existe una cuenta con ese email.', 409);
  const b = await store.createBusiness({
    id: uid(), name: name.trim(), slug, email: email.toLowerCase().trim(),
    passwordHash: hashPassword(password), openHour: 10, closeHour: 20, openDays: [1, 2, 3, 4, 5, 6],
    createdAt: new Date().toISOString(),
    // Smoke/pruebas nunca contaminan el buscador público
    isTest: req.headers.get('x-mavia-smoke') === '1' || /@(test|example|demo|smoke)\./.test(email.toLowerCase()),
  });
  // Servicio inicial editable, para que la página pública no nazca vacía
  await store.createService({ id: uid(), businessId: b.id, name: 'Corte', priceCents: 1500, durationMin: 30, featured: true, offerPriceCents: null, active: true });
  setSession(b.id); setDeviceCookie(b.id); await audit(b.id, 'account_registered', req, 'dispositivo inicial reconocido');
  return json({ business: publicBusiness(b) }, 201);
}
