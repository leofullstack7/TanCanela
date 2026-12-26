import { importLegacySnapshot } from "@/lib/tancanela/import-legacy-snapshot";
import type { LegacyDb } from "@/lib/tancanela/legacy-types";
import { requireAdminApi } from "@/lib/server/require-admin-api";
import { noStoreJson } from "@/lib/server/no-store-json";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    const body = (await req.json()) as LegacyDb;
    if (!body?.meta || !Array.isArray(body.products)) {
      return noStoreJson({ error: "Respaldo no válido" }, { status: 400 });
    }
    if (body.settings) delete (body.settings as Record<string, unknown>).adminPin;
    await importLegacySnapshot(body);
    return noStoreJson({ ok: true });
  } catch (e) {
    console.error("[POST /api/admin/import]", e);
    return noStoreJson({ error: "No se pudo importar el respaldo" }, { status: 500 });
  }
}
