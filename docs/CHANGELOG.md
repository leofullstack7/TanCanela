# Changelog · Tan Canela Web

Formato: [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) · Versionado semántico del **código**.
(El panel lleva además su propia versión de **contenido** —v1.0.x— que sube con cada cambio hecho desde Versiones.)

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
