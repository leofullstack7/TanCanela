import { prisma } from "@/lib/prisma";
import { readSitePayload } from "@/lib/tancanela/site-payload";
import { noStoreJson } from "@/lib/server/no-store-json";

export const dynamic = "force-dynamic";

const hits = new Map<string, { n: number; t: number }>();

function limited(ip: string) {
  const now = Date.now();
  const cur = hits.get(ip);
  if (!cur || now - cur.t > 60_000) {
    hits.set(ip, { n: 1, t: now });
    return false;
  }
  cur.n += 1;
  return cur.n > 20;
}

function localReply(message: string, catalog: string, settings: Record<string, unknown>) {
  const n = message.toLowerCase();
  if (/envio|envían|domicilio|llega/.test(n)) {
    return `Enviamos a toda Colombia. El envío cuesta $${Number(settings.shippingFlat ?? 12000).toLocaleString("es-CO")} y es gratis desde $${Number(settings.freeShippingFrom ?? 200000).toLocaleString("es-CO")}.`;
  }
  if (/pago|pagar|tarjeta|nequi|pse/.test(n)) {
    return "Puedes pagar en el checkout por transferencia, en tienda si recoges, o con la pasarela en línea cuando esté activa.";
  }
  if (/donde|direccion|horario|tienda|sensorial/.test(n)) {
    return `Estamos en ${settings.address ?? "Manizales"}. Horario: ${settings.hours ?? "consulta por WhatsApp"}.`;
  }
  return `Puedo orientarte con rutinas, productos, envíos y pagos. Catálogo actual: ${catalog}. Esto es orientación cosmética y no reemplaza una valoración dermatológica.`;
}

export async function POST(req: Request) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    if (limited(ip)) return noStoreJson({ reply: "Dame un momento y vuelve a preguntarme ☀" }, { status: 429 });

    const body = (await req.json()) as { message?: string };
    const message = (body.message || "").trim().slice(0, 800);
    if (!message) return noStoreJson({ reply: "¿En qué te ayudo?" });

    const site = process.env.DATABASE_URL ? await readSitePayload() : { settings: {}, content: {} };
    const products = process.env.DATABASE_URL
      ? await prisma.product.findMany({
          where: { active: true },
          select: { name: true, subtitle: true, category: true, price: true, description: true },
          orderBy: { sortOrder: "asc" },
        })
      : [];
    const catalog = products.map((p) => `${p.name} (${p.category}, $${p.price})`).join("; ");

    const key = process.env.OPENAI_API_KEY;
    if (!key) {
      return noStoreJson({
        reply: localReply(message, catalog || "sérums, brumas, kits y protección solar", site.settings),
        mode: "local",
      });
    }

    const system = [
      "Eres Canela, asesora de Tan Canela, cosmética natural colombiana con café, en Manizales.",
      "Responde en español, cálida y breve. No hagas promesas médicas.",
      "Incluye que es orientación cosmética y no reemplaza valoración dermatológica cuando hables de piel o contraindicaciones.",
      `Tienda: ${JSON.stringify(site.settings)}`,
      `Productos: ${JSON.stringify(products)}`,
    ].join("\n");

    const ai = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        temperature: 0.5,
        max_tokens: 280,
        messages: [
          { role: "system", content: system },
          { role: "user", content: message },
        ],
      }),
    });

    if (!ai.ok) {
      console.error("[canela] openai", ai.status, await ai.text());
      return noStoreJson({
        reply: localReply(message, catalog, site.settings),
        mode: "local",
      });
    }
    const json = (await ai.json()) as { choices?: { message?: { content?: string } }[] };
    const reply = json.choices?.[0]?.message?.content?.trim() || localReply(message, catalog, site.settings);
    return noStoreJson({ reply, mode: "openai" });
  } catch (e) {
    console.error("[POST /api/canela]", e);
    return noStoreJson({ reply: "Tuve un problema de conexión. ¿Te comunico con una asesora?" }, { status: 500 });
  }
}
