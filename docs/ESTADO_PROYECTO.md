# Estado del proyecto · Tan Canela Web

**Plan vendido:** Premium (3.000.000 COP) · **Desarrolla:** Zoryn Digital
**Versión de código:** 0.6.0 (Next.js + PostgreSQL, patrón Four Sensations) · **Última actualización:** 30 dic 2026

> Regla de trabajo: cada entrega nueva actualiza este archivo (estado por módulo) y agrega una entrada en `CHANGELOG.md`. Lo que dependa de credenciales o del cliente va en `PENDIENTES.md`.

## Arquitectura por fases

| Fase | Qué es | Estado |
|---|---|---|
| **1 · Prototipo funcional** | Todo el sitio y el panel funcionando en el navegador, datos en `localStorage`. Sirve para validar diseño, flujos y contenido con el cliente. | ✅ Listo |
| **2 · Backend** | Next.js + Prisma/PostgreSQL. Tienda y panel persisten en servidor. APIs públicas de pedido/CRM y APIs admin granulares. Fotos en Postgres o Bunny. | 🟢 Operativo (pago en línea sigue en demo) |
| **3 · Integraciones** | Canela (`/api/canela`) y correo (`/api/admin/email`) ya tienen endpoint. Pasarela, Instagram y Google Reviews esperan credenciales. | 🟡 Endpoints listos; faltan llaves y pasarela |
| **4 · Lanzamiento** | Borrar datos demo, cargar productos/fotos reales, capacitación, SEO final. | ⏳ |

## Sitio público

| Sección / función | Estado | Notas |
|---|---|---|
| Preloader con sol de marca | ✅ | Solo la primera vez por sesión |
| Menú sticky (se encoge, se oculta al bajar, sección activa) | ✅ | |
| Barra de progreso de scroll y cursor personalizado | ✅ | Cursor solo en escritorio |
| **Home principal: La terraza** (`/` → `public/index2.html`) con hero de video que se desenvuelve con el scroll | ✅ | El banner no se modifica. Debajo: tipografía Georgia/system-ui, marquesina doble, necesidades interactivas, kit sticky, estantería arrastrable, Canela, Sensorial Bar, reseñas, Instagram y newsletter. |
| **Home secundaria: pared de la tienda** (`/pared` → `public/legacy-home.html`) con nicho en arco, estuco, 5 luces de techo, LED, 2 repisas con los 9 productos, cama de granos de café, letrero dorado “Sensorial Bar” | ✅ | Queda como segunda opción. Hover/foco ilumina el producto y cambia la tarjeta informativa. |
| Marquesina animada | ✅ | Editable en panel; también en la home de la terraza |
| Historia del café (columna sticky + pasos que se encienden + cifras animadas) | ✅ | Editable |
| Tienda con filtros por necesidad, tarjetas 3D con brillo, badges de descuento/stock | ✅ | |
| Vista rápida de producto con variaciones, galería, stock por variación, pestañas | ✅ | |
| Ritual Glow & Coffee: scroll horizontal sticky, modo Día/Noche | ✅ | |
| **Chat Canela**: orbe de partículas que forma el sol al responder y se dispersa cuando escribes; cada respuesta se arma con partículas; burbuja del usuario estalla en partículas | ✅ | Motor local (reglas + asesor de rutina de 3 preguntas + captura de correo). IA real pendiente. |
| Sensorial Bar con parallax de foto real y etiquetas flotantes | ✅ | |
| Reseñas (carrusel infinito, resumen estilo Google) | ✅ | Se gestionan desde el panel. Conexión automática pendiente. |
| Instagram (grid con parallax y hover) | ✅ | Se gestiona desde el panel. Conexión automática pendiente. |
| Newsletter + footer con logo gigante | ✅ | Registra en CRM |
| Burbuja de WhatsApp con 3 ondas | ✅ | Número en Ajustes |
| Carrito (drawer, cantidades, barra de envío gratis, descuentos automáticos y por lote) | ✅ | |
| Correos de pedido (confirmación y aviso a la tienda) | 🟡 | Listos; faltan `RESEND_API_KEY` y el dominio verificado |
| Lista de deseos | ✅ | |
| Pop-up de primera visita (nombre + correo → CRM → cupón) | ✅ | Configurable en Cupones |
| Checkout 3 pasos (datos, envío/recoger, pago), cupones, validación de stock, confeti | ✅ | Pago en línea en **modo demostración** |
| Transiciones entre secciones con desvanecidos (sin cortes duros) | ✅ | |
| Accesibilidad básica (foco, `prefers-reduced-motion`, aria) | ✅ | |
| SEO base (meta, Open Graph, schema Store) | 🟡 | Sitemap y robots listos; falta dominio y textos finales |

