import { noStoreJson } from "@/lib/server/no-store-json";

export async function GET() {
  const db = !!process.env.DATABASE_URL;
  return noStoreJson({
    ok: true,
    service: "tancanela-web",
    database: db ? "configured" : "missing",
    timestamp: new Date().toISOString(),
  });
}