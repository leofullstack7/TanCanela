import { createStoreOrder, type CreateOrderInput } from "@/lib/tancanela/create-order";
import { noStoreJson } from "@/lib/server/no-store-json";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    if (!process.env.DATABASE_URL) {
      return noStoreJson({ error: "Base de datos no configurada" }, { status: 503 });
    }
    const body = (await req.json()) as CreateOrderInput;
    const order = await createStoreOrder(body);
    return noStoreJson({ order });
  } catch (e) {
    console.error("[POST /api/store/orders]", e);
    const msg = e instanceof Error ? e.message : "No se pudo crear el pedido";
    return noStoreJson({ error: msg }, { status: 400 });
  }
}
