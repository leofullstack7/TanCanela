import { buildPublicSnapshot } from "@/lib/tancanela/public-snapshot";
import { noStoreJson } from "@/lib/server/no-store-json";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = await buildPublicSnapshot();
    return noStoreJson(db);
  } catch (e) {
    console.error("[GET /api/store/bootstrap]", e);
    return noStoreJson({ error: "No se pudo cargar la tienda" }, { status: 500 });
  }
}
