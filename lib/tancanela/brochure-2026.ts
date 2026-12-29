/**
 * Datos oficiales tomados de Brochure2026.pdf (páginas 5, 6, 8, 10, 11 y 12).
 * Lo que el brochure no trae (tipo de piel, frecuencia, precauciones) queda vacío.
 */
import type { ProductPageData } from "@/lib/tancanela/product-page";

export type BrochureProduct = {
  id: string;
  name: string;
  subtitle: string;
  needs: string[];
  description: string;
  /** Solo se conserva una indicación previa cuando protege a quien usa el producto. */
  howTo: string;
  ingredients: { name: string; icon: string }[];
  page: ProductPageData;
  sizes: { label: string; price: number }[];
  /** Presentación a la que se asigna el inventario que ya existía. */
  stockSize: string;
  /** Si ya había variaciones, de cuál hereda el inventario cada presentación nueva. */
  stockFrom?: Record<string, string>;
  /** La primera es la principal. */
  photos: { file: string; alt: string }[];
};

const ing = (icon: string, ...names: string[]) => names.map((name) => ({ name, icon }));

export const BROCHURE_2026: BrochureProduct[] = [
  {
    id: "p_bruma-rosas",
    name: "Bruma Rosas",
    subtitle: "Bruma facial multipropósito",
    needs: ["frescura", "hidratacion"],
    description:
      "Bruma Rosas acondiciona, hidrata, refresca, regula el pH y nutre la piel. Prepara la piel para recibir con mayor eficacia los demás productos.",
    howTo: "",
    ingredients: ing("🌿", "Colágeno", "Elastina", "Caléndula", "Menta", "Miel", "Niacinamida", "Pantenol", "Pepino", "Rosas"),
    page: {
      short: "Bruma facial multipropósito que hidrata, refresca y prepara la piel.",
      benefits: ["Acondiciona e hidrata", "Refresca y nutre la piel", "Regula el pH", "Prepara la piel para los siguientes productos"],
      style: "arco",
    },
    sizes: [
      { label: "45 ml", price: 20000 },
      { label: "125 g", price: 50000 },
    ],
    stockSize: "125 g",
    stockFrom: { "45 ml": "60 ml", "125 g": "120 ml" },
    photos: [
      { file: "tancanela-bruma-rosas-125g-piedra", alt: "Bruma multipropósito Rosas Tan Canela de 125 g sobre una piedra con pétalos y hojas" },
      { file: "tancanela-bruma-rosas-atomizador-detalle", alt: "Detalle del atomizador de la Bruma Rosas Tan Canela liberando una nube fina" },
    ],
  },
  {
    id: "p_acido-hialuronico",
    name: "Ácido Hialurónico",
    subtitle: "Encapsulado",
    needs: ["hidratacion", "lineas"],
    description:
      "Perlas de ácido hialurónico encapsuladas en una matriz vegetal que asegura una liberación prolongada. Su capacidad de retener hasta 1000 veces su peso en agua rellena arrugas y líneas, y su origen vegetal facilita la absorción en profundidad. Formulado con extractos derivados del café.",
    howTo: "",
    ingredients: ing("💧", "Ácido hialurónico vegetal", "Ácido ascórbico", "Niacinamida"),
    page: {
      short: "Perlas de ácido hialurónico de origen vegetal con liberación prolongada.",
      benefits: ["Liberación prolongada de ácido hialurónico", "Retiene hasta 1000 veces su peso en agua", "Rellena arrugas y líneas", "Absorción en profundidad"],
      style: "sereno",
    },
    sizes: [{ label: "30 ml", price: 88000 }],
    stockSize: "30 ml",
    photos: [
      { file: "tancanela-acido-hialuronico-encapsulado-30ml-agua", alt: "Ácido Hialurónico Encapsulado Tan Canela de 30 ml sobre agua cristalina" },
      { file: "tancanela-acido-hialuronico-encapsulado-piscina", alt: "Ácido Hialurónico Encapsulado Tan Canela junto a una piscina en miniatura" },
    ],
  },
  {
    id: "p_niacinamida",
    name: "Niacinamida",
    subtitle: "Sérum facial con pétalos de rosas",
    needs: ["poros", "grasa"],
    description:
      "Infusionada con pétalos de rosas, mejora el aspecto de los poros, seborregula, mejora la barrera cutánea, calma y alivia irritaciones y aporta luminosidad. Formulada con extractos derivados del café.",
    howTo: "",
    ingredients: ing("🌹", "Niacinamida", "Ácido hialurónico", "Ceramidas", "Propanediol"),
    page: {
      short: "Sérum con pétalos de rosas que mejora el aspecto de los poros y aporta luminosidad.",
      benefits: ["Mejora el aspecto de los poros", "Seborregula", "Mejora la barrera cutánea", "Calma y alivia irritaciones", "Aporta luminosidad"],
      style: "arco",
    },
    sizes: [{ label: "30 ml", price: 88000 }],
    stockSize: "30 ml",
    photos: [
      { file: "tancanela-serum-niacinamida-30ml-telas", alt: "Sérum facial Niacinamida Tan Canela de 30 ml con pétalos de rosa entre telas claras" },
      { file: "tancanela-serum-niacinamida-aplicacion-en-piel", alt: "Aplicación del sérum Niacinamida Tan Canela sobre la mejilla" },
    ],
  },
  {
    id: "p_aurora-boreal",
    name: "Aurora Boreal",
    subtitle: "Tónico iluminador aclarante",
    needs: ["manchas", "tono"],
    description:
      "Atenúa granos y manchas aportando luminosidad y mayor uniformidad en el tono de la piel, mejorando notablemente la textura.",
    howTo: "Solo de noche. Aplica con algodón o con las manos sobre la piel limpia. Usa protector solar en el día.",
    ingredients: ing("🌙", "Ácido glicólico", "Ácido láctico", "Ácido salicílico", "Retinoides"),
    page: {
      short: "Tónico iluminador aclarante que atenúa granos y manchas.",
      benefits: ["Atenúa granos y manchas", "Aporta luminosidad", "Tono más uniforme", "Mejora la textura de la piel"],
      style: "editorial",
    },
    sizes: [
      { label: "30 ml", price: 78000 },
      { label: "50 ml", price: 98000 },
    ],
    stockSize: "30 ml",
    photos: [
      { file: "tancanela-tonico-aurora-boreal-30ml-satin", alt: "Tónico iluminador Aurora Boreal Tan Canela de 30 ml sobre tela satinada" },
    ],
  },
  {
    id: "p_pomelo-vitamina-c",
    name: "Pomelo",
    subtitle: "Sérum antioxidante vitamina C",
    needs: ["elasticidad", "antioxidante"],
    description:
      "Promueve la producción de colágeno y elastina, posee efecto tensor, mejora la elasticidad y cicatrización de la piel, protege ante radicales libres y combate el fotoenvejecimiento.",
    howTo: "",
    ingredients: ing("🍊", "Aceite de sacha inchi", "Aloe vera", "Perejil", "Cúrcuma", "Café", "Vitamina B3", "Vitamina C"),
    page: {
      short: "Sérum con vitamina C que protege ante radicales libres y mejora la elasticidad.",
      benefits: ["Promueve colágeno y elastina", "Efecto tensor", "Mejora la elasticidad y cicatrización", "Protege ante radicales libres", "Combate el fotoenvejecimiento"],
      style: "editorial",
    },
    sizes: [
      { label: "30 ml", price: 78000 },
      { label: "50 ml", price: 98000 },
    ],
    stockSize: "50 ml",
    photos: [
      { file: "tancanela-pomelo-vitamina-c-aplicacion-en-piel", alt: "Sérum Pomelo vitamina C Tan Canela de 50 ml sostenido en la mano durante su aplicación" },
      { file: "tancanela-pomelo-vitamina-c-50ml-arco", alt: "Sérum Pomelo vitamina C Tan Canela frente a un arco de piedra y cristal ámbar" },
      { file: "tancanela-pomelo-vitamina-c-perspectiva-ambar", alt: "Perspectiva lateral del sérum Pomelo Tan Canela con reflejos dorados" },
    ],
  },
];
