import { storeImageFromDataUrl } from "@/lib/media/store-image";
import { requireAdminApi } from "@/lib/server/require-admin-api";
import { noStoreJson } from "@/lib/server/no-store-json";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    const body = (await req.json()) as { dataUrl?: string };
    if (!body.dataUrl) return noStoreJson({ error: "Falta la imagen" }, { status: 400 });
    const url = await storeImageFromDataUrl(body.dataUrl);
    return noStoreJson({ url });
  } catch (e) {
    console.error("[POST /api/admin/images]", e);
    const msg = e instanceof Error ? e.message : "No se pudo guardar la imagen";
    return noStoreJson({ error: msg }, { status: 400 });
  }
}
