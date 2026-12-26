import { lookupStoreCustomer } from "@/lib/tancanela/customers";
import { noStoreJson } from "@/lib/server/no-store-json";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    if (!process.env.DATABASE_URL) return noStoreJson({ customer: null });
    const body = (await req.json()) as { email?: string };
    if (!body.email) return noStoreJson({ customer: null });
    const customer = await lookupStoreCustomer(body.email);
    return noStoreJson({ customer });
  } catch (e) {
    console.error("[POST /api/store/customers/lookup]", e);
    return noStoreJson({ customer: null });
  }
}
