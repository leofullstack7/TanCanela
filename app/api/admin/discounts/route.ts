import { prisma } from "@/lib/prisma";
import type { LegacyDiscount } from "@/lib/tancanela/legacy-types";
import { requireAdminApi } from "@/lib/server/require-admin-api";
import { noStoreJson } from "@/lib/server/no-store-json";

export const dynamic = "force-dynamic";

function parseDate(s?: string | null) {
  if (!s || !String(s).trim()) return null;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;
  const discounts = await prisma.discount.findMany();
  return noStoreJson({ discounts });
}

export async function POST(req: Request) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    const d = (await req.json()) as LegacyDiscount;
    const discount = await prisma.discount.upsert({
      where: { id: d.id },
      create: {
        id: d.id,
        name: d.name,
        type: d.type,
        value: d.value,
        scope: d.scope,
        productIds: d.productIds ?? [],
        category: d.category ?? null,
        minQty: d.minQty ?? 1,
        startsAt: parseDate(d.startsAt),
        endsAt: parseDate(d.endsAt),
        active: d.active !== false,
      },
      update: {
        name: d.name,
        type: d.type,
        value: d.value,
        scope: d.scope,
        productIds: d.productIds ?? [],
        category: d.category ?? null,
        minQty: d.minQty ?? 1,
        startsAt: parseDate(d.startsAt),
        endsAt: parseDate(d.endsAt),
        active: d.active !== false,
      },
    });
    return noStoreJson({ discount });
  } catch (e) {
    console.error("[POST /api/admin/discounts]", e);
    return noStoreJson({ error: "No se pudo guardar el descuento" }, { status: 500 });
  }
}
