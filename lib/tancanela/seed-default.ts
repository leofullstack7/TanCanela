import type { LegacyDb } from "@/lib/tancanela/legacy-types";

const SITE_VERSION_BASE = "1.0.0";

function now() {
  return new Date().toISOString();
}

function daysAgo(d: number, h = 10) {
  const t = new Date();
  t.setDate(t.getDate() - d);
  t.setHours(h, 12, 0, 0);
  return t.toISOString();
}

function seedProducts() {
  const P = [
    {
      slug: "bruma-rosas",
      name: "Bruma Rosas",
      subtitle: "Bruma multipropósito",
      category: "Rostro",
      needs: ["frescura"],
      price: 52000,
      description:
        "Agua floral de rosas con un toque de café verde que despierta la piel. Prepara, refresca y fija el maquillaje en un solo gesto.",
      howTo: "Agita y aplica a 20 cm del rostro, mañana y noche o cuando la piel lo pida.",
      ingredients: [
        { name: "Agua de rosas", icon: "🌹" },
        { name: "Café verde", icon: "☕" },
        { name: "Aloe vera", icon: "🌿" },
        { name: "Glicerina vegetal", icon: "💧" },
      ],
      svg: { type: "spray", glass: "#e98a3c", liquid: "#f0a050", cap: "#f3efe8" },
      attributes: [{ name: "Tamaño", values: ["60 ml", "120 ml"] }],
      variants: [
        { options: { Tamaño: "60 ml" }, price: 52000, stock: 18 },
        { options: { Tamaño: "120 ml" }, price: 78000, stock: 9 },
      ],
    },
    {
      slug: "acido-hialuronico",
      name: "Ácido Hialurónico",
      subtitle: "Encapsulado",
      category: "Sérums",
      needs: ["hidratacion", "lineas"],
      price: 89000,
      description:
        "Perlas de ácido hialurónico que se rompen al contacto y liberan hidratación profunda. La piel se ve jugosa, rellena y luminosa.",
      howTo: "Dos pulsaciones sobre la piel limpia, presiona con las palmas hasta absorber.",
      ingredients: [
        { name: "Ácido hialurónico", icon: "💧" },
        { name: "Extracto de café", icon: "☕" },
        { name: "Pantenol", icon: "✨" },
        { name: "Centella", icon: "🌿" },
      ],
      svg: { type: "beads", glass: "#dfe9e6", liquid: "#8fc7c0", cap: "#e8e4dc" },
      stock: 22,
    },
    {
      slug: "niacinamida",
      name: "Niacinamida",
      subtitle: "Con pétalos de rosas",
      category: "Sérums",
      needs: ["poros", "grasa"],
      price: 84000,
      description:
        "Niacinamida al 10 % con pétalos de rosa suspendidos. Afina poros, regula el brillo y unifica la textura sin resecar.",
      howTo: "Por la noche, 3 o 4 gotas sobre rostro y cuello antes de la crema.",
      ingredients: [
        { name: "Niacinamida 10 %", icon: "🧪" },
        { name: "Pétalos de rosa", icon: "🌹" },
        { name: "Zinc", icon: "◆" },
        { name: "Café verde", icon: "☕" },
      ],
      svg: { type: "petals", glass: "#f3e4de", liquid: "#f1c4b6", cap: "#e8e4dc" },
      stock: 15,
    },
    {
      slug: "aurora-boreal",
      name: "Aurora Boreal",
      subtitle: "Tónico iluminador nocturno",
      category: "Tónicos",
      needs: ["manchas", "tono"],
      price: 76000,
      description:
        "Tónico exfoliante suave que trabaja mientras duermes. Atenúa manchas, empareja el tono y devuelve la luz a la piel cansada.",
      howTo: "Solo de noche. Aplica con algodón o con las manos sobre la piel limpia. Usa protector en el día.",
      ingredients: [
        { name: "Ácido glicólico", icon: "🌙" },
        { name: "Ácido láctico", icon: "🥛" },
        { name: "Cafeína", icon: "☕" },
        { name: "Regaliz", icon: "🌿" },
      ],
      svg: { type: "dropper", glass: "#1d2a5a", liquid: "#24357a", cap: "#f3efe8" },
      stock: 12,
    },
    {
      slug: "hebe-contorno",
      name: "Hebe",
      subtitle: "Contorno de ojos",
      category: "Ojos",
      needs: ["ojeras", "bolsas"],
      price: 69000,
      description:
        "Contorno con cafeína y punta metálica fría que desinflama al instante. Ilumina ojeras y suaviza líneas de expresión.",
      howTo: "Aplica con la punta metálica desde el lagrimal hacia afuera, mañana y noche.",
      ingredients: [
        { name: "Cafeína", icon: "☕" },
        { name: "Péptidos", icon: "✨" },
        { name: "Vitamina K", icon: "🍃" },
        { name: "Ácido hialurónico", icon: "💧" },
      ],
      svg: { type: "tube", glass: "#f6f3ee", liquid: "#f6f3ee", cap: "#b9bcc2" },
      stock: 4,
    },
    {
      slug: "pomelo-vitamina-c",
      name: "Pomelo",
      subtitle: "Sérum vitamina C",
      category: "Sérums",
      needs: ["elasticidad", "antioxidante", "tono"],
      price: 92000,
      description:
        "Vitamina C estabilizada con pomelo y café. Antioxidante diario que mejora la firmeza y da un brillo saludable.",
      howTo: "En la mañana, 2 pulsaciones antes del protector solar.",
      ingredients: [
        { name: "Vitamina C", icon: "🍊" },
        { name: "Pomelo", icon: "🍋" },
        { name: "Café arábica", icon: "☕" },
        { name: "Vitamina E", icon: "✨" },
      ],
      svg: { type: "airless", glass: "#f7f4ef", liquid: "#f7f4ef", cap: "#f7f4ef", accent: "#e9a06b" },
      stock: 16,
    },
    {
      slug: "fotoprotector-mineral",
      name: "Fotoprotector mineral",
      subtitle: "SPF 50+",
      category: "Sol",
      needs: ["sol", "proteccion"],
      price: 98000,
      description:
        "Protección mineral de amplio espectro con acabado invisible. Ligero, sin rastro blanco y amable con pieles sensibles.",
      howTo: "Último paso de la rutina de día. Reaplica cada 2 o 3 horas de exposición.",
      ingredients: [
        { name: "Óxido de zinc", icon: "☀️" },
        { name: "Dióxido de titanio", icon: "◇" },
        { name: "Café verde", icon: "☕" },
        { name: "Niacinamida", icon: "🧪" },
      ],
      svg: { type: "airless", glass: "#ffffff", liquid: "#ffffff", cap: "#ffffff", accent: "#c0b78b", big: true },
      attributes: [{ name: "Acabado", values: ["Natural", "Con color"] }],
      variants: [
        { options: { Acabado: "Natural" }, price: 98000, stock: 20 },
        { options: { Acabado: "Con color" }, price: 104000, stock: 7 },
      ],
    },
    {
      slug: "crema-bronceadora",
      name: "Crema bronceadora",
      subtitle: "Bajo el sol",
      category: "Sol",
      needs: ["bronceado"],
      price: 72000,
      description:
        "Bronceado dorado con aceite de coco y café tostado. Elige la versión rápida para un color inmediato o la duradera para un tono que se queda.",
      howTo: "Aplica de forma uniforme antes de la exposición. Hidrata después del sol.",
      ingredients: [
        { name: "Café tostado", icon: "☕" },
        { name: "Aceite de coco", icon: "🥥" },
        { name: "Zanahoria", icon: "🥕" },
        { name: "Manteca de karité", icon: "🌰" },
      ],
      svg: { type: "jar", glass: "#c98a5e", liquid: "#a8643c", cap: "#e8dcc8" },
      attributes: [
        { name: "Tipo", values: ["Rápido", "Duradero"] },
        { name: "Tamaño", values: ["120 g", "250 g"] },
      ],
      variants: [
        { options: { Tipo: "Rápido", Tamaño: "120 g" }, price: 72000, stock: 10 },
        { options: { Tipo: "Rápido", Tamaño: "250 g" }, price: 118000, stock: 5 },
        { options: { Tipo: "Duradero", Tamaño: "120 g" }, price: 76000, stock: 8 },
        { options: { Tipo: "Duradero", Tamaño: "250 g" }, price: 124000, stock: 3 },
      ],
    },
    {
      slug: "kit-glow-coffee",
      name: "Glow & Coffee",
      subtitle: "Kit ritual completo",
      category: "Kits",
      needs: ["rutina", "regalo"],
      price: 489000,
      comparePrice: 572000,
      description:
        "Tu piel como el mejor café: intensa, radiante y llena de vida. La rutina completa de día y de noche en una caja que se regala sola.",
      howTo:
        "Día: Bruma de rosas, ácido hialurónico, contorno, vitamina C y bloqueador. Noche: tónico nocturno, niacinamida y contorno.",
      ingredients: [
        { name: "8 productos", icon: "🎁" },
        { name: "Rutina día", icon: "☀️" },
        { name: "Rutina noche", icon: "🌙" },
        { name: "Café", icon: "☕" },
      ],
      svg: { type: "box", glass: "#ead7cb", liquid: "#2f4a3a", cap: "#ead7cb" },
      images: ["/assets/img/kit-glow-coffee.jpg"],
      stock: 6,
      featured: true,
    },
  ];

  return P.map((p, i) => {
    const slug = p.slug;
    const base = {
      id: `p_${slug}`,
      active: true,
      featured: !!(p as { featured?: boolean }).featured,
      onShelf: true,
      order: i,
      images: (p as { images?: string[] }).images || [],
      comparePrice: (p as { comparePrice?: number }).comparePrice || null,
      lowStock: 5,
      attributes: (p as { attributes?: unknown[] }).attributes || [],
      variants: [] as LegacyDb["products"][0]["variants"],
      stock: (p as { stock?: number }).stock || 0,
      sold: 12 + i * 3,
      createdAt: daysAgo(60),
    };
    const out = { ...base, ...p } as LegacyDb["products"][0];
    const variants = (p as { variants?: { options: Record<string, string>; price: number; stock: number }[] }).variants || [];
    out.variants = variants.map((v, k) => ({
      id: `v_${slug}_${k}`,
      options: v.options,
      price: v.price,
      stock: v.stock,
      sku: (`TC-${slug.slice(0, 4)}-${k + 1}`).toUpperCase(),
    }));
    out.sku = (`TC-${slug.slice(0, 6)}`).toUpperCase();
    return out;
  });
}

