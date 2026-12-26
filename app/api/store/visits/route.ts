import { trackStoreVisit } from "@/lib/tancanela/customers";
import { noStoreJson } from "@/lib/server/no-store-json";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    if (!process.env.DATABASE_URL) return noStoreJson({ ok: true });
    await trackStoreVisit();
    return noStoreJson({ ok: true });
  } catch (e) {
    console.error("[POST /api/store/visits]", e);
    return noStoreJson({ error: "No se pudo registrar la visita" }, { status: 500 });
  }
}
