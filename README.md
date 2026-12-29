# Tan Canela · Plataforma web premium

Sitio de venta y atención para **Tan Canela** (cosmética natural colombiana con el café como protagonista), con panel de administración completo.

> Estado actual y lo que sigue: [`docs/ESTADO_PROYECTO.md`](docs/ESTADO_PROYECTO.md) · Cambios por versión: [`docs/CHANGELOG.md`](docs/CHANGELOG.md) · Integraciones que necesitan credenciales: [`docs/PENDIENTES.md`](docs/PENDIENTES.md)

## Cómo verlo (producción / desarrollo)

Stack alineado con **Four Sensations**: **Next.js 14** + **Prisma** + **PostgreSQL**.

```bash
copy .env.example .env.local   # DATABASE_URL, DIRECT_URL, AUTH_SECRET, SEED_*
npm install
npx prisma generate
npm run db:push
npm run db:seed
npm run import:backup -- respaldo.json   # opcional, migra un JSON del panel
npm run dev
```

| Página | Ruta |
|---|---|
| Tienda (terraza, hero de video) | http://localhost:3000 |
| Tienda (pared, segunda opción) | http://localhost:3000/pared |
| Checkout | http://localhost:3000/checkout |
| Página de producto | http://localhost:3000/producto/niacinamida |
| Panel | http://localhost:3000/admin/login (usuario del seed en `.env.local`) |

**Render:** el Blueprint está en `render.yaml`. El servicio web usa `npm run start:render` y la base `tancanela-db`.

**Modo archivo (solo prototipo):** aún puedes abrir `index.html` con `?local=1` o sin Next; los datos viven en `localStorage`.

En modo Next, el frontend visual legacy se sirve desde `public/` y los datos desde Postgres vía `/api/store/bootstrap`.

## Estructura

```
app/                  Next.js App Router (tienda, admin, API)
prisma/               Esquema y seed PostgreSQL
public/assets/        CSS, JS e imágenes del sitio (misma UI premium)
lib/tancanela/        Import/export snapshot legacy ↔ Prisma
index.html            Referencia del prototipo v0.1 (no es la entrada en Next)
assets/js/store.js    Capa TC.db (modo local o API)
assets/js/art.js      Ilustraciones SVG de los envases (repisa y respaldo sin foto)
assets/js/common.js   Carrito, deseos, menú, cursor, modal de producto, pop-up de bienvenida
assets/js/home.js     Lógica de la página de inicio (hero, sticky, parallax, ritual)
assets/js/canela.js   Chat Canela + efectos de partículas
assets/js/checkout.js Checkout
assets/js/admin.js            Núcleo del panel + Dashboard + Pedidos
assets/js/admin-modules.js    Productos, CRM, Cupones, Descuentos, Contenido, Versiones
assets/img/           Fotos reales de la tienda (optimizadas)
docs/                 Estado, changelog y pendientes
```

## Identidad aplicada

- Paleta del brand book: `#E0D1BA` `#B99579` `#AA9C87` `#C0B78B` + espresso `#1B130F` y dorado del letrero `#C9A56A`.
- Tipografía: *New York* (Apple, sin licencia web) → **Cormorant Garamond**; **Source Code Pro** (la de marca) para etiquetas; **Jost** para lectura.
- Frase: “bajo el sol”. Logo con el sol de rayos dibujado en SVG.
- Estética de la tienda física: estuco tipo cueva, nicho en arco, luces cálidas empotradas, repisas de madera, cama de granos de café y el letrero dorado “Sensorial Bar”.
