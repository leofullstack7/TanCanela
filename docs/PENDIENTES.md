# Pendientes · integraciones y datos del cliente

Todo lo que necesita credenciales, cuentas o información de Tan Canela. Mientras tanto, el sitio funciona en modo demostración o con carga manual desde el panel.

## 1. Datos que debe entregar Tan Canela

- [ ] **Precios reales** de los 9 productos y sus presentaciones (hoy son de referencia).
- [ ] **Fórmulas / ingredientes y textos** de cada producto (las descripciones actuales son propuestas a validar; evitar promesas médicas).
- [ ] **Fotos de producto** en PNG sin fondo o fondo neutro (ideal 1200 px). Se suben en Productos → Fotos.
- [ ] Número de **WhatsApp** del negocio, correo, horario y dirección exacta (Edificio Arcobaleno, local/piso).
- [ ] Logo en SVG (hoy se usa una recreación tipográfica + sol en SVG).
- [ ] Tarifas de envío por ciudad si no es tarifa plana (hoy: $12.000, gratis desde $200.000).
- [ ] Política de privacidad, términos, cambios y devoluciones (textos legales).
- [ ] Respuestas oficiales para Canela (envíos, pagos, cuidados, contraindicaciones) y aprobación de las rutinas sugeridas.

## 2. Backend (fase 2) — Render + PostgreSQL + Bunny.net

- [x] Servicio **Next.js** en Render (build: `prisma generate && next build`, start: `next start`) + PostgreSQL (Neon recomendado).
- [x] Esquema Prisma (productos, variantes, CRM, pedidos, cupones, descuentos, settings, versiones).
- [x] Bootstrap API + sync admin (`/api/store/bootstrap`, `/api/admin/db-sync`); `store.js` en modo API.
- [x] Auth admin Auth.js + seed (`SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`).
- [ ] Sustituir `db-sync` monolítico por **APIs granulares** (`/api/admin/products`, …) como en Four Sensations.
- [ ] Reescritura progresiva del panel y tienda a componentes React (sin iframe).
- [ ] **Bunny.net** (Storage + CDN) para fotos. Necesita: Storage Zone, API key, hostname del Pull Zone.
- [ ] Script de migración: importar el respaldo JSON del panel (Versiones → Descargar respaldo) a PostgreSQL.
- [ ] Copias de seguridad automáticas de la base de datos.

## 3. Pagos — pasarela en línea

- [ ] Elegir pasarela: **Wompi** (Bancolombia; tarjetas, PSE, Nequi, Bancolombia QR) o **Mercado Pago**.
- [ ] Credenciales: llave pública, llave privada, secreto de integridad y secreto de eventos (Wompi) o Access Token + Public Key (Mercado Pago). Cuenta a nombre de Tan Canela.
- [ ] Implementar: crear transacción desde el backend, redirección/widget en `checkout.js` (marcado `TODO(pasarela)`), webhook que pasa el pedido a “Pagado” y descuenta stock.
- [ ] Datos bancarios para la opción de transferencia.

## 4. Envío de correos (email marketing y transaccionales)

- [ ] Elegir proveedor: **Brevo** (plan gratis 300/día), **Resend** o **Amazon SES**.
- [ ] Dominio verificado (SPF, DKIM, DMARC) — requiere el **dominio** del cliente.
- [ ] API key del proveedor (solo en el backend, nunca en el navegador).
- [ ] Endpoint del backend que reciba la campaña y la envíe; luego configurarlo en Panel → Contenido → Ajustes → “Endpoint de envío de correos”. El panel ya envía `{ campaign, recipients[] }` con asunto y cuerpo personalizados.
- [ ] Correos transaccionales: confirmación de pedido, pedido enviado, bienvenida con cupón.
- [ ] Enlace real de “Cancelar suscripción”.

## 5. IA de Canela

- [ ] La propuesta incluye **US$20 de OpenAI por semestre**. Crear cuenta/API key del proyecto (en el backend).
- [ ] Endpoint `/api/canela` que reciba `{ message }`, use el catálogo y las respuestas oficiales como contexto y devuelva `{ reply }`. Configurarlo en Ajustes → “Endpoint de IA”. El motor local seguirá respondiendo lo frecuente (rutinas, envíos, pagos) sin gastar saldo.
- [ ] Límite de uso y aviso de “orientación cosmética, no reemplaza valoración dermatológica” (ya visible).

## 6. Instagram (@tan_canela)

- [ ] Cuenta de Instagram **profesional** vinculada a una página de Facebook.
- [ ] App en Meta for Developers con **Instagram Graph API** y token de larga duración (se renueva cada 60 días; automatizar en el backend).
- [ ] Endpoint que traiga las últimas publicaciones y las guarde en caché. Mientras tanto: Panel → Contenido → Instagram (carga manual).

## 7. Google Reviews

- [ ] **Google Cloud** con Places API (New) habilitada + API key restringida.
- [ ] **Place ID** del negocio en Google Maps.
- [ ] Nota: la API solo devuelve hasta 5 reseñas por consulta; se combinan con las cargadas a mano. Alternativa: Google Business Profile API (requiere verificación del perfil).
- [ ] Mientras tanto: Panel → Contenido → Reseñas Google (carga manual de calificación, total y reseñas).

## 8. Lanzamiento

- [ ] Dominio (ej. tancanela.co) y DNS apuntando a Render.
- [ ] Borrar datos demo (Versiones → Respaldos y datos).
- [ ] Google Analytics / Meta Pixel (IDs del cliente).
- [ ] Sitemap, robots, Search Console.
- [ ] Capacitación completa del panel (incluida en Premium).
