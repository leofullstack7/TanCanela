import { buildLegacyDb } from "@/lib/tancanela/build-legacy-db";
import { requireAdminApi } from "@/lib/server/require-admin-api";
import { noStoreJson } from "@/lib/server/no-store-json";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    const db = await buildLegacyDb();
    return noStoreJson(db);
  } catch (e) {
    console.error("[GET /api/admin/bootstrap]", e);
    return noStoreJson({ error: "No se pudo cargar el panel" }, { status: 500 });
  }
}