function seedCustomers() {
  const names = [
    ["Valentina Ospina", "Manizales"],
    ["Camila Restrepo", "Pereira"],
    ["Laura Giraldo", "Manizales"],
    ["Mariana López", "Medellín"],
    ["Daniela Cardona", "Bogotá"],
    ["Sara Henao", "Manizales"],
  ];
  const sources = ["Pop-up bienvenida", "Compra web", "Chat Canela", "Instagram", "Tienda física", "Newsletter"];
  return names.map((n, i) => {
    const parts = n[0].split(" ");
    const first = parts[0].toLowerCase();
    const last = (parts[1] || "demo").toLowerCase();
    return {
      id: `c_demo${i}`,
      demo: true,
      name: n[0],
      email: `${first}.${last}@ejemplo.com`,
      phone: `300${String(1000000 + i * 111111).slice(0, 7)}`,
      city: n[1],
      source: sources[i % sources.length],
      tags: i % 4 === 0 ? ["VIP"] : [],
      consent: true,
      createdAt: daysAgo(45 - i * 3),
      lastSeen: daysAgo(i % 9),
      notes: "",
      events: [{ type: "registro", date: daysAgo(45 - i * 3), data: { source: sources[i % sources.length] } }],
    };
  });
}

function seedOrders(products: LegacyDb["products"], customers: ReturnType<typeof seedCustomers>) {
  const orders: LegacyDb["orders"] = [];
  const statuses = ["Entregado", "Entregado", "Enviado", "Pagado", "Pendiente de pago"];
  for (let i = 0; i < 12; i++) {
    const c = customers[i % customers.length];
    const p = products[(i * 3) % products.length];
    const v = p.variants?.[0];
    const items = [
      {
        productId: p.id,
        variantId: v ? v.id : null,
        name: p.name,
        variantLabel: v ? Object.values(v.options).join(" · ") : "",
        price: v ? v.price : p.price,
        qty: 1 + (i % 2),
      },
    ];
    const sub = items.reduce((a, it) => a + it.price * it.qty, 0);
    const ship = sub > 200000 ? 0 : 12000;
    const d = daysAgo(Math.floor(i * 0.85), 9 + (i % 10));
    orders.push({
      id: `o_demo${i}`,
      demo: true,
      number: 1000 + i,
      date: d,
      customerId: c.id,
      customer: {
        name: c.name,
        email: c.email,
        phone: c.phone,
        city: c.city,
        address: `Cra. ${10 + i} # ${20 + i}-${5 + i}`,
      },
      items,
      subtotal: sub,
      discount: 0,
      couponCode: "",
      shipping: ship,
      total: sub + ship,
      status: statuses[i % statuses.length],
      payment: i % 2 ? "Wompi (simulado)" : "Transferencia",
    });
  }
  return orders;
}

