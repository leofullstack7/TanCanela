import { prisma } from "@/lib/prisma";
import { upsertProductRecord } from "@/lib/tancanela/admin-catalog";
import type { LegacyProduct } from "@/lib/tancanela/legacy-types";
import { requireAdminApi } from "@/lib/server/require-admin-api";
import { noStoreJson } from "@/lib/server/no-store-json";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const product = await prisma.product.findUnique({
    where: { id: params.id },
    include: { images: { orderBy: { sortOrder: "asc" } }, variants: true },
  });
  if (!product) return noStoreJson({ error: "No encontrado" }, { status: 404 });
  return noStoreJson({ product });
}

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    const body = (await req.json()) as LegacyProduct;
    await upsertProductRecord({ ...body, id: params.id });
    return noStoreJson({ ok: true });
  } catch (e) {
    console.error("[PUT /api/admin/products/:id]", e);
    return noStoreJson({ error: "No se pudo actualizar el producto" }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    await prisma.product.delete({ where: { id: params.id } });
    return noStoreJson({ ok: true });
  } catch (e) {
    console.error("[DELETE /api/admin/products/:id]", e);
    return noStoreJson({ error: "No se pudo eliminar el producto" }, { status: 500 });
  }
}
