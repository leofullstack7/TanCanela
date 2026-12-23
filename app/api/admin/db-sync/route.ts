import { importLegacySnapshot } from "@/lib/tancanela/import-legacy-snapshot";
import type { LegacyDb } from "@/lib/tancanela/legacy-types";
import { requireAdminApi } from "@/lib/server/require-admin-api";
import { noStoreJson } from "@/lib/server/no-store-json";

/** Puente temporal: el panel legacy persiste el snapshot completo (como localStorage). */
export async function PUT(req: Request) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const body = (await req.json()) as LegacyDb;
    if (!body?.meta || !Array.isArray(body.products)) {
      return noStoreJson({ error: "Snapshot no válido" }, { status: 400 });
    }
    delete (body.settings as Record<string, unknown>).adminPin;
    await importLegacySnapshot(body);
    return noStoreJson({ ok: true });
  } catch (e) {
    console.error("[PUT /api/admin/db-sync]", e);
    return noStoreJson({ error: "No se pudo guardar" }, { status: 500 });
  }
}