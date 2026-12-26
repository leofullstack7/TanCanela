import { prisma } from "@/lib/prisma";
import { upsertProductRecord } from "@/lib/tancanela/admin-catalog";
import type { LegacyProduct } from "@/lib/tancanela/legacy-types";
import { requireAdminApi } from "@/lib/server/require-admin-api";
import { noStoreJson } from "@/lib/server/no-store-json";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const products = await prisma.product.findMany({
    include: { images: { orderBy: { sortOrder: "asc" } }, variants: true },
    orderBy: { sortOrder: "asc" },
  });
  return noStoreJson({ products });
}

export async function POST(req: Request) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    const body = (await req.json()) as LegacyProduct;
    if (!body?.id || !body.slug || !body.name) {
      return noStoreJson({ error: "Producto incompleto" }, { status: 400 });
    }
    await upsertProductRecord(body);
    return noStoreJson({ ok: true, id: body.id });
  } catch (e) {
    console.error("[POST /api/admin/products]", e);
    return noStoreJson({ error: "No se pudo guardar el producto" }, { status: 500 });
  }
}
