// Prueba end-to-end contra un servidor en marcha: BASE=http://localhost:3100 npm run test:smoke
const BASE = process.env.BASE || 'http://localhost:3100';
let pass = 0, fail = 0;
function check(name, cond, extra = '') { if (cond) { pass++; console.log(`  OK  ${name}`); } else { fail++; console.log(`FALLO ${name} ${extra}`); } }
function jar() {
  let cookie = '';
  return async (path, opts = {}) => {
    const r = await fetch(BASE + path, { ...opts, headers: { 'Content-Type': 'application/json', 'x-mavia-smoke': '1', ...(cookie ? { Cookie: cookie } : {}), ...(opts.headers || {}) } });
    const set = r.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    let body = {}; try { body = await r.json(); } catch {}
    return { status: r.status, body };
  };
}
const stamp = Date.now().toString(36);
// Próximo lunes (día abierto por defecto) dentro de 7-13 días
const d = new Date(); d.setDate(d.getDate() + 7); while (d.getDay() !== 1) d.setDate(d.getDate() + 1);
const date = d.toISOString().slice(0, 10);

const A = jar(), B = jar(), pub = jar();
console.log(`BASE=${BASE} fecha=${date} sufijo=${stamp}`);

let r = await pub('/api/health');
check('health ok + storage declarado', r.status === 200 && ['postgres', 'blob', 'file'].includes(r.body.storage) && typeof r.body.emailConfigured === 'boolean', JSON.stringify(r.body));
console.log(`  storage=${r.body.storage} persistent=${r.body.persistent}`);

r = await A('/api/auth/register', { method: 'POST', body: JSON.stringify({ name: `Barbería A ${stamp}`, slug: `a-${stamp}`, email: `a-${stamp}@test.es`, password: 'password123' }) });
check('registro negocio A (201 + slug)', r.status === 201 && r.body.business.slug === `a-${stamp}`, JSON.stringify(r.body));
r = await B('/api/auth/register', { method: 'POST', body: JSON.stringify({ name: `Barbería B ${stamp}`, slug: `b-${stamp}`, email: `b-${stamp}@test.es`, password: 'password123' }) });
check('registro negocio B (201)', r.status === 201, JSON.stringify(r.body));
r = await pub('/api/auth/register', { method: 'POST', body: JSON.stringify({ name: 'Dup', slug: `a-${stamp}`, email: `x-${stamp}@test.es`, password: 'password123' }) });
check('slug duplicado rechazado (409)', r.status === 409);
r = await pub('/api/auth/login', { method: 'POST', body: JSON.stringify({ email: `a-${stamp}@test.es`, password: 'mala-clave' }) });
check('login con clave mala rechazado (401)', r.status === 401);
const A2 = jar();
r = await A2('/api/auth/login', { method: 'POST', body: JSON.stringify({ email: `a-${stamp}@test.es`, password: 'password123' }) });
check('login A correcto', r.status === 200 && r.body.business.slug === `a-${stamp}`);

r = await A('/api/services', { method: 'POST', body: JSON.stringify({ name: 'Corte + barba', price: 22, durationMin: 45, featured: true, offerPrice: 18 }) });
check('A crea servicio con oferta', r.status === 201 && r.body.service.offerPriceCents === 1800, JSON.stringify(r.body));
const svcId = r.body.service.id;

r = await pub(`/api/public/a-${stamp}`);
check('página pública A lista servicios', r.status === 200 && r.body.services.some((s) => s.id === svcId));
r = await pub(`/api/public/a-${stamp}/slots?date=${date}&serviceId=${svcId}`);
check('huecos reales L 10-20 (primer hueco 10:00)', r.status === 200 && r.body.slots[0]?.time === '10:00' && r.body.slots.length > 10, JSON.stringify(r.body.slots?.slice(0, 3)));

r = await pub(`/api/public/a-${stamp}/book`, { method: 'POST', body: JSON.stringify({ clientName: 'Cliente Uno', clientPhone: '600111222', clientEmail: 'cliente-uno@example.com', serviceId: svcId, date, startMin: 600 }) });
check('reserva pública sin cuenta + código privado', r.status === 201 && !!r.body.code, JSON.stringify(r.body));
check('confirmación correo con estado real (sin clave: skipped_no_key)', ['sent','skipped_no_key','skipped_no_from','error'].includes(r.body.emailStatus), JSON.stringify(r.body));
r = await pub(`/api/public/a-${stamp}/book`, { method: 'POST', body: JSON.stringify({ clientName: 'Cliente Dos', clientPhone: '600333444', serviceId: svcId, date, startMin: 600 }) });
check('hueco ocupado rechazado (409)', r.status === 409, JSON.stringify(r.body));
r = await pub(`/api/public/a-${stamp}/slots?date=${date}&serviceId=${svcId}`);
check('hueco ocupado ya no aparece en slots', !r.body.slots.some((s) => s.startMin === 600));

