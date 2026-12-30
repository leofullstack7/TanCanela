# Changelog · Tan Canela Web

Formato: [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) · Versionado semántico del **código**.
(El panel lleva además su propia versión de **contenido** —v1.0.x— que sube con cada cambio hecho desde Versiones.)

## [0.6.0] · 2026-12-30 · Correos de pedido

### Agregado
- Cada compra envía dos correos: confirmación para quien compra y aviso para la tienda, con la identidad de Tan Canela (`lib/email/`).
- Panel → Contenido → Ajustes → Correos de pedido: correo que recibe los pedidos, datos para transferencia y botón para enviarse una prueba.
- Variable `ORDER_NOTIFY_EMAIL`, usada si el correo no se define en el panel.

### Notas
- Sin `RESEND_API_KEY` el pedido se guarda igual y el correo no sale. Un fallo del proveedor queda en los registros del servidor.

## [0.5.1] · 2026-12-30 · Tienda más arriba y resto del brochure

### Cambiado
- En la portada la tienda queda justo después del banner principal.
- Hebe, Fotoprotector mineral y Crema bronceadora usan precio, presentación e ingredientes del brochure (una sola presentación cada uno; desaparece «Con color»).
- WhatsApp: +57 323 415 4472 en lugar del número de relleno.
- «Tienda», en las páginas de producto, lleva a la tienda de la portada.
- `package.json` es 0.5.1.

## [0.5.0] · 2026-12-29 · Brochure 2026 y página por producto

### Agregado
- Página propia en `/producto/[slug]` para cada producto, incluidos los que se creen en el panel, con tres estilos (arco, editorial, sereno), galería, compra y carrito.
- Banner por producto para computador (1920 × 640) y celular (1080 × 900), editable en Productos → Página. Sin imagen se dibuja uno automático.
- Campos de la ficha: descripción corta, beneficios, contenido neto, frecuencia, tipo de piel y precauciones.
- Fotografías de Bruma Rosas, Ácido Hialurónico, Niacinamida, Aurora Boreal y Pomelo (originales en `assets-originales/`).

### Cambiado
- Precios, presentaciones, descripciones e ingredientes de esos cinco productos según Brochure2026.pdf (`prisma/apply-brochure-2026.ts`, se aplica una sola vez).
- Las fotos de tienda, vista rápida, carrito y panel se muestran en 3:4 sin recortes.
- `package.json` es 0.5.0.

## [0.4.2] · 2026-12-26 · Conexión a Render

### Agregado
- Blueprint `render.yaml`: servicio web Next.js y PostgreSQL en Virginia.
- Arranque de producción `npm run start:render` (`prisma db push`, seed y `next start`).
- Sitemap y robots usan `RENDER_EXTERNAL_URL` cuando no hay `NEXT_PUBLIC_SITE_URL`.

## [0.4.1] · 2026-12-26 · Secciones modernas bajo el hero de la terraza

### Cambiado
- Las secciones debajo del banner usan la tipografía de la terraza: Georgia en titulares y system-ui en texto.
- Marquesina doble, tarjetas de necesidad con inclinación y ficha al hover, kit con relato sticky y apertura al mantener pulsado, estantería arrastrable y promos con paneles vivos.

### Notas
- El hero de video de la terraza no se modificó.

## [0.4.0] · 2026-12-26 · Home principal con hero de video

### Agregado
- `/` muestra la terraza (`public/index2.html`): hero de video intacto y, debajo, composición de tienda inspirada en Four Sensations (marquesina, necesidades, Canela, kit Glow & Coffee, promos, catálogo, Sensorial Bar, reseñas, Instagram, newsletter).
- `/pared` conserva la home de la pared de productos como segunda opción.
- Estilos y lógica de las secciones nuevas en `home-terrace.css` y `home-terrace.js`.

### Notas
- El banner de la terraza (día/noche, hotspots y recorridos en video) no se modificó.
- La home de la pared sigue disponible en `/pared` y `legacy-home.html`.

## [0.3.0] · 2026-12-23 · Backend operativo de tienda y panel

