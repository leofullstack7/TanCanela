/* =========================================================================
   Tan Canela · Capa de datos (store.js)
   -------------------------------------------------------------------------
   Toda la información de la tienda vive aquí. En esta fase se guarda en
   localStorage del navegador para que el sitio y el panel funcionen sin
   servidor. La API pública (TC.db.*) está pensada para cambiar el
   "adaptador" por la API real (Node + PostgreSQL en Render) sin tocar
   las páginas. Ver docs/PENDIENTES.md.
   ========================================================================= */
(function () {
  'use strict';
  var KEY = 'tc_db_v1';
  var SITE_VERSION_BASE = '1.0.0';

  var uid = function (p) { return (p || 'id') + '_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3); };
  var clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  var now = function () { return new Date().toISOString(); };
  var daysAgo = function (d, h) { var t = new Date(); t.setDate(t.getDate() - d); t.setHours(h || 10, Math.floor(Math.random() * 59)); return t.toISOString(); };

  /* ------------------------------------------------------------------ */
  /* Datos semilla                                                       */
  /* ------------------------------------------------------------------ */
  function seedProducts() {
    var P = [
      {
        slug: 'bruma-rosas', name: 'Bruma Rosas', subtitle: 'Bruma multipropósito', category: 'Rostro',
        needs: ['frescura'], price: 52000,
        description: 'Agua floral de rosas con un toque de café verde que despierta la piel. Prepara, refresca y fija el maquillaje en un solo gesto.',
        howTo: 'Agita y aplica a 20 cm del rostro, mañana y noche o cuando la piel lo pida.',
        ingredients: [{ name: 'Agua de rosas', icon: '🌹' }, { name: 'Café verde', icon: '☕' }, { name: 'Aloe vera', icon: '🌿' }, { name: 'Glicerina vegetal', icon: '💧' }],
        svg: { type: 'spray', glass: '#e98a3c', liquid: '#f0a050', cap: '#f3efe8' },
        attributes: [{ name: 'Tamaño', values: ['60 ml', '120 ml'] }],
        variants: [{ options: { 'Tamaño': '60 ml' }, price: 52000, stock: 18 }, { options: { 'Tamaño': '120 ml' }, price: 78000, stock: 9 }]
      },
      {
        slug: 'acido-hialuronico', name: 'Ácido Hialurónico', subtitle: 'Encapsulado', category: 'Sérums',
        needs: ['hidratacion', 'lineas'], price: 89000,
        description: 'Perlas de ácido hialurónico que se rompen al contacto y liberan hidratación profunda. La piel se ve jugosa, rellena y luminosa.',
        howTo: 'Dos pulsaciones sobre la piel limpia, presiona con las palmas hasta absorber.',
        ingredients: [{ name: 'Ácido hialurónico', icon: '💧' }, { name: 'Extracto de café', icon: '☕' }, { name: 'Pantenol', icon: '✨' }, { name: 'Centella', icon: '🌿' }],
        svg: { type: 'beads', glass: '#dfe9e6', liquid: '#8fc7c0', cap: '#e8e4dc' },
        stock: 22
      },
      {
        slug: 'niacinamida', name: 'Niacinamida', subtitle: 'Con pétalos de rosas', category: 'Sérums',
        needs: ['poros', 'grasa'], price: 84000,
        description: 'Niacinamida al 10 % con pétalos de rosa suspendidos. Afina poros, regula el brillo y unifica la textura sin resecar.',
        howTo: 'Por la noche, 3 o 4 gotas sobre rostro y cuello antes de la crema.',
        ingredients: [{ name: 'Niacinamida 10 %', icon: '🧪' }, { name: 'Pétalos de rosa', icon: '🌹' }, { name: 'Zinc', icon: '◆' }, { name: 'Café verde', icon: '☕' }],
        svg: { type: 'petals', glass: '#f3e4de', liquid: '#f1c4b6', cap: '#e8e4dc' },
        stock: 15
      },
      {
        slug: 'aurora-boreal', name: 'Aurora Boreal', subtitle: 'Tónico iluminador nocturno', category: 'Tónicos',
        needs: ['manchas', 'tono'], price: 76000,
        description: 'Tónico exfoliante suave que trabaja mientras duermes. Atenúa manchas, empareja el tono y devuelve la luz a la piel cansada.',
        howTo: 'Solo de noche. Aplica con algodón o con las manos sobre la piel limpia. Usa protector en el día.',
        ingredients: [{ name: 'Ácido glicólico', icon: '🌙' }, { name: 'Ácido láctico', icon: '🥛' }, { name: 'Cafeína', icon: '☕' }, { name: 'Regaliz', icon: '🌿' }],
        svg: { type: 'dropper', glass: '#1d2a5a', liquid: '#24357a', cap: '#f3efe8' },
        stock: 12
      },
      {
        slug: 'hebe-contorno', name: 'Hebe', subtitle: 'Contorno de ojos', category: 'Ojos',
        needs: ['ojeras', 'bolsas'], price: 69000,
        description: 'Contorno con cafeína y punta metálica fría que desinflama al instante. Ilumina ojeras y suaviza líneas de expresión.',
        howTo: 'Aplica con la punta metálica desde el lagrimal hacia afuera, mañana y noche.',
        ingredients: [{ name: 'Cafeína', icon: '☕' }, { name: 'Péptidos', icon: '✨' }, { name: 'Vitamina K', icon: '🍃' }, { name: 'Ácido hialurónico', icon: '💧' }],
        svg: { type: 'tube', glass: '#f6f3ee', liquid: '#f6f3ee', cap: '#b9bcc2' },
        stock: 4
      },
      {
        slug: 'pomelo-vitamina-c', name: 'Pomelo', subtitle: 'Sérum vitamina C', category: 'Sérums',
        needs: ['elasticidad', 'antioxidante', 'tono'], price: 92000,
        description: 'Vitamina C estabilizada con pomelo y café. Antioxidante diario que mejora la firmeza y da un brillo saludable.',
        howTo: 'En la mañana, 2 pulsaciones antes del protector solar.',
        ingredients: [{ name: 'Vitamina C', icon: '🍊' }, { name: 'Pomelo', icon: '🍋' }, { name: 'Café arábica', icon: '☕' }, { name: 'Vitamina E', icon: '✨' }],
        svg: { type: 'airless', glass: '#f7f4ef', liquid: '#f7f4ef', cap: '#f7f4ef', accent: '#e9a06b' },
        stock: 16
      },
      {
        slug: 'fotoprotector-mineral', name: 'Fotoprotector mineral', subtitle: 'SPF 50+', category: 'Sol',
        needs: ['sol', 'proteccion'], price: 98000,
        description: 'Protección mineral de amplio espectro con acabado invisible. Ligero, sin rastro blanco y amable con pieles sensibles.',
        howTo: 'Último paso de la rutina de día. Reaplica cada 2 o 3 horas de exposición.',
        ingredients: [{ name: 'Óxido de zinc', icon: '☀️' }, { name: 'Dióxido de titanio', icon: '◇' }, { name: 'Café verde', icon: '☕' }, { name: 'Niacinamida', icon: '🧪' }],
        svg: { type: 'airless', glass: '#ffffff', liquid: '#ffffff', cap: '#ffffff', accent: '#c0b78b', big: true },
        attributes: [{ name: 'Acabado', values: ['Natural', 'Con color'] }],
        variants: [{ options: { 'Acabado': 'Natural' }, price: 98000, stock: 20 }, { options: { 'Acabado': 'Con color' }, price: 104000, stock: 7 }]
      },
      {
        slug: 'crema-bronceadora', name: 'Crema bronceadora', subtitle: 'Bajo el sol', category: 'Sol',
        needs: ['bronceado'], price: 72000,
        description: 'Bronceado dorado con aceite de coco y café tostado. Elige la versión rápida para un color inmediato o la duradera para un tono que se queda.',
        howTo: 'Aplica de forma uniforme antes de la exposición. Hidrata después del sol.',
        ingredients: [{ name: 'Café tostado', icon: '☕' }, { name: 'Aceite de coco', icon: '🥥' }, { name: 'Zanahoria', icon: '🥕' }, { name: 'Manteca de karité', icon: '🌰' }],
        svg: { type: 'jar', glass: '#c98a5e', liquid: '#a8643c', cap: '#e8dcc8' },
        attributes: [{ name: 'Tipo', values: ['Rápido', 'Duradero'] }, { name: 'Tamaño', values: ['120 g', '250 g'] }],
        variants: [
          { options: { 'Tipo': 'Rápido', 'Tamaño': '120 g' }, price: 72000, stock: 10 },
          { options: { 'Tipo': 'Rápido', 'Tamaño': '250 g' }, price: 118000, stock: 5 },
          { options: { 'Tipo': 'Duradero', 'Tamaño': '120 g' }, price: 76000, stock: 8 },
          { options: { 'Tipo': 'Duradero', 'Tamaño': '250 g' }, price: 124000, stock: 3 }
        ]
      },
      {
        slug: 'kit-glow-coffee', name: 'Glow & Coffee', subtitle: 'Kit ritual completo', category: 'Kits',
        needs: ['rutina', 'regalo'], price: 489000, comparePrice: 572000,
        description: 'Tu piel como el mejor café: intensa, radiante y llena de vida. La rutina completa de día y de noche en una caja que se regala sola.',
        howTo: 'Día: Bruma de rosas, ácido hialurónico, contorno, vitamina C y bloqueador. Noche: tónico nocturno, niacinamida y contorno.',
        ingredients: [{ name: '8 productos', icon: '🎁' }, { name: 'Rutina día', icon: '☀️' }, { name: 'Rutina noche', icon: '🌙' }, { name: 'Café', icon: '☕' }],
        svg: { type: 'box', glass: '#ead7cb', liquid: '#2f4a3a', cap: '#ead7cb' },
        images: ['assets/img/kit-glow-coffee.jpg'],
        stock: 6, featured: true
      }
    ];
    return P.map(function (p, i) {
      var base = {
        id: 'p_' + p.slug, active: true, featured: !!p.featured, onShelf: true, order: i,
        images: p.images || [], comparePrice: p.comparePrice || null, lowStock: 5,
        attributes: p.attributes || [], variants: [], stock: p.stock || 0, sold: Math.floor(Math.random() * 40) + 6,
        createdAt: daysAgo(60)
      };
      var out = Object.assign(base, p);
      out.variants = (p.variants || []).map(function (v, k) {
        return { id: 'v_' + p.slug + '_' + k, options: v.options, price: v.price, stock: v.stock, sku: ('TC-' + p.slug.slice(0, 4) + '-' + (k + 1)).toUpperCase() };
      });
      out.sku = ('TC-' + p.slug.slice(0, 6)).toUpperCase();
      return out;
    });
  }

  function seedCustomers() {
    var names = [
      ['Valentina Ospina', 'Manizales'], ['Camila Restrepo', 'Pereira'], ['Laura Giraldo', 'Manizales'], ['Mariana López', 'Medellín'],
      ['Daniela Cardona', 'Bogotá'], ['Sara Henao', 'Manizales'], ['Juliana Arango', 'Armenia'], ['Isabella Gómez', 'Cali'],
      ['Natalia Marín', 'Manizales'], ['Paula Zuluaga', 'Pereira'], ['Andrés Salazar', 'Manizales'], ['Carolina Duque', 'Bogotá']
    ];
    var sources = ['Pop-up bienvenida', 'Compra web', 'Chat Canela', 'Instagram', 'Tienda física', 'Newsletter'];
    return names.map(function (n, i) {
      var first = n[0].split(' ')[0].toLowerCase(), last = n[0].split(' ')[1].toLowerCase();
      return {
        id: 'c_demo' + i, demo: true, name: n[0], email: first + '.' + last.normalize('NFD').replace(/[̀-ͯ]/g, '') + '@ejemplo.com',
        phone: '3' + (100000000 + Math.floor(Math.random() * 899999999)), city: n[1], source: sources[i % sources.length],
        tags: i % 4 === 0 ? ['VIP'] : (i % 3 === 0 ? ['Piel grasa'] : []), consent: true,
        createdAt: daysAgo(45 - i * 3), lastSeen: daysAgo(i % 9), notes: '',
        events: [{ type: 'registro', date: daysAgo(45 - i * 3), data: { source: sources[i % sources.length] } }]
      };
    });
  }

  function seedOrders(products, customers) {
    var orders = [], statuses = ['Entregado', 'Entregado', 'Enviado', 'Pagado', 'Pendiente de pago', 'Entregado'];
    for (var i = 0; i < 34; i++) {
      var c = customers[i % customers.length], items = [], n = 1 + (i % 3);
      for (var k = 0; k < n; k++) {
        var p = products[(i * 3 + k * 5) % products.length], v = p.variants[0];
        items.push({ productId: p.id, variantId: v ? v.id : null, name: p.name, variantLabel: v ? Object.values(v.options).join(' · ') : '', price: v ? v.price : p.price, qty: 1 + ((i + k) % 2) });
      }
      var sub = items.reduce(function (a, it) { return a + it.price * it.qty; }, 0);
      var ship = sub > 200000 ? 0 : 12000;
      var d = daysAgo(Math.floor(i * 0.85), 9 + (i % 10));
      var o = {
        id: 'o_demo' + i, demo: true, number: 1000 + i, date: d, customerId: c.id,
        customer: { name: c.name, email: c.email, phone: c.phone, city: c.city, address: 'Cra. ' + (10 + i) + ' # ' + (20 + i) + '-' + (5 + i) },
        items: items, subtotal: sub, discount: 0, couponCode: '', shipping: ship, total: sub + ship,
        status: statuses[i % statuses.length], payment: i % 2 ? 'Wompi (simulado)' : 'Transferencia'
      };
      orders.push(o);
      c.events.push({ type: 'compra', date: d, data: { order: o.number, total: o.total } });
    }
    return orders;
  }

  function seed() {
    var products = seedProducts();
    var customers = seedCustomers();
    var orders = seedOrders(products, customers);
    var visits = [];
    for (var d = 29; d >= 0; d--) { var t = new Date(); t.setDate(t.getDate() - d); visits.push({ date: t.toISOString().slice(0, 10), count: 120 + Math.floor(Math.random() * 140) + (29 - d) * 4 }); }
    return {
      meta: { schema: 1, createdAt: now(), version: SITE_VERSION_BASE, versionCounter: 0, demo: true },
      settings: {
        brand: 'Tan Canela', whatsapp: '573000000000', whatsappMessage: 'Hola Tan Canela ☀️ quiero saber más de sus productos',
        instagram: 'tan_canela', email: 'hola@tancanela.com', address: 'Edificio Arcobaleno, Manizales, Caldas',
        hours: 'Lunes a sábado · 10:00 a. m. – 7:00 p. m.', mapsUrl: 'https://maps.google.com/?q=Edificio+Arcobaleno+Manizales',
        shippingFlat: 12000, freeShippingFrom: 200000, adminPin: 'canela2026', currency: 'COP'
      },
      content: {
        hero: {
          eyebrow: 'Cosmética natural · Café colombiano',
          title: 'Tu piel, como el mejor café',
          subtitle: 'Intensa, radiante y llena de vida. Pasa el cursor por la repisa y deja que la luz te muestre cada fórmula.',
          cta: 'Explorar la tienda'
        },
        marquee: ['92 % materias primas naturales', 'El café es protagonista', 'Hecho en Manizales', 'Registro sanitario INVIMA', 'Belleza real', 'Bajo el sol'],
        story: {
          title: 'El café, en el centro de todo',
          text: 'Nacimos entre montañas cafeteras. Del grano tomamos su energía antioxidante y la llevamos a fórmulas limpias que respetan tu piel y el planeta.',
          steps: [
            { k: '01', t: 'El grano', d: 'Café de origen colombiano, verde y tostado, elegido por su riqueza en antioxidantes y cafeína.' },
            { k: '02', t: 'La fórmula', d: '92 % de materias primas naturales, con activos de alto desempeño y registro sanitario.' },
            { k: '03', t: 'El ritual', d: 'Rutinas sencillas de día y de noche, pensadas para la belleza real, sin filtros.' }
          ],
          stats: [{ n: 92, s: '%', l: 'materias primas naturales' }, { n: 6104, s: '', l: 'personas en la comunidad' }, { n: 9, s: '', l: 'fórmulas con historia' }]
        },
        bar: {
          title: 'Sensorial Bar',
          text: 'Una cueva cálida en el corazón de Manizales. Paredes de estuco, luz baja y el aroma del café: ven a probar cada textura antes de llevarla.'
        },
        popup: { enabled: true, title: 'Bienvenida bajo el sol', text: 'Déjanos tu nombre y correo y recibe un regalo para tu primera compra.', couponCode: 'BIENVENIDA10', delay: 4 },
        googleRating: { rating: 4.9, count: 128, url: 'https://www.google.com/maps' },
        reviews: [
          { id: 'r1', author: 'Valentina O.', rating: 5, date: daysAgo(6), text: 'La tienda es preciosa, parece una cueva y huele a café. El ácido hialurónico me cambió la piel.', source: 'Google' },
          { id: 'r2', author: 'Camila R.', rating: 5, date: daysAgo(14), text: 'Compré el kit Glow & Coffee para regalar y fue un éxito. La caja es hermosa.', source: 'Google' },
          { id: 'r3', author: 'Laura G.', rating: 5, date: daysAgo(21), text: 'El contorno Hebe con la punta fría es lo máximo en las mañanas. Atención súper cercana.', source: 'Google' },
          { id: 'r4', author: 'Mariana L.', rating: 4, date: daysAgo(30), text: 'La bruma de rosas huele delicioso y me dura todo el día. Volveré por la vitamina C.', source: 'Google' },
          { id: 'r5', author: 'Sara H.', rating: 5, date: daysAgo(37), text: 'El Sensorial Bar es una experiencia. Te dejan probar todo con calma.', source: 'Google' }
        ],
        instagram: [
          { id: 'ig1', caption: 'Ritual de mañana ☀️', tone: '#c9a27f', likes: 412, url: 'https://instagram.com/tan_canela' },
          { id: 'ig2', caption: 'Glow & Coffee, la caja', tone: '#e3cbb8', likes: 538, url: 'https://instagram.com/tan_canela', img: 'assets/img/kit-glow-coffee.jpg' },
          { id: 'ig3', caption: 'Sensorial Bar', tone: '#bfb39b', likes: 327, url: 'https://instagram.com/tan_canela', img: 'assets/img/sensorial-bar.jpg' },
          { id: 'ig4', caption: 'Café + piel', tone: '#6b4a37', likes: 289, url: 'https://instagram.com/tan_canela' },
          { id: 'ig5', caption: 'Nuestra cueva', tone: '#d8c8a8', likes: 451, url: 'https://instagram.com/tan_canela', img: 'assets/img/tienda-nicho.jpg' },
          { id: 'ig6', caption: 'Bajo el sol', tone: '#c0b78b', likes: 376, url: 'https://instagram.com/tan_canela' }
        ]
      },
      products: products,
      attributeLibrary: [
        { name: 'Tamaño', values: ['30 ml', '60 ml', '120 ml', '120 g', '250 g'] },
        { name: 'Tipo', values: ['Rápido', 'Duradero'] },
        { name: 'Acabado', values: ['Natural', 'Con color'] },
        { name: 'Aroma', values: ['Café', 'Rosas', 'Sin aroma'] }
      ],
      stockMoves: [],
      customers: customers,
      orders: orders,
      coupons: [
        { id: 'cp1', code: 'BIENVENIDA10', type: 'percent', value: 10, minAmount: 0, maxUses: 0, uses: 14, startsAt: '', endsAt: '', active: true, welcome: true, onePerCustomer: true, note: 'Cupón del pop-up de primera visita' },
        { id: 'cp2', code: 'CAFE20K', type: 'fixed', value: 20000, minAmount: 150000, maxUses: 100, uses: 9, startsAt: '', endsAt: '', active: true, welcome: false, onePerCustomer: false, note: '' },
        { id: 'cp3', code: 'ENVIOGRATIS', type: 'shipping', value: 0, minAmount: 80000, maxUses: 0, uses: 21, startsAt: '', endsAt: '', active: true, welcome: false, onePerCustomer: false, note: '' }
      ],
      discounts: [
        { id: 'd1', name: 'Kit Glow & Coffee · temporada', type: 'percent', value: 10, scope: 'products', productIds: ['p_kit-glow-coffee'], category: '', minQty: 1, startsAt: '', endsAt: '', active: false },
        { id: 'd2', name: 'Lote sérums ×2', type: 'percent', value: 12, scope: 'category', productIds: [], category: 'Sérums', minQty: 2, startsAt: '', endsAt: '', active: true },
        { id: 'd3', name: 'Semana del sol', type: 'percent', value: 15, scope: 'products', productIds: ['p_crema-bronceadora', 'p_fotoprotector-mineral'], category: '', minQty: 1, startsAt: '', endsAt: '', active: true }
      ],
      campaigns: [],
      versions: [],
      analytics: { visits: visits, events: [] }
    };
  }

  /* ------------------------------------------------------------------ */
  /* Persistencia (localStorage · API Postgres vía Next.js)             */
  /* ------------------------------------------------------------------ */
  var DB = null;
  var listeners = [];
  var apiMode = typeof window !== 'undefined' && (window.__TC_DATA_MODE === 'api' || (window.location.protocol !== 'file:' && !/\blocal=1\b/.test(window.location.search || '')));
  var syncTimer = null;

  function load() {
    if (DB && DB.meta) return DB;
    if (apiMode) {
      if (!DB || !DB.meta) DB = seed();
      return DB;
    }
    try { var raw = localStorage.getItem(KEY); if (raw) DB = JSON.parse(raw); } catch (e) { DB = null; }
    if (!DB || !DB.meta) { DB = seed(); persist(); }
    return DB;
  }
  function pushApiSync() {
    if (!apiMode || !window.__TC_ADMIN_SYNC || !DB) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(function () {
      fetch('/api/admin/db-sync', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(DB)
      }).catch(function (e) { console.warn('[TC] sync', e); });
    }, 400);
  }
  function apiPost(url, body) {
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(body || {})
    }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, json: j }; }); });
  }
  function persist() {
    if (apiMode) {
      pushApiSync();
      return;
    }
    try { localStorage.setItem(KEY, JSON.stringify(DB)); }
    catch (e) {
      while (DB.versions.length > 3) { DB.versions.pop(); try { localStorage.setItem(KEY, JSON.stringify(DB)); return; } catch (e2) { } }
      console.warn('[TC] Almacenamiento lleno', e);
      if (window.TC && TC.toast) TC.toast('El almacenamiento local está lleno. Reduce el tamaño de las fotos.', 'error');
    }
  }
  function emit(module) { listeners.forEach(function (fn) { try { fn(module); } catch (e) { } }); }
  window.addEventListener('storage', function (e) { if (e.key === KEY) { DB = null; load(); emit('*'); } });

  function bumpVersion() {
    DB.meta.versionCounter = (DB.meta.versionCounter || 0) + 1;
    var p = SITE_VERSION_BASE.split('.').map(Number);
    var c = DB.meta.versionCounter;
    DB.meta.version = p[0] + '.' + (p[1] + Math.floor(c / 50)) + '.' + (c % 50);
    return DB.meta.version;
  }

  /* Registra una versión (snapshot del módulo ANTES del cambio). */
  function commit(module, action, summary, before) {
    var v = {
      id: uid('ver'), date: now(), module: module, action: action, summary: summary,
      version: bumpVersion(), author: 'Administrador',
      snapshot: before === undefined ? null : before
    };
    DB.versions.unshift(v);
    if (DB.versions.length > 60) DB.versions.length = 60;
    persist(); emit(module);
    return v;
  }

  /* ------------------------------------------------------------------ */
  /* Precios: descuentos automáticos                                    */
  /* ------------------------------------------------------------------ */
  function inRange(x) {
    var t = Date.now();
    if (x.startsAt && new Date(x.startsAt).getTime() > t) return false;
    if (x.endsAt && new Date(x.endsAt).getTime() + 86400000 < t) return false;
    return true;
  }
  function discountFor(product, qty) {
    qty = qty || 1;
    var best = null;
    (DB.discounts || []).forEach(function (d) {
      if (!d.active || !inRange(d) || !d.value) return;
      var applies = d.scope === 'all' || (d.scope === 'products' && d.productIds.indexOf(product.id) > -1) || (d.scope === 'category' && d.category === product.category);
      if (!applies) return;
      if (best === null || d.value > best.value) best = d;
    });
    return best;
  }
  function unitPrice(product, variant) { return variant ? variant.price : product.price; }
  function finalPrice(product, variant, qty) {
    var base = unitPrice(product, variant), d = discountFor(product, qty);
    if (!d || (d.minQty || 1) > (qty || 1)) return { price: base, base: base, discount: d && (d.minQty || 1) > 1 ? d : null, applied: false };
    var p = d.type === 'percent' ? Math.round(base * (1 - d.value / 100)) : Math.max(0, base - d.value);
    return { price: p, base: base, discount: d, applied: true };
  }

  /* ------------------------------------------------------------------ */
  /* API pública                                                         */
  /* ------------------------------------------------------------------ */
  var api = {
    uid: uid, clone: clone,
    get: function () { return load(); },
    save: function () { persist(); emit('*'); },
    on: function (fn) { listeners.push(fn); },
    commit: commit,
    reset: function () {
      if (apiMode && window.__TC_ADMIN_SYNC) {
        return fetch('/api/admin/reset', { method: 'POST', credentials: 'include' }).then(function () { location.reload(); });
      }
      localStorage.removeItem(KEY); DB = null; load(); emit('*');
    },
    clearDemo: function () {
      var before = { customers: clone(DB.customers), orders: clone(DB.orders) };
      DB.customers = DB.customers.filter(function (c) { return !c.demo; });
      DB.orders = DB.orders.filter(function (o) { return !o.demo; });
      DB.meta.demo = false;
      commit('sistema', 'limpieza', 'Se eliminaron los clientes y pedidos de demostración', null);
      return before;
    },
    version: function () { load(); return DB.meta.version; },

    products: function (all) { load(); return DB.products.filter(function (p) { return all || p.active; }).sort(function (a, b) { return (a.order || 0) - (b.order || 0); }); },
    product: function (id) { load(); return DB.products.find(function (p) { return p.id === id || p.slug === id; }); },
    variant: function (p, vid) { return p && p.variants ? p.variants.find(function (v) { return v.id === vid; }) : null; },
    stockOf: function (p, vid) { if (!p) return 0; if (p.variants && p.variants.length) { if (vid) { var v = api.variant(p, vid); return v ? +v.stock : 0; } return p.variants.reduce(function (a, v) { return a + (+v.stock || 0); }, 0); } return +p.stock || 0; },
    priceRange: function (p) {
      if (!p.variants || !p.variants.length) return [p.price, p.price];
      var ps = p.variants.map(function (v) { return +v.price; }); return [Math.min.apply(null, ps), Math.max.apply(null, ps)];
    },
    finalPrice: finalPrice,
    discountFor: discountFor,

    saveProduct: function (p, summary) {
      var i = DB.products.findIndex(function (x) { return x.id === p.id; });
      var before = i > -1 ? clone(DB.products[i]) : null;
      if (i > -1) DB.products[i] = p; else { p.id = p.id || uid('p'); p.createdAt = now(); DB.products.push(p); }
      commit('productos', i > -1 ? 'editar' : 'crear', summary || ((i > -1 ? 'Editó ' : 'Creó ') + 'el producto “' + p.name + '”'), { type: 'product', id: p.id, data: before });
      return p;
    },
    deleteProduct: function (id) {
      var p = api.product(id); if (!p) return;
      DB.products = DB.products.filter(function (x) { return x.id !== id; });
      commit('productos', 'eliminar', 'Eliminó el producto “' + p.name + '”', { type: 'product', id: id, data: clone(p) });
    },
    adjustStock: function (pid, vid, qty, reason, silent) {
      var p = api.product(pid); if (!p) return;
      if (vid) { var v = api.variant(p, vid); if (v) v.stock = Math.max(0, (+v.stock || 0) + qty); }
      else p.stock = Math.max(0, (+p.stock || 0) + qty);
      DB.stockMoves.unshift({ id: uid('mv'), productId: pid, variantId: vid || null, qty: qty, reason: reason || 'Ajuste', date: now() });
      if (DB.stockMoves.length > 400) DB.stockMoves.length = 400;
      if (!silent) commit('productos', 'stock', (qty > 0 ? 'Ingresó ' : 'Retiró ') + Math.abs(qty) + ' u. de “' + p.name + '” (' + (reason || 'Ajuste') + ')', null);
      else persist();
    },

    /* Clientes / CRM */
    customers: function () { load(); return DB.customers; },
    customerByEmail: function (email) { load(); email = (email || '').trim().toLowerCase(); return DB.customers.find(function (c) { return c.email.toLowerCase() === email; }); },
    upsertCustomer: function (data, eventType, eventData) {
      load();
      var c = data.email ? api.customerByEmail(data.email) : null;
      if (!c) {
        c = { id: uid('c'), name: data.name || 'Sin nombre', email: (data.email || '').trim(), phone: data.phone || '', city: data.city || '', source: data.source || 'Web', tags: [], consent: data.consent !== false, createdAt: now(), lastSeen: now(), notes: '', events: [] };
        DB.customers.unshift(c);
        c.events.push({ type: 'registro', date: now(), data: { source: c.source } });
      } else {
        ['name', 'phone', 'city'].forEach(function (k) { if (data[k]) c[k] = data[k]; });
        c.lastSeen = now();
      }
      if (eventType) c.events.push({ type: eventType, date: now(), data: eventData || {} });
      persist(); emit('crm');
      if (apiMode && !window.__TC_ADMIN_SYNC && c.email) {
        apiPost('/api/store/customers', { name: c.name, email: c.email, phone: c.phone, city: c.city, source: c.source, consent: c.consent, eventType: eventType, eventData: eventData }).catch(function (e) { console.warn('[TC] customer', e); });
      }
      return c;
    },
    trackEvent: function (type, data) {
      load();
      var email = localStorage.getItem('tc_visitor_email');
      if (email) { var c = api.customerByEmail(email); if (c) { c.events.push({ type: type, date: now(), data: data || {} }); c.lastSeen = now(); if (c.events.length > 120) c.events.splice(1, c.events.length - 120); } }
      DB.analytics.events.unshift({ type: type, date: now(), data: data || {} });
      if (DB.analytics.events.length > 300) DB.analytics.events.length = 300;
      persist();
      if (apiMode && !window.__TC_ADMIN_SYNC) {
        apiPost('/api/store/events', { type: type, data: data || {}, email: email || '' }).catch(function (e) { console.warn('[TC] event', e); });
      }
    },
    trackVisit: function () {
      load();
      var today = new Date().toISOString().slice(0, 10);
      if (sessionStorage.getItem('tc_visit') === today) return;
      sessionStorage.setItem('tc_visit', today);
      var v = DB.analytics.visits.find(function (x) { return x.date === today; });
      if (v) v.count++; else DB.analytics.visits.push({ date: today, count: 1 });
      if (DB.analytics.visits.length > 120) DB.analytics.visits.shift();
      persist();
      if (apiMode && !window.__TC_ADMIN_SYNC) {
        apiPost('/api/store/visits', {}).catch(function (e) { console.warn('[TC] visit', e); });
      }
    },

    /* Cupones */
    coupons: function () { load(); return DB.coupons; },
    validateCoupon: function (code, subtotal, email) {
      load(); code = (code || '').trim().toUpperCase();
      var c = DB.coupons.find(function (x) { return x.code.toUpperCase() === code; });
      if (!c) return { ok: false, msg: 'Ese cupón no existe.' };
      if (!c.active) return { ok: false, msg: 'Este cupón no está activo.' };
      if (!inRange(c)) return { ok: false, msg: 'Este cupón está fuera de su vigencia.' };
      if (c.maxUses && c.uses >= c.maxUses) return { ok: false, msg: 'Este cupón ya alcanzó su límite de usos.' };
      if (c.minAmount && subtotal < c.minAmount) return { ok: false, msg: 'Compra mínima de ' + api.money(c.minAmount) + ' para este cupón.' };
      if (c.onePerCustomer && email) {
        var used = DB.orders.some(function (o) { return o.couponCode === c.code && o.customer.email.toLowerCase() === email.toLowerCase(); });
        if (used) return { ok: false, msg: 'Ya usaste este cupón anteriormente.' };
      }
      var amount = c.type === 'percent' ? Math.round(subtotal * c.value / 100) : (c.type === 'fixed' ? Math.min(subtotal, c.value) : 0);
      return { ok: true, coupon: c, amount: amount, freeShipping: c.type === 'shipping', msg: 'Cupón aplicado' };
    },
    welcomeCoupon: function () {
      load(); var pop = DB.content.popup;
      var c = DB.coupons.find(function (x) { return x.code === pop.couponCode && x.active; }) || DB.coupons.find(function (x) { return x.welcome && x.active; });
      return c || null;
    },

    /* Pedidos */
    orders: function () { load(); return DB.orders; },
    createOrder: function (o) {
      load();
      if (apiMode && !window.__TC_ADMIN_SYNC) {
        return apiPost('/api/store/orders', {
          customer: o.customer,
          items: (o.items || []).map(function (it) { return { productId: it.productId, variantId: it.variantId, qty: it.qty }; }),
          couponCode: o.couponCode || '',
          delivery: o.delivery,
          payment: o.payment
        }).then(function (res) {
          if (res.status !== 503) {
            if (!res.ok || !res.json.order) throw new Error((res.json && res.json.error) || 'No se pudo crear el pedido');
            var order = res.json.order;
            DB.orders.unshift(order);
            (order.items || []).forEach(function (it) {
              api.adjustStock(it.productId, it.variantId, -it.qty, 'Venta pedido #' + order.number, true);
              var p = api.product(it.productId); if (p) p.sold = (p.sold || 0) + it.qty;
            });
            emit('pedidos');
            return order;
          }
          return api.createOrderLocal(o);
        });
      }
      return api.createOrderLocal(o);
    },
    createOrderLocal: function (o) {
      o.id = uid('o'); o.number = (DB.orders.reduce(function (m, x) { return Math.max(m, x.number); }, 1000)) + 1; o.date = now();
      var c = api.upsertCustomer({ name: o.customer.name, email: o.customer.email, phone: o.customer.phone, city: o.customer.city, source: 'Compra web' }, 'compra', { order: o.number, total: o.total });
      o.customerId = c.id;
      o.items.forEach(function (it) {
        api.adjustStock(it.productId, it.variantId, -it.qty, 'Venta pedido #' + o.number, true);
        var p = api.product(it.productId); if (p) p.sold = (p.sold || 0) + it.qty;
      });
      if (o.couponCode) { var cp = DB.coupons.find(function (x) { return x.code === o.couponCode; }); if (cp) cp.uses = (cp.uses || 0) + 1; }
      DB.orders.unshift(o);
      persist(); emit('pedidos');
      return o;
    },
    lookupCustomer: function (email) {
      if (!apiMode || window.__TC_ADMIN_SYNC) return Promise.resolve(api.customerByEmail(email));
      return apiPost('/api/store/customers/lookup', { email: email }).then(function (res) { return res.json && res.json.customer; }).catch(function () { return null; });
    },
    setOrderStatus: function (id, status) {
      var o = DB.orders.find(function (x) { return x.id === id; }); if (!o) return;
      var prev = o.status; o.status = status;
      commit('pedidos', 'estado', 'Pedido #' + o.number + ': ' + prev + ' → ' + status, null);
    },

    money: function (n) { return '$' + Math.round(+n || 0).toLocaleString('es-CO'); },
    raw: function () { return load(); }
  };

  window.TC = window.TC || {};
  window.TC.db = api;
  window.TC.dbReady = new Promise(function (resolve) {
    function done() { resolve(api); }
    if (!apiMode) { load(); return done(); }
    var bootUrl = window.__TC_ADMIN_SYNC ? '/api/admin/bootstrap' : '/api/store/bootstrap';
    fetch(bootUrl, { cache: 'no-store', credentials: 'include' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (data && data.meta) DB = data;
        else DB = seed();
        emit('*');
        done();
      })
      .catch(function () { DB = seed(); emit('*'); done(); });
  });
})();
