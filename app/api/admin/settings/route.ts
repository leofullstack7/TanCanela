import { patchSitePayload, publicSettings, readSitePayload } from "@/lib/tancanela/site-payload";
import { requireAdminApi } from "@/lib/server/require-admin-api";
import { noStoreJson } from "@/lib/server/no-store-json";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const site = await readSitePayload();
  return noStoreJson({ settings: site.settings, content: site.content, meta: site.meta });
}

export async function PUT(req: Request) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    const body = (await req.json()) as { settings?: Record<string, unknown>; content?: Record<string, unknown> };
    const current = await readSitePayload();
    const settings = { ...(body.settings ?? current.settings) };
    delete settings.adminPin;
    await patchSitePayload({
      settings,
      content: body.content ?? current.content,
    });
    return noStoreJson({ ok: true, settings: publicSettings(settings) });
  } catch (e) {
    console.error("[PUT /api/admin/settings]", e);
    return noStoreJson({ error: "No se pudo guardar" }, { status: 500 });
  }
}
