import { createStoreOrder, type CreateOrderInput } from "@/lib/tancanela/create-order";
import { sendOrderEmails } from "@/lib/email/order-emails";
import { noStoreJson } from "@/lib/server/no-store-json";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    if (!process.env.DATABASE_URL) {
      return noStoreJson({ error: "Base de datos no configurada" }, { status: 503 });
    }
    const body = (await req.json()) as CreateOrderInput;
    const order = await createStoreOrder(body);
    // Sin await: el pedido ya quedó guardado y la compra no espera al proveedor de correo.
    void sendOrderEmails(order.id).catch((e) => console.error("[email] pedido", order.number, e));
    return noStoreJson({ order });
  } catch (e) {
    console.error("[POST /api/store/orders]", e);
    const msg = e instanceof Error ? e.message : "No se pudo crear el pedido";
    return noStoreJson({ error: msg }, { status: 400 });
  }
}
