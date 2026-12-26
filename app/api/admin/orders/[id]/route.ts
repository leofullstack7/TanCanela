import { prisma } from "@/lib/prisma";
import { mapLegacyOrderStatus } from "@/lib/tancanela/admin-catalog";
import { requireAdminApi } from "@/lib/server/require-admin-api";
import { noStoreJson } from "@/lib/server/no-store-json";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    const body = (await req.json()) as { status?: string };
    if (!body.status) return noStoreJson({ error: "Falta el estado" }, { status: 400 });

    const order = await prisma.order.findUnique({
      where: { id: params.id },
      include: { items: true },
    });
    if (!order) return noStoreJson({ error: "Pedido no encontrado" }, { status: 404 });

    const next = mapLegacyOrderStatus(body.status);
    const cancelling = next === "CANCELLED" && order.status !== "CANCELLED";

    await prisma.$transaction(async (tx) => {
      if (cancelling) {
        for (const item of order.items) {
          if (!item.productId) continue;
          if (item.variantId) {
            await tx.productVariant.update({
              where: { id: item.variantId },
              data: { stock: { increment: item.quantity } },
            });
          } else {
            await tx.product.update({
              where: { id: item.productId },
              data: { stock: { increment: item.quantity } },
            });
          }
          await tx.stockMove.create({
            data: {
              id: `mv_${Date.now().toString(36)}_${item.id.slice(-4)}`,
              productId: item.productId,
              variantId: item.variantId,
              qty: item.quantity,
              reason: `Cancelación pedido #${order.number}`,
              date: new Date(),
            },
          });
        }
      }
      await tx.order.update({
        where: { id: order.id },
        data: {
          status: next,
          paymentStatus: next === "PAID" ? "APPROVED" : next === "CANCELLED" ? "DECLINED" : order.paymentStatus,
        },
      });
    });

    return noStoreJson({ ok: true });
  } catch (e) {
    console.error("[PATCH /api/admin/orders/:id]", e);
    return noStoreJson({ error: "No se pudo actualizar el pedido" }, { status: 500 });
  }
}
