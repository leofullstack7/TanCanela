import { buildLegacyDb } from "@/lib/tancanela/build-legacy-db";
import { noStoreJson } from "@/lib/server/no-store-json";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = await buildLegacyDb();
    const products = db.products.filter((p) => p.active);
    return noStoreJson({ products, totalCount: products.length });
  } catch (e) {
    console.error("[GET /api/store/catalog]", e);
    return noStoreJson({ error: "Error al cargar catálogo" }, { status: 500 });
  }
}