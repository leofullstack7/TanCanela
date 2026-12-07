# Tan Canela · Plataforma web premium

Sitio de venta y atención para **Tan Canela** (cosmética natural colombiana con el café como protagonista), con panel de administración completo.

> Estado actual y lo que sigue: [`docs/ESTADO_PROYECTO.md`](docs/ESTADO_PROYECTO.md) · Cambios por versión: [`docs/CHANGELOG.md`](docs/CHANGELOG.md) · Integraciones que necesitan credenciales: [`docs/PENDIENTES.md`](docs/PENDIENTES.md)

## Cómo verlo

No necesita instalación. Hay dos formas:

1. **Doble clic** en `index.html` (Chrome o Edge). Funciona todo, incluido el panel.
2. **Con servidor local** (recomendado para pruebas en celular de la misma red):
   ```bash
   npx serve .          # o: python -m http.server 8080
   ```
   y abrir `http://localhost:3000` (o el puerto que indique).

| Página | Ruta |
|---|---|
| Sitio público | `index.html` |
| Checkout | `checkout.html` |
| Panel admin | `admin/index.html` · clave demo **`canela2026`** (se cambia en Contenido → Ajustes) |

Los datos (productos, clientes, pedidos, cupones…) se guardan en el navegador (`localStorage`). Cada navegador tiene su propia copia: es una **fase de prototipo funcional**. La fase de servidor (Render + PostgreSQL) está descrita en `docs/PENDIENTES.md`.

## Estructura

```
index.html            Sitio público (hero pared de la tienda, historia, tienda, ritual, Canela, Sensorial Bar, reseñas, Instagram)
checkout.html         Checkout en 3 pasos
admin/index.html      Panel (Dashboard, Pedidos, Productos, CRM, Cupones, Descuentos, Contenido, Versiones)
assets/css/site.css   Estilos del sitio
assets/css/admin.css  Estilos del panel
assets/js/store.js    Capa de datos única (TC.db). Aquí se conecta la API real después.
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
