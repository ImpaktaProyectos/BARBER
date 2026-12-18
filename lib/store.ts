import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

// Capa de datos con dos adaptadores reales:
// - Postgres (pg) si existe DATABASE_URL  -> persistente, apto para Vercel.
// - Archivo JSON local si no existe        -> solo desarrollo/prueba.
//   En Vercel sin DATABASE_URL el filesystem es efímero: los datos se pierden.

export type Business = { id: string; name: string; slug: string; email: string; passwordHash: string; openHour: number; closeHour: number; openDays: number[]; createdAt: string; themeColor?: string|null; address?: string|null; coverUrl?: string|null; notifications?: any; ownerPhone?: string|null };
export type Service = { id: string; businessId: string; name: string; priceCents: number; durationMin: number; featured: boolean; offerPriceCents: number | null; active: boolean; photoUrl?: string|null };
export type Appointment = { id: string; businessId: string; serviceId: string; clientName: string; clientPhone: string; clientEmail?: string | null; date: string; startMin: number; endMin: number; status: string; code: string; createdAt: string };
export type WaitlistEntry = { id: string; businessId: string; serviceId: string | null; clientName: string; clientPhone: string; clientEmail?: string | null; preferredDate: string | null; status: string; createdAt: string };
export type Offer = { id: string; businessId: string; waitlistId: string; date: string; startMin: number; expiresAt: string; status: string; createdAt: string };

export const uid = () => crypto.randomUUID();
export const storageMode = (): 'postgres' | 'blob' | 'file' => (process.env.DATABASE_URL ? 'postgres' : process.env.BLOB_READ_WRITE_TOKEN ? 'blob' : 'file');

