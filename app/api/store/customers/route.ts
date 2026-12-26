import { upsertStoreCustomer } from "@/lib/tancanela/customers";
import { noStoreJson } from "@/lib/server/no-store-json";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    if (!process.env.DATABASE_URL) {
      return noStoreJson({ error: "Base de datos no configurada" }, { status: 503 });
    }
    const body = (await req.json()) as {
      name?: string;
      email?: string;
      phone?: string;
      city?: string;
      source?: string;
      consent?: boolean;
      eventType?: string;
      eventData?: Record<string, unknown>;
    };
    if (!body.email) return noStoreJson({ error: "Falta el correo" }, { status: 400 });
    const customer = await upsertStoreCustomer({
      name: body.name,
      email: body.email,
      phone: body.phone,
      city: body.city,
      source: body.source,
      consent: body.consent,
      eventType: body.eventType,
      eventData: body.eventData,
    });
    return noStoreJson({ customer });
  } catch (e) {
    console.error("[POST /api/store/customers]", e);
    const msg = e instanceof Error ? e.message : "No se pudo guardar el cliente";
    return noStoreJson({ error: msg }, { status: 400 });
  }
}