r = await pub(`/api/public/a-${stamp}/waitlist`, { method: 'POST', body: JSON.stringify({ clientName: 'Espera Uno', clientPhone: '600555666', clientEmail: 'espera-uno@example.com', serviceId: svcId, preferredDate: date }) });
check('alta en lista de espera (posición 1)', r.status === 201 && r.body.position === 1, JSON.stringify(r.body));

// Aislamiento
r = await B('/api/appointments');
check('aislamiento: B no ve citas de A', r.status === 200 && r.body.appointments.length === 0, JSON.stringify(r.body.appointments));
r = await B('/api/services');
check('aislamiento: B no ve servicio de A', !r.body.services.some((s) => s.id === svcId));
r = await B('/api/waitlist');
check('aislamiento: B no ve lista de espera de A', r.body.waitlist.length === 0);
r = await pub('/api/appointments');
check('sin sesión no hay panel (401)', r.status === 401);

r = await A('/api/appointments');
const appt = r.body.appointments.find((a) => a.clientName === 'Cliente Uno');
check('A ve su cita en agenda', !!appt);
r = await B(`/api/appointments/${appt.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'cancelled' }) });
check('aislamiento: B no puede cancelar cita de A (404)', r.status === 404);

// Cancelar -> oferta al primero de la espera
r = await A(`/api/appointments/${appt.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'cancelled' }) });
check('cancelar genera oferta al primero de la espera', r.status === 200 && r.body.offer?.clientName === 'Espera Uno' && !!r.body.offer.expiresAt, JSON.stringify(r.body));
check('aviso hueco por correo con estado real', ['sent','skipped_no_key','skipped_no_from','error'].includes(r.body.offer?.emailStatus), JSON.stringify(r.body.offer));
const offerId = r.body.offer.id;
r = await A('/api/waitlist');
check('oferta registrada y cliente en estado offered', r.body.offers.some((o) => o.id === offerId && o.status === 'pending') && r.body.waitlist[0].status === 'offered');

r = await A(`/api/offers/${offerId}`, { method: 'PATCH', body: JSON.stringify({ action: 'accept' }) });
check('aceptar oferta crea la cita', r.status === 200 && r.body.appointment.clientName === 'Espera Uno' && r.body.appointment.startMin === 600 && r.body.appointment.clientEmail === 'espera-uno@example.com', JSON.stringify(r.body));


// PWA + Web Push + reseñas
{
  const man = await fetch(BASE + '/manifest.webmanifest');
  const manBody = await man.json().catch(() => ({}));
  check('manifest PWA instalable', man.status === 200 && manBody.display === 'standalone' && manBody.icons?.length >= 2, JSON.stringify(manBody));
  const sw = await fetch(BASE + '/sw.js');
  check('service worker con push', sw.status === 200 && (await sw.text()).includes("addEventListener('push'"));
  r = await pub('/api/push/config');
  check('push config con estado honesto', r.status === 200 && typeof r.body.configured === 'boolean' && (r.body.configured ? !!r.body.publicKey : r.body.publicKey === null), JSON.stringify(r.body));
  r = await pub('/api/push/subscribe', { method: 'POST', body: JSON.stringify({ audience: 'panel', subscription: { endpoint: 'https://push.example/x', keys: { p256dh: 'AA', auth: 'AA' } } }) });
  check('suscripción push inválida rechazada', r.status === 400 || r.status === 401, String(r.status));
  const fakeSub = { endpoint: `https://push.example/${stamp}`, keys: { p256dh: Buffer.concat([Buffer.from([4]), Buffer.alloc(64, 7)]).toString('base64url'), auth: Buffer.alloc(16, 9).toString('base64url') } };
  r = await A('/api/push/subscribe', { method: 'POST', body: JSON.stringify({ audience: 'panel', subscription: fakeSub }) });
  check('suscripción panel guardada por salón', r.status === 201 && r.body.audience === 'panel', JSON.stringify(r.body));
  r = await A('/api/push/test', { method: 'POST', body: '{}' });
  check('prueba push solo a dispositivos propios con estado real', r.status === 200 && typeof r.body.configured === 'boolean' && r.body.queued >= 1, JSON.stringify(r.body));
  r = await pub('/api/push/test', { method: 'POST', body: '{}' });
  check('prueba push sin sesión rechazada (401)', r.status === 401);
  r = await A('/api/notifications', { method: 'PATCH', body: JSON.stringify({ reviewUrl: 'no-es-url' }) });
  check('enlace de reseñas inválido rechazado', r.status === 400, JSON.stringify(r.body));
  r = await A('/api/notifications', { method: 'PATCH', body: JSON.stringify({ reviewUrl: 'https://g.page/r/mavia-test/review' }) });
  check('enlace de reseñas guardado', r.status === 200 && r.body.reviewUrl.includes('g.page'), JSON.stringify(r.body));
  r = await A('/api/notifications');
  const gracias = r.body.templates.find((t) => t.key === 'gracias_resena');
  check('plantilla gracias usa {resenas} y persiste enlace', !!gracias && gracias.text.includes('{resenas}') && r.body.reviewUrl.includes('g.page') && typeof r.body.push?.configured === 'boolean', JSON.stringify({ gracias, reviewUrl: r.body.reviewUrl }));
  r = await B('/api/notifications');
  check('aislamiento: B no hereda reseñas de A', r.body.reviewUrl === '', JSON.stringify(r.body.reviewUrl));
}

