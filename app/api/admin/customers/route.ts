import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/server/require-admin-api";
import { noStoreJson } from "@/lib/server/no-store-json";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const customers = await prisma.customer.findMany({
    include: { events: { orderBy: { date: "desc" } } },
    orderBy: { createdAt: "desc" },
  });
  return noStoreJson({ customers });
}