### Agregado
- Persistencia real de la tienda: pedidos, CRM, visitas y eventos se escriben en PostgreSQL (`/api/store/orders`, `/api/store/customers`, `/api/store/visits`, `/api/store/events`).
- El checkout recalcula precios, cupones, envío y stock en el servidor.
- Bootstrap público sin datos de clientes ni pedidos; el panel carga `/api/admin/bootstrap`.
- APIs admin granulares: productos, pedidos, clientes, cupones, descuentos, stock, ajustes, importación y reset.
- Subida de fotos a Bunny.net si hay credenciales; si no, se guardan en PostgreSQL (`/api/media/[id]`).
- `/api/canela` (motor local; OpenAI si existe `OPENAI_API_KEY`) y `/api/admin/email` (Resend o Brevo si hay llave).
- Script `npm run import:backup` para migrar el JSON del panel.
- `sitemap.xml` y `robots.txt`.

### Notas
- El pago en línea sigue en modo demostración hasta conectar Wompi o Mercado Pago.
- Instagram y Google Reviews siguen con carga manual hasta tener tokens.
- La UI pública y el panel siguen en iframe; la reescritura React queda para la siguiente fase.

## [0.2.0] · 2026-12-07 · Migración a stack Four Sensations

### Agregado
- Proyecto **Next.js 14** (`app/`, Route Handlers) + **Prisma 6** + PostgreSQL (`prisma/schema.prisma`, `prisma/seed.ts`).
- **Auth.js** para admin: `/admin/login`, middleware, JWT en cookie.
- APIs: `/api/health`, `/api/store/bootstrap`, `/api/store/catalog`, `/api/admin/db-sync` (puente con panel legacy).
- Script `npm run purge:demo` (`scripts/purge-demo-data.ts`).
- Estáticos en `public/assets/`; tienda/checkout en iframe (`legacy-home.html`, `legacy-checkout.html`).
- Adaptador en `store.js`: `TC.dbReady`, bootstrap API, persistencia admin hacia Postgres.

### Notas
- El HTML/CSS/JS visual se conserva; la reescritura React del storefront/admin queda para fases siguientes (como en FS).
- Configura `DATABASE_URL`, `DIRECT_URL` y `AUTH_SECRET` (ver `.env.example`).

## [0.1.0] · 2026-12-07 · Prototipo funcional completo

### Agregado
- Sitio público `index.html` con: preloader, menú sticky, barra de progreso, cursor personalizado, botones magnéticos.
- Hero “pared de la tienda”: nicho en arco con estuco, luces de techo con haces, LED, dos repisas con los 9 productos ilustrados en SVG, granos de café, letrero dorado “tancanela · Sensorial Bar”, polvo en la luz, parallax con mouse y scroll, tarjeta informativa que cambia y se reubica al pasar el cursor, rotación automática.
- Secciones: marquesina, historia del café (sticky + cifras), tienda con filtros por necesidad y tarjetas 3D, ritual Día/Noche con scroll horizontal sticky, chat Canela, Sensorial Bar con parallax, reseñas, Instagram, newsletter y footer.
- Chat **Canela** con orbe de partículas (se une al responder, se separa al escribir), mensajes que se arman con partículas, asesor de rutina de 3 pasos, respuestas sobre envíos, pagos, tienda, cupones, ingredientes, captura de correo y paso a WhatsApp. Gancho `aiEndpoint` para IA real.
- Carrito, lista de deseos, modal de producto con variaciones, pop-up de primera visita con cupón, burbuja de WhatsApp con ondas.
- `checkout.html` en 3 pasos con cupones, descuentos automáticos y por lote, envío gratis, recoger en tienda, validación de stock y registro en CRM.
- Panel `admin/`: Dashboard, Pedidos, Productos (fotos, variaciones propias, inventario, movimientos), CRM (segmentos, línea de tiempo, email marketing en lote con plantillas sugeridas), Cupones, Descuentos, Contenido, Versiones (historial + restaurar + respaldos).
- Capa de datos `assets/js/store.js` con datos semilla y demo.
- Documentación: README, ESTADO_PROYECTO, CHANGELOG, PENDIENTES.

### Notas
- Datos en `localStorage` (fase 1). Pago, correo, IA, Instagram y Google Reviews quedan en modo demo/manual hasta tener credenciales.