// Calendario nativo + marca + cron
{
  r = await pub(`/api/public/a-${stamp}/book`, { method: 'POST', body: JSON.stringify({ clientName: 'Cliente Cal', clientPhone: '600777888', clientEmail: 'cal@example.com', serviceId: svcId, date, startMin: 720 }) });
  check('reserva devuelve enlaces de calendario', r.status === 201 && r.body.calendar?.google?.includes('calendar.google.com') && r.body.calendar?.outlook?.includes('outlook') && r.body.calendar?.ics?.includes('/calendar?code='), JSON.stringify(r.body.calendar));
  const icsRes = await fetch(BASE + `/api/public/a-${stamp}/calendar?code=${r.body.code}`);
  const ics = await icsRes.text();
  check('.ics Apple/Android: VTIMEZONE Madrid + VALARM 24h/2h + UID estable',
    icsRes.status === 200 && (icsRes.headers.get('content-type')||'').includes('text/calendar') &&
    ics.includes('TZID:Europe/Madrid') && ics.includes('TRIGGER:-P1D') && ics.includes('TRIGGER:-PT2H') &&
    ics.includes('METHOD:REQUEST') && ics.includes('@mavia-hair') && ics.includes('DTSTART;TZID=Europe/Madrid:'), ics.slice(0,300));
  const bad = await fetch(BASE + `/api/public/a-${stamp}/calendar?code=NOPE99`);
  check('.ics con código falso rechazado (404)', bad.status === 404);
  const codeCal = r.body.code;
  r = await pub(`/api/public/a-${stamp}/manage`, { method: 'POST', body: JSON.stringify({ code: codeCal, action: 'cancel' }) });
  check('cancelar desde gestionar devuelve estado cancelado', r.status === 200 && r.body.status === 'cancelled', JSON.stringify(r.body));
  const ics2 = await (await fetch(BASE + `/api/public/a-${stamp}/calendar?code=${codeCal}`)).text();
  check('.ics tras cancelar: METHOD:CANCEL mismo UID', ics2.includes('METHOD:CANCEL') && ics2.includes('STATUS:CANCELLED'));
  r = await A('/api/settings', { method: 'PATCH', body: JSON.stringify({ themeColor: '#245445', address: 'Calle Mayor 1, Cuenca', coverUrl: 'https://example.com/foto.jpg' }) });
  check('marca del salón guardada (color/dirección/foto)', r.status === 200 && r.body.business.themeColor === '#245445' && r.body.business.address.includes('Cuenca'), JSON.stringify(r.body.business));
  r = await pub(`/api/public/a-${stamp}`);
  check('página pública expone marca sin datos privados', r.status === 200 && !JSON.stringify(r.body).includes('password'));
  const cron = await fetch(BASE + '/api/cron/notifications');
  check('cron avisos responde (401 si hay secreto, 200 si no)', [200,401].includes(cron.status), String(cron.status));
  const man = await (await fetch(BASE + '/manifest.webmanifest')).json();
  check('manifest con id + standalone (iOS pantalla inicio)', man.id === '/' && man.display === 'standalone' && man.start_url === '/panel');
  const sw = await (await fetch(BASE + '/sw.js')).text();
  check('SW: push visible + pushsubscriptionchange + badge', sw.includes('showNotification') && sw.includes('pushsubscriptionchange') && sw.includes('setAppBadge'));
}

