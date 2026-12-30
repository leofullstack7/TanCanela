import { readStoreEmailData, sampleOrder } from "@/lib/email/order-emails";
import { renderCustomerOrderEmail, renderStoreOrderEmail } from "@/lib/email/order-templates";
import { sendEmail } from "@/lib/email/send";
import { requireAdminApi } from "@/lib/server/require-admin-api";
import { noStoreJson } from "@/lib/server/no-store-json";

export const dynamic = "force-dynamic";

/** Envía los dos correos de pedido, con datos de muestra, al correo de avisos de la tienda. */
export async function POST() {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    const { store, notifyEmail } = await readStoreEmailData();
    if (!notifyEmail) return noStoreJson({ error: "Falta el correo que recibe los pedidos" }, { status: 400 });
    const order = await sampleOrder(notifyEmail);
    for (const mail of [renderCustomerOrderEmail(order, store), renderStoreOrderEmail(order, store)]) {
      const result = await sendEmail({ to: notifyEmail, ...mail, subject: `[Prueba] ${mail.subject}` });
      if (!result.ok) return noStoreJson({ error: result.error }, { status: 502 });
    }
    return noStoreJson({ ok: true, to: notifyEmail });
  } catch (e) {
    console.error("[POST /api/admin/email/test]", e);
    return noStoreJson({ error: "No se pudo enviar la prueba" }, { status: 500 });
  }
}