## Panel de administración (`admin/`)

| Módulo | Estado | Incluye |
|---|---|---|
| Acceso | 🟡 | Auth.js + bcrypt (`/admin/login`). Panel legacy embebido en `/admin/embed`. |
| **Dashboard** | ✅ | Fondo: foto real de la tienda mejorada (contraste, color, luces animadas, Ken Burns) + contenedores negros 0.6. KPIs con tendencia, gráfica interactiva 30 días (ventas/pedidos/visitas), más vendidos, pedidos recientes, alertas de stock, origen de clientes, actividad. |
| Pedidos | ✅ | Filtros por estado, búsqueda, detalle, cambio de estado (cancelar devuelve stock), WhatsApp/correo, CSV. |
| **Productos** | ✅ | CRUD, duplicar, varias fotos (subir/arrastrar, optimización automática, ordenar, principal), ilustración de envase configurable, **variaciones propias** (biblioteca reutilizable + crear nuevas), combinaciones con precio/SKU/stock, stock simple, inventario por SKU con entradas/salidas y motivo, historial de movimientos, alertas de stock mínimo. |
| **CRM** | ✅ | Ficha por cliente con línea de tiempo (registro, vistas, carrito, deseos, chat, compras, emails), etiquetas, notas, segmentos automáticos (VIP, nuevos, sin compra, carrito abandonado, recompra, inactivos), selección múltiple, CSV. **Email marketing en lote** con 6 plantillas sugeridas según segmento (3 variantes c/u), variables `{{nombre}} {{cupon}} {{producto}} {{envio}} {{ciudad}}`, cupón incluido, vista previa personalizada, historial de campañas. Envío real pendiente de proveedor. |
| **Cupones** | ✅ | % / valor fijo / envío gratis, mínimo, usos, vigencia, uno por cliente, activar/pausar. Configuración del pop-up de primera visita. |
| **Descuentos** | ✅ | Por productos, categoría o toda la tienda; por lote (mínimo de unidades); vigencia; vista previa de precios. |
| **Contenido** | ✅ | Inicio, marquesina, historia, Sensorial Bar, reseñas Google, publicaciones de Instagram, ajustes (WhatsApp, Instagram, dirección, horario, envíos, endpoints, clave). |
| **Versiones** | ✅ | Cada cambio sube la versión del sitio (v1.0.x), queda en el historial con autor y fecha, y se puede **restaurar** el estado anterior. Respaldo/importación JSON, borrar datos demo, restablecer. |

## Datos de demostración

12 clientes y 34 pedidos ficticios para que el panel se vea vivo. **Borrar antes de lanzar** (Versiones → Respaldos y datos). Los precios de los productos son de referencia y deben confirmarse.

## Verificación realizada (7 dic 2026)

- Recorrido completo en Chromium (escritorio 1440 px y móvil 390 px) sin errores de consola.
- Flujo probado: pop-up → cupón → agregar productos (simple y con variación) → carrito con descuento por lote → checkout → pedido #1034 creado, stock descontado, cliente con línea de tiempo completa en CRM.
- Panel: todos los módulos cargan; edición de producto con variaciones guarda y crea versión; campaña de email registrada en historial; restauración disponible.
