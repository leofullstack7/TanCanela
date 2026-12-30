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

- [x] Servicio **Next.js** en Render (build: `npm install --include=dev && npm run build`, start: `npm run start:render`) + PostgreSQL `tancanela-db`. La base free de Render vence a los 30 días; para producción hay que pasarla a un plan de pago o a Neon.
- [x] Esquema Prisma (productos, variantes, CRM, pedidos, cupones, descuentos, settings, versiones).
- [x] Bootstrap API + sync admin (`/api/store/bootstrap`, `/api/admin/db-sync`); `store.js` en modo API.
- [x] Auth admin Auth.js + seed (`SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`).
- [x] Pedidos, CRM, visitas y stock de la tienda se guardan en PostgreSQL.
- [x] APIs granulares (`/api/admin/products`, pedidos, clientes, cupones, descuentos, stock, settings). El panel legacy sigue usando `db-sync` como puente.
- [ ] Reescritura progresiva del panel y tienda a componentes React (sin iframe).
- [x] Fotos: Bunny.net si hay `BUNNY_*`; si no, almacenamiento en PostgreSQL.
- [ ] **Bunny.net** (Storage + CDN) para fotos. Necesita: Storage Zone, API key, hostname del Pull Zone.
- [x] Script de migración: `npm run import:backup -- respaldo.json`.
- [ ] Copias de seguridad automáticas de la base de datos.

## 3. Pagos — pasarela en línea

- [ ] Elegir pasarela: **Wompi** (Bancolombia; tarjetas, PSE, Nequi, Bancolombia QR) o **Mercado Pago**.
- [ ] Credenciales: llave pública, llave privada, secreto de integridad y secreto de eventos (Wompi) o Access Token + Public Key (Mercado Pago). Cuenta a nombre de Tan Canela.
- [ ] Implementar: crear transacción desde el backend, redirección/widget en `checkout.js` (marcado `TODO(pasarela)`), webhook que pasa el pedido a “Pagado” y descuenta stock.
- [ ] Datos bancarios para la opción de transferencia.

## 4. Envío de correos (email marketing y transaccionales)

- [x] Proveedor: **Resend** (Brevo queda como alternativa si solo existe `BREVO_API_KEY`).
- [ ] Verificar **tancanela.com** en Resend (SPF, DKIM, DMARC). Al 30 dic 2026 no está verificado; el dominio aún apunta a una tienda de Shopify cerrada.
- [ ] En Render: `RESEND_API_KEY`, `EMAIL_FROM` (correo del dominio verificado) y `ORDER_NOTIFY_EMAIL`. Luego, probar desde Panel → Contenido → Ajustes.
- [x] Endpoint `/api/admin/email` recibe `{ campaign, recipients[] }`. Sin llave, la campaña queda en cola.
- [x] Correos transaccionales: confirmación de pedido y aviso a la tienda.
- [ ] Correos transaccionales: pago confirmado, pedido enviado, bienvenida con cupón.
- [ ] **Guardar en el panel borra pedidos recientes:** `db-sync` reemplaza todos los pedidos por los que el panel tenía al abrirse. Los que entran después se pierden al guardar cualquier cambio.
- [ ] Enlace real de “Cancelar suscripción”.

## 5. IA de Canela

- [ ] La propuesta incluye **US$20 de OpenAI por semestre**. Crear cuenta/API key del proyecto (en el backend).
- [x] Endpoint `/api/canela` recibe `{ message }` y devuelve `{ reply }`. Sin `OPENAI_API_KEY` responde con el motor local.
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

- [ ] Dominio (ej. tancanela.com) y DNS apuntando a Render.
- [ ] Borrar datos demo (Versiones → Respaldos y datos).
- [ ] Google Analytics / Meta Pixel (IDs del cliente).
- [x] Sitemap y robots.
- [ ] Search Console.
- [ ] Capacitación completa del panel (incluida en Premium).
