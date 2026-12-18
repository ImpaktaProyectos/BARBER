# MAVIA HAIR (desplegable)

Plataforma multi-peluquería: registro real por negocio, panel del barbero,
página pública de reservas sin cuenta (`/[slug]`) y lista de espera que
ofrece el hueco al primero de la cola cuando se cancela una cita.

Stack: Next.js 14 (App Router) + TypeScript. Sin dependencias de UI.

## Qué funciona ya (sin simular)

- Registro (nombre, slug único, email, contraseña con hash scrypt) y
  login/logout con cookie httpOnly firmada con `AUTH_SECRET`.
- Aislamiento por negocio: el servidor filtra siempre por el `business_id`
  de la sesión; un negocio no ve ni toca datos de otro.
- Panel: Hoy con tarjeta plegable de siguiente cliente según la hora (resumen compacto, detalle al desplegar) (nombre, hora y
  cuánto falta, servicio/precio, teléfono `tel:`, WhatsApp `wa.me`, sin aviso
  de retraso ni «ha llegado») + contadores hoy/semana/mes, Agenda por día
  (estados terminó / cancelar), Servicios (crear/editar, precio,
  duración, destacar, precio de oferta, ocultar), Lista de espera (cola por
  orden de llegada + ofertas), Horario editable (apertura/cierre/días) y
  enlace público con botón de copiar.
- Página pública `/[slug]`: servicios, huecos reales según horario y citas
  existentes (paso 30 min), reserva sin cuenta (nombre + teléfono) con
  código privado, rechazo de hueco ocupado (409) y alta en lista de espera.
- Al cancelar una cita se crea una oferta con caducidad de 2 h para el
  primero compatible de la lista de espera. Desde el panel se puede avisar
  por WhatsApp (enlace `wa.me` con mensaje listo), confirmar la cita
  (crea la reserva) o rechazar (vuelve a la cola).

## Datos: Postgres, Blob privado o archivo (importante)

- **Con `DATABASE_URL`** usa Postgres (`pg`), crea las tablas si no existen.
  Es el modo persistente y el único válido en producción.
- **Sin `DATABASE_URL` pero con `BLOB_READ_WRITE_TOKEN`** (store Blob privado
  `mavia-hair-data`, fra1, creado 17 dic 2026 vía conector Vercel) guarda el
  documento JSON en Vercel Blob privado con lecturas sin caché: persistente
  y verificado en producción (26/26 smoke). Documento único: con muchos
  negocios simultáneos conviene pasar a Postgres.
- **Sin ninguno** usa un archivo JSON local (`data/db.json`). Sirve
  para desarrollo y pruebas. **En Vercel el filesystem es efímero: sin
  Postgres los datos se pierden** entre despliegues/reinicios. No vender
  ese modo como persistente.
- `GET /api/health` declara el modo real: `{ storage: "postgres"|"file", persistent: bool }`.

## Despliegue en Vercel (GitHub + Vercel)

1. Subir esta carpeta a un repo de GitHub.
2. En Vercel: **Add New → Project** → importar el repo. Framework: Next.js
   (detectado solo). Sin build command especial.
3. Crear Postgres gratis: en el proyecto de Vercel, pestaña **Storage →
   Create Database → Neon (Postgres)** vía Vercel Marketplace. Al conectarla,
   Vercel inyecta `DATABASE_URL` automáticamente. (Alternativa: crear la BD
   en neon.tech y pegar la connection string a mano.)
4. En **Settings → Environment Variables** añadir:
   - `AUTH_SECRET`: cadena larga y aleatoria (p. ej. `openssl rand -hex 32`).
   - `DATABASE_URL`: si no la inyectó Neon.
5. Deploy. Verificar `https://tu-dominio/api/health` →
   `storage: "postgres"`, `persistent: true`, `authSecretSet: true`.
6. Dominio propio (pendiente): Settings → Domains y apuntar el DNS.

## Desarrollo local

```bash
npm install
cp .env.example .env.local   # pon un AUTH_SECRET; DATABASE_URL opcional
npm run dev                  # http://localhost:3000
```

Sin `DATABASE_URL` los datos van a `data/db.json` (ignorado por git).

## Prueba end-to-end

Con el servidor en marcha (`npm run build && npm run start -- -p 3100`):

```bash
BASE=http://localhost:3100 npm run test:smoke
```

Cubre: health/storage, registro de dos negocios, slug duplicado, login
bueno/malo, crear servicio con oferta, slots reales, reserva pública sin
cuenta con código, hueco ocupado rechazado, lista de espera, aislamiento
entre negocios, oferta automática al cancelar y aceptación de la oferta.

## Pendientes (honesto, no simulado)

- **WhatsApp automático / GoHighLevel**: aún sin conectar. Hoy el aviso es
  asistido (botón `wa.me` con mensaje prellenado desde el panel). Al
  conectar GHL, la oferta puede enviarse sola y el cliente aceptaría por
  WhatsApp; la oferta y su caducidad ya quedan registradas en BD.
- **Correos con Resend** (`lib/email.ts`): confirmación de reserva y aviso de
  hueco a la lista de espera si el cliente deja su correo (campo opcional en
  reserva y lista de espera). Requiere `RESEND_API_KEY` y `EMAIL_FROM`
  (remitente verificado) en el entorno; sin clave no se envía nada y la API
  devuelve el estado real (`skipped_no_key`), nunca un envío simulado.
  `GET /api/health` expone `emailConfigured`. Pendiente: recordatorios.
- **Dominio propio** y, si se vende, cobro online / planes.
- Varios barberos por negocio (hoy: una agenda por negocio).
- Zona horaria: los huecos usan la hora del servidor; fijar Europe/Madrid
  al desplegar si el servidor no está en esa zona.

## Estructura

```
app/            páginas (landing, login, register, panel, [slug] público)
app/api/        auth, services, appointments, waitlist, offers, settings,
                public/[slug] (info, slots, book, waitlist), health
lib/store.ts    adaptadores Postgres / archivo JSON (misma API)
lib/auth.ts     scrypt + cookie firmada httpOnly
lib/slots.ts    cálculo de huecos reales
scripts/smoke.mjs  prueba end-to-end
```
