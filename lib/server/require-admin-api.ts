import { auth } from "@/auth";
import { noStoreJson } from "@/lib/server/no-store-json";

export async function requireAdminApi() {
  const session = await auth();
  if (!session?.user) return noStoreJson({ error: "No autorizado" }, { status: 401 });
  if (session.user.role !== "ADMIN") return noStoreJson({ error: "Prohibido" }, { status: 403 });
  return null;
}