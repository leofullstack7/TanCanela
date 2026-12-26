import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/server/require-admin-api";
import { noStoreJson } from "@/lib/server/no-store-json";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    const body = (await req.json()) as {
      productId?: string;
      variantId?: string | null;
      qty?: number;
      reason?: string;
    };
    if (!body.productId || !body.qty) return noStoreJson({ error: "Ajuste incompleto" }, { status: 400 });
    const qty = Math.trunc(body.qty);
    if (body.variantId) {
      const variant = await prisma.productVariant.findUnique({ where: { id: body.variantId } });
      if (!variant) return noStoreJson({ error: "Variante no encontrada" }, { status: 404 });
      await prisma.productVariant.update({
        where: { id: body.variantId },
        data: { stock: Math.max(0, variant.stock + qty) },
      });
    } else {
      const product = await prisma.product.findUnique({ where: { id: body.productId } });
      if (!product) return noStoreJson({ error: "Producto no encontrado" }, { status: 404 });
      await prisma.product.update({
        where: { id: body.productId },
        data: { stock: Math.max(0, product.stock + qty) },
      });
    }
    await prisma.stockMove.create({
      data: {
        id: `mv_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`,
        productId: body.productId,
        variantId: body.variantId ?? null,
        qty,
        reason: body.reason || "Ajuste",
        date: new Date(),
      },
    });
    return noStoreJson({ ok: true });
  } catch (e) {
    console.error("[POST /api/admin/stock]", e);
    return noStoreJson({ error: "No se pudo ajustar el stock" }, { status: 500 });
  }
}