/* ---------------- Postgres ---------------- */
let pool: any = null;
let schemaReady: Promise<void> | null = null;
async function db() {
  if (!pool) {
    const { Pool } = await import('pg');
    pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL || '') ? undefined : { rejectUnauthorized: false } });
  }
  if (!schemaReady) {
    schemaReady = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS businesses (id TEXT PRIMARY KEY, name TEXT NOT NULL, slug TEXT UNIQUE NOT NULL, email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL, open_hour INT NOT NULL DEFAULT 10, close_hour INT NOT NULL DEFAULT 20, open_days TEXT NOT NULL DEFAULT '[1,2,3,4,5,6]', created_at TIMESTAMPTZ NOT NULL DEFAULT now());
        CREATE TABLE IF NOT EXISTS services (id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE, name TEXT NOT NULL, price_cents INT NOT NULL, duration_min INT NOT NULL, featured BOOLEAN NOT NULL DEFAULT false, offer_price_cents INT, active BOOLEAN NOT NULL DEFAULT true);
        CREATE TABLE IF NOT EXISTS appointments (id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE, service_id TEXT NOT NULL, client_name TEXT NOT NULL, client_phone TEXT NOT NULL, date TEXT NOT NULL, start_min INT NOT NULL, end_min INT NOT NULL, status TEXT NOT NULL DEFAULT 'booked', code TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
        CREATE TABLE IF NOT EXISTS waitlist (id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE, service_id TEXT, client_name TEXT NOT NULL, client_phone TEXT NOT NULL, preferred_date TEXT, status TEXT NOT NULL DEFAULT 'waiting', created_at TIMESTAMPTZ NOT NULL DEFAULT now());
        CREATE TABLE IF NOT EXISTS offers (id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE, waitlist_id TEXT NOT NULL, date TEXT NOT NULL, start_min INT NOT NULL, expires_at TIMESTAMPTZ NOT NULL, status TEXT NOT NULL DEFAULT 'pending', created_at TIMESTAMPTZ NOT NULL DEFAULT now());
        ALTER TABLE appointments ADD COLUMN IF NOT EXISTS client_email TEXT;
        ALTER TABLE waitlist ADD COLUMN IF NOT EXISTS client_email TEXT;
        ALTER TABLE businesses ADD COLUMN IF NOT EXISTS theme_color TEXT;
        ALTER TABLE businesses ADD COLUMN IF NOT EXISTS address TEXT;
        ALTER TABLE businesses ADD COLUMN IF NOT EXISTS cover_url TEXT;
        ALTER TABLE services ADD COLUMN IF NOT EXISTS photo_url TEXT;
        ALTER TABLE businesses ADD COLUMN IF NOT EXISTS notifications TEXT;
        ALTER TABLE businesses ADD COLUMN IF NOT EXISTS owner_phone TEXT;
        CREATE INDEX IF NOT EXISTS idx_appt_biz_date ON appointments(business_id, date);
      `);
    })();
  }
  await schemaReady;
  return pool;
}
const bRow = (r: any): Business => ({ id: r.id, name: r.name, slug: r.slug, email: r.email, passwordHash: r.password_hash, openHour: r.open_hour, closeHour: r.close_hour, openDays: JSON.parse(r.open_days), createdAt: String(r.created_at), themeColor: r.theme_color ?? null, address: r.address ?? null, coverUrl: r.cover_url ?? null, notifications: r.notifications ? JSON.parse(r.notifications) : null, ownerPhone: r.owner_phone ?? null });
const sRow = (r: any): Service => ({ id: r.id, businessId: r.business_id, name: r.name, priceCents: r.price_cents, durationMin: r.duration_min, featured: r.featured, offerPriceCents: r.offer_price_cents, active: r.active, photoUrl: r.photo_url ?? null });
const aRow = (r: any): Appointment => ({ id: r.id, businessId: r.business_id, serviceId: r.service_id, clientName: r.client_name, clientPhone: r.client_phone, clientEmail: r.client_email ?? null, date: r.date, startMin: r.start_min, endMin: r.end_min, status: r.status, code: r.code, createdAt: String(r.created_at) });
const wRow = (r: any): WaitlistEntry => ({ id: r.id, businessId: r.business_id, serviceId: r.service_id, clientName: r.client_name, clientPhone: r.client_phone, clientEmail: r.client_email ?? null, preferredDate: r.preferred_date, status: r.status, createdAt: String(r.created_at) });
const oRow = (r: any): Offer => ({ id: r.id, businessId: r.business_id, waitlistId: r.waitlist_id, date: r.date, startMin: r.start_min, expiresAt: new Date(r.expires_at).toISOString(), status: r.status, createdAt: String(r.created_at) });

/* ---------------- Archivo JSON (dev) ---------------- */
type FileDb = { businesses: Business[]; services: Service[]; appointments: Appointment[]; waitlist: WaitlistEntry[]; offers: Offer[] };
const empty = (): FileDb => ({ businesses: [], services: [], appointments: [], waitlist: [], offers: [] });
function filePath() {
  const dir = process.env.DATA_DIR || path.join(process.cwd(), 'data');
  try { fs.mkdirSync(dir, { recursive: true }); return path.join(dir, 'db.json'); }
  catch { return path.join('/tmp', 'mavia-hair-db.json'); }
}
function readFile(): FileDb {
  try { return { ...empty(), ...JSON.parse(fs.readFileSync(filePath(), 'utf8')) }; } catch { return empty(); }
}
function writeFile(d: FileDb) { fs.writeFileSync(filePath(), JSON.stringify(d, null, 2)); }

/* ---------------- Vercel Blob privado (persistente) ----------------
   Documento JSON único en un store privado. Suficiente para piloto;
   con DATABASE_URL se usa Postgres (recomendado a escala). */
const BLOB_PATH = 'mavia-hair/db.json';
async function readDb(): Promise<FileDb> {
  if (storageMode() !== 'blob') return readFile();
  const { get } = await import('@vercel/blob');
  const r: any = await get(BLOB_PATH, { access: 'private', useCache: false }).catch(() => null);
  if (!r) return empty();
  const text = await new Response(r.stream).text();
  return { ...empty(), ...JSON.parse(text) };
}
async function writeDb(d: FileDb) {
  if (storageMode() !== 'blob') { writeFile(d); return; }
  const { put } = await import('@vercel/blob');
  await put(BLOB_PATH, JSON.stringify(d), { access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json', cacheControlMaxAge: 0 });
}

/* ---------------- API común ---------------- */
export const store = {
  async createBusiness(b: Business) {
    if (storageMode() === 'postgres') {
      const p = await db();
      await p.query('INSERT INTO businesses(id,name,slug,email,password_hash,open_hour,close_hour,open_days) VALUES($1,$2,$3,$4,$5,$6,$7,$8)',
        [b.id, b.name, b.slug, b.email, b.passwordHash, b.openHour, b.closeHour, JSON.stringify(b.openDays)]);
    } else { const d = await readDb(); d.businesses.push(b); await writeDb(d); }
    return b;
  },
  async businessByEmail(email: string): Promise<Business | null> {
    if (storageMode() === 'postgres') { const p = await db(); const r = await p.query('SELECT * FROM businesses WHERE email=$1', [email]); return r.rows[0] ? bRow(r.rows[0]) : null; }
    return (await readDb()).businesses.find((x) => x.email === email) || null;
  },
  async businessBySlug(slug: string): Promise<Business | null> {
    if (storageMode() === 'postgres') { const p = await db(); const r = await p.query('SELECT * FROM businesses WHERE slug=$1', [slug]); return r.rows[0] ? bRow(r.rows[0]) : null; }
    return (await readDb()).businesses.find((x) => x.slug === slug) || null;
  },
  async businessById(id: string): Promise<Business | null> {
    if (storageMode() === 'postgres') { const p = await db(); const r = await p.query('SELECT * FROM businesses WHERE id=$1', [id]); return r.rows[0] ? bRow(r.rows[0]) : null; }
    return (await readDb()).businesses.find((x) => x.id === id) || null;
  },
  async updateHours(id: string, openHour: number, closeHour: number, openDays: number[]) {
    if (storageMode() === 'postgres') { const p = await db(); await p.query('UPDATE businesses SET open_hour=$2,close_hour=$3,open_days=$4 WHERE id=$1', [id, openHour, closeHour, JSON.stringify(openDays)]); }
    else { const d = await readDb(); const b = d.businesses.find((x) => x.id === id); if (b) { b.openHour = openHour; b.closeHour = closeHour; b.openDays = openDays; } await writeDb(d); }
  },
  async updateNotifications(id: string, notifications: any, ownerPhone: string | null) {
    if (storageMode() === 'postgres') { const p = await db(); await p.query('UPDATE businesses SET notifications=$2,owner_phone=$3 WHERE id=$1', [id, JSON.stringify(notifications), ownerPhone]); }
    else { const d = await readDb(); const b = d.businesses.find((x) => x.id === id); if (b) { b.notifications = notifications; b.ownerPhone = ownerPhone; } await writeDb(d); }
  },
  async createService(s: Service) {
    if (storageMode() === 'postgres') { const p = await db(); await p.query('INSERT INTO services(id,business_id,name,price_cents,duration_min,featured,offer_price_cents,active) VALUES($1,$2,$3,$4,$5,$6,$7,$8)', [s.id, s.businessId, s.name, s.priceCents, s.durationMin, s.featured, s.offerPriceCents, s.active]); }
    else { const d = await readDb(); d.services.push(s); await writeDb(d); }
    return s;
  },
  async listServices(businessId: string, activeOnly = false): Promise<Service[]> {
    if (storageMode() === 'postgres') { const p = await db(); const r = await p.query(`SELECT * FROM services WHERE business_id=$1 ${activeOnly ? 'AND active=true' : ''} ORDER BY featured DESC, name`, [businessId]); return r.rows.map(sRow); }
    return (await readDb()).services.filter((s) => s.businessId === businessId && (!activeOnly || s.active));
  },
  async getService(businessId: string, id: string): Promise<Service | null> {
    const all = await this.listServices(businessId); return all.find((s) => s.id === id) || null;
  },
  async updateService(businessId: string, id: string, patch: Partial<Service>) {
    const cur = await this.getService(businessId, id); if (!cur) return null;
    const next = { ...cur, ...patch, id: cur.id, businessId };
    if (storageMode() === 'postgres') { const p = await db(); await p.query('UPDATE services SET name=$3,price_cents=$4,duration_min=$5,featured=$6,offer_price_cents=$7,active=$8 WHERE id=$1 AND business_id=$2', [id, businessId, next.name, next.priceCents, next.durationMin, next.featured, next.offerPriceCents, next.active]); }
    else { const d = await readDb(); const i = d.services.findIndex((s) => s.id === id && s.businessId === businessId); if (i >= 0) d.services[i] = next; await writeDb(d); }
    return next;
  },
  async listAppointments(businessId: string, date?: string): Promise<Appointment[]> {
    if (storageMode() === 'postgres') {
      const p = await db();
      const r = date ? await p.query('SELECT * FROM appointments WHERE business_id=$1 AND date=$2 ORDER BY start_min', [businessId, date])
                     : await p.query('SELECT * FROM appointments WHERE business_id=$1 ORDER BY date, start_min', [businessId]);
      return r.rows.map(aRow);
    }
    return (await readDb()).appointments.filter((a) => a.businessId === businessId && (!date || a.date === date)).sort((x, y) => x.date.localeCompare(y.date) || x.startMin - y.startMin);
  },
  async getAppointment(businessId: string, id: string): Promise<Appointment | null> {
    const all = await this.listAppointments(businessId); return all.find((a) => a.id === id) || null;
  },
  async hasOverlap(businessId: string, date: string, startMin: number, endMin: number): Promise<boolean> {
    const day = await this.listAppointments(businessId, date);
    return day.some((a) => a.status !== 'cancelled' && startMin < a.endMin && endMin > a.startMin);
  },
  async createAppointment(a: Appointment) {
    if (storageMode() === 'postgres') { const p = await db(); await p.query('INSERT INTO appointments(id,business_id,service_id,client_name,client_phone,client_email,date,start_min,end_min,status,code) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)', [a.id, a.businessId, a.serviceId, a.clientName, a.clientPhone, a.clientEmail ?? null, a.date, a.startMin, a.endMin, a.status, a.code]); }
    else { const d = await readDb(); d.appointments.push(a); await writeDb(d); }
    return a;
  },
  async setAppointmentStatus(businessId: string, id: string, status: string) {
    if (storageMode() === 'postgres') { const p = await db(); await p.query('UPDATE appointments SET status=$3 WHERE id=$1 AND business_id=$2', [id, businessId, status]); }
    else { const d = await readDb(); const a = d.appointments.find((x) => x.id === id && x.businessId === businessId); if (a) a.status = status; await writeDb(d); }
  },
  async addWaitlist(w: WaitlistEntry) {
    if (storageMode() === 'postgres') { const p = await db(); await p.query('INSERT INTO waitlist(id,business_id,service_id,client_name,client_phone,client_email,preferred_date,status) VALUES($1,$2,$3,$4,$5,$6,$7,$8)', [w.id, w.businessId, w.serviceId, w.clientName, w.clientPhone, w.clientEmail ?? null, w.preferredDate, w.status]); }
    else { const d = await readDb(); d.waitlist.push(w); await writeDb(d); }
    return w;
  },
  async listWaitlist(businessId: string): Promise<WaitlistEntry[]> {
    if (storageMode() === 'postgres') { const p = await db(); const r = await p.query('SELECT * FROM waitlist WHERE business_id=$1 ORDER BY created_at ASC', [businessId]); return r.rows.map(wRow); }
    return (await readDb()).waitlist.filter((w) => w.businessId === businessId).sort((x, y) => x.createdAt.localeCompare(y.createdAt));
  },
  async setWaitlistStatus(businessId: string, id: string, status: string) {
    if (storageMode() === 'postgres') { const p = await db(); await p.query('UPDATE waitlist SET status=$3 WHERE id=$1 AND business_id=$2', [id, businessId, status]); }
    else { const d = await readDb(); const w = d.waitlist.find((x) => x.id === id && x.businessId === businessId); if (w) w.status = status; await writeDb(d); }
  },
  async createOffer(o: Offer) {
    if (storageMode() === 'postgres') { const p = await db(); await p.query('INSERT INTO offers(id,business_id,waitlist_id,date,start_min,expires_at,status) VALUES($1,$2,$3,$4,$5,$6,$7)', [o.id, o.businessId, o.waitlistId, o.date, o.startMin, o.expiresAt, o.status]); }
    else { const d = await readDb(); d.offers.push(o); await writeDb(d); }
    return o;
  },
  async listOffers(businessId: string): Promise<Offer[]> {
    if (storageMode() === 'postgres') { const p = await db(); const r = await p.query('SELECT * FROM offers WHERE business_id=$1 ORDER BY created_at DESC', [businessId]); return r.rows.map(oRow); }
    return (await readDb()).offers.filter((o) => o.businessId === businessId).sort((x, y) => y.createdAt.localeCompare(x.createdAt));
  },
  async setOfferStatus(businessId: string, id: string, status: string) {
    if (storageMode() === 'postgres') { const p = await db(); await p.query('UPDATE offers SET status=$3 WHERE id=$1 AND business_id=$2', [id, businessId, status]); }
    else { const d = await readDb(); const o = d.offers.find((x) => x.id === id && x.businessId === businessId); if (o) o.status = status; await writeDb(d); }
  },
};