// 2FA por email (fallback honesto sin correo activo)
{
  const fresh = jar();
  r = await fresh('/api/auth/login', { method: 'POST', body: JSON.stringify({ email: `a-${stamp}@test.es`, password: 'password123' }) });
  check('login dispositivo nuevo sin correo activo: entra con aviso 2FA pendiente (no bloquea piloto)',
    r.status === 200 && ['unavailable_email_not_configured','device_recognized','disabled'].includes(r.body.twoFactor), JSON.stringify(r.body));
  r = await A('/api/auth/2fa');
  check('estado 2FA + auditoría visible', r.status === 200 && typeof r.body.enabled === 'boolean' && typeof r.body.emailConfigured === 'boolean' && Array.isArray(r.body.audit) && r.body.audit.length > 0, JSON.stringify(r.body).slice(0,300));
  r = await pub('/api/auth/2fa/verify', { method: 'POST', body: JSON.stringify({ challengeId: 'no-existe', code: '123456' }) });
  check('OTP con challenge falso rechazado', r.status === 400, String(r.status));
  r = await pub('/api/auth/recover', { method: 'POST', body: JSON.stringify({ email: `a-${stamp}@test.es` }) });
  check('recuperación respuesta genérica sin revelar cuenta', r.status === 202 && !!r.body.note, JSON.stringify(r.body));
  r = await A('/api/auth/password', { method: 'POST', body: JSON.stringify({ currentPassword: 'mala', newPassword: 'nueva-clave-123' }) });
  check('cambio contraseña exige actual correcta', r.status === 401, String(r.status));
  r = await A('/api/auth/password', { method: 'POST', body: JSON.stringify({ currentPassword: 'password123', newPassword: 'password123' }) });
  check('cambio contraseña (step-up o fallback declarado)', r.status === 200 && ['verified','unavailable_email_not_configured'].includes(r.body.stepUp), JSON.stringify(r.body));
}

// Buscador cliente sin registro + manifest PWA por salón + push sin cuenta
{
  r = await pub(`/api/public/search?q=${encodeURIComponent('Barbería A ' + stamp)}`);
  check('buscador encuentra salón por nombre sin registro', r.status === 200 && r.body.results?.some((x) => x.slug === `a-${stamp}` && x.fromPriceCents <= 1800), JSON.stringify(r.body).slice(0,300));
  r = await pub(`/api/public/search?q=${encodeURIComponent('corte barba')}`);
  check('buscador encuentra por servicio', r.status === 200 && r.body.results?.some((x) => x.slug === `a-${stamp}`), JSON.stringify(r.body).slice(0,200));
  r = await pub('/api/public/search?q=x');
  check('buscador exige 2+ letras', r.status === 200 && r.body.results.length === 0);
  const man = await (await fetch(`${BASE}/api/manifest/a-${stamp}`)).json();
  check('manifest por salón: nombre/start_url/scope propios', man.name === `Barbería A ${stamp}` && man.start_url.startsWith(`/a-${stamp}`) && man.scope === `/a-${stamp}` && man.id === `/a-${stamp}`, JSON.stringify(man).slice(0,300));
  const man404 = await fetch(`${BASE}/api/manifest/no-existe-${stamp}`);
  check('manifest salón inexistente 404', man404.status === 404);
  const slugHtml = await (await fetch(`${BASE}/a-${stamp}`)).text();
  check('perfil salón enlaza su manifest', slugHtml.includes(`/api/manifest/a-${stamp}`));
  const homeHtml = await (await fetch(BASE + '/')).text();
  check('home: Busco barbería protagonista + acceso salón discreto', homeHtml.includes('Busco barbería') && homeHtml.includes('Acceso salón'));
  // Suscripción push cliente sin cuenta ni código (claves de prueba válidas en formato)
  const crypto = await import('node:crypto');
  const ecdh = crypto.createECDH('prime256v1'); ecdh.generateKeys();
  const p256dh = ecdh.getPublicKey().toString('base64url');
  const auth = crypto.randomBytes(16).toString('base64url');
  r = await pub('/api/push/subscribe', { method: 'POST', body: JSON.stringify({ audience: 'client', slug: `a-${stamp}`,
    subscription: { endpoint: `https://push.example.com/${stamp}`, keys: { p256dh, auth } } }) });
  check('push cliente sin cuenta ni código: suscripción al salón', r.status === 201 && r.body.audience === 'client', JSON.stringify(r.body).slice(0,300));
}

// Páginas HTML
for (const path of ['/', '/login', '/register', `/a-${stamp}`]) {
  const res = await fetch(BASE + path);
  check(`GET ${path} -> 200`, res.status === 200, String(res.status));
}

{ const sr=await pub('/api/public/search?q=corte'); check('buscador sin salones de prueba/smoke', sr.status===200 && !sr.body.results.some(x=>x.slug===`a-${stamp}`||x.slug===`b-${stamp}`), JSON.stringify(sr.body.results?.map(x=>x.slug))); }
console.log(`\nRESULTADO: ${pass} OK, ${fail} fallos`);
process.exit(fail ? 1 : 0);