export function buildDefaultSnapshot(): LegacyDb {
  const products = seedProducts();
  const customers = seedCustomers();
  const orders = seedOrders(products, customers);
  const visits: { date: string; count: number }[] = [];
  for (let d = 29; d >= 0; d--) {
    const t = new Date();
    t.setDate(t.getDate() - d);
    visits.push({ date: t.toISOString().slice(0, 10), count: 120 + (29 - d) * 6 });
  }

  return {
    meta: { schema: 1, createdAt: now(), version: SITE_VERSION_BASE, versionCounter: 0, demo: true },
    settings: {
      brand: "Tan Canela",
      whatsapp: "573234154472",
      whatsappMessage: "Hola Tan Canela ☀️ quiero saber más de sus productos",
      instagram: "tan_canela",
      email: "hola@tancanela.com",
      address: "Edificio Arcobaleno, Manizales, Caldas",
      hours: "Lunes a sábado · 10:00 a. m. – 7:00 p. m.",
      mapsUrl: "https://maps.google.com/?q=Edificio+Arcobaleno+Manizales",
      shippingFlat: 12000,
      freeShippingFrom: 200000,
      currency: "COP",
      aiEndpoint: "/api/canela",
      emailEndpoint: "/api/admin/email",
    },
    content: {
      hero: {
        eyebrow: "Cosmética natural · Café colombiano",
        title: "Tu piel, como el mejor café",
        subtitle: "Intensa, radiante y llena de vida. Pasa el cursor por la repisa y deja que la luz te muestre cada fórmula.",
        cta: "Explorar la tienda",
      },
      marquee: [
        "92 % materias primas naturales",
        "El café es protagonista",
        "Hecho en Manizales",
        "Registro sanitario INVIMA",
        "Belleza real",
        "Bajo el sol",
      ],
      story: {
        title: "El café, en el centro de todo",
        text: "Nacimos entre montañas cafeteras. Del grano tomamos su energía antioxidante y la llevamos a fórmulas limpias que respetan tu piel y el planeta.",
        steps: [
          { k: "01", t: "El grano", d: "Café de origen colombiano, verde y tostado, elegido por su riqueza en antioxidantes y cafeína." },
          { k: "02", t: "La fórmula", d: "92 % de materias primas naturales, con activos de alto desempeño y registro sanitario." },
          { k: "03", t: "El ritual", d: "Rutinas sencillas de día y de noche, pensadas para la belleza real, sin filtros." },
        ],
        stats: [
          { n: 92, s: "%", l: "materias primas naturales" },
          { n: 6104, s: "", l: "personas en la comunidad" },
          { n: 9, s: "", l: "fórmulas con historia" },
        ],
      },
      bar: {
        title: "Sensorial Bar",
        text: "Una cueva cálida en el corazón de Manizales. Paredes de estuco, luz baja y el aroma del café: ven a probar cada textura antes de llevarla.",
      },
      popup: {
        enabled: true,
        title: "Bienvenida bajo el sol",
        text: "Déjanos tu nombre y correo y recibe un regalo para tu primera compra.",
        couponCode: "BIENVENIDA10",
        delay: 4,
      },
      googleRating: { rating: 4.9, count: 128, url: "https://www.google.com/maps" },
      reviews: [],
      instagram: [
        { id: "ig2", caption: "Glow & Coffee", tone: "#e3cbb8", likes: 538, url: "https://instagram.com/tan_canela", img: "/assets/img/kit-glow-coffee.jpg" },
        { id: "ig3", caption: "Sensorial Bar", tone: "#bfb39b", likes: 327, url: "https://instagram.com/tan_canela", img: "/assets/img/sensorial-bar.jpg" },
      ],
    },
    products,
    attributeLibrary: [
      { name: "Tamaño", values: ["30 ml", "60 ml", "120 ml", "120 g", "250 g"] },
      { name: "Tipo", values: ["Rápido", "Duradero"] },
      { name: "Acabado", values: ["Natural", "Con color"] },
    ],
    stockMoves: [],
    customers,
    orders,
    coupons: [
      {
        id: "cp1",
        code: "BIENVENIDA10",
        type: "percent",
        value: 10,
        minAmount: 0,
        maxUses: 0,
        uses: 14,
        startsAt: "",
        endsAt: "",
        active: true,
        welcome: true,
        onePerCustomer: true,
        note: "Cupón del pop-up de primera visita",
      },
    ],
    discounts: [
      {
        id: "d2",
        name: "Lote sérums ×2",
        type: "percent",
        value: 12,
        scope: "category",
        productIds: [],
        category: "Sérums",
        minQty: 2,
        startsAt: "",
        endsAt: "",
        active: true,
      },
    ],
    campaigns: [],
    versions: [],
    analytics: { visits, events: [] },
  };
}