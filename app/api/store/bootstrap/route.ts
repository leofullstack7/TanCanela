import { buildLegacyDb } from "@/lib/tancanela/build-legacy-db";
import { buildDefaultSnapshot } from "@/lib/tancanela/seed-default";
import { noStoreJson } from "@/lib/server/no-store-json";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    if (!process.env.DATABASE_URL) {
      return noStoreJson(buildDefaultSnapshot());
    }
    const db = await buildLegacyDb();
    return noStoreJson(db);
  } catch (e) {
    console.error("[GET /api/store/bootstrap]", e);
    return noStoreJson({ error: "No se pudo cargar la tienda" }, { status: 500 });
  }
}