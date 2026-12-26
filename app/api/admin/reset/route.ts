import { importLegacySnapshot } from "@/lib/tancanela/import-legacy-snapshot";
import { buildDefaultSnapshot } from "@/lib/tancanela/seed-default";
import { requireAdminApi } from "@/lib/server/require-admin-api";
import { noStoreJson } from "@/lib/server/no-store-json";

export const dynamic = "force-dynamic";

export async function POST() {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    await importLegacySnapshot(buildDefaultSnapshot());
    return noStoreJson({ ok: true });
  } catch (e) {
    console.error("[POST /api/admin/reset]", e);
    return noStoreJson({ error: "No se pudo restablecer" }, { status: 500 });
  }
}
