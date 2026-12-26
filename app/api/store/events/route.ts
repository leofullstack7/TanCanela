import { trackStoreEvent } from "@/lib/tancanela/customers";
import { noStoreJson } from "@/lib/server/no-store-json";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    if (!process.env.DATABASE_URL) return noStoreJson({ ok: true });
    const body = (await req.json()) as { type?: string; data?: Record<string, unknown>; email?: string };
    if (!body.type) return noStoreJson({ error: "Falta el tipo" }, { status: 400 });
    await trackStoreEvent({ type: body.type, data: body.data, email: body.email });
    return noStoreJson({ ok: true });
  } catch (e) {
    console.error("[POST /api/store/events]", e);
    return noStoreJson({ error: "No se pudo registrar el evento" }, { status: 500 });
  }
}
