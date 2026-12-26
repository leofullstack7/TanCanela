import { prisma } from "@/lib/prisma";
import type { LegacyCoupon } from "@/lib/tancanela/legacy-types";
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
  const coupons = await prisma.coupon.findMany({ orderBy: { code: "asc" } });
  return noStoreJson({ coupons });
}

export async function POST(req: Request) {
  const denied = await requireAdminApi();
  if (denied) return denied;
  try {
    const cp = (await req.json()) as LegacyCoupon;
    const coupon = await prisma.coupon.upsert({
      where: { id: cp.id },
      create: {
        id: cp.id,
        code: cp.code.toUpperCase(),
        type: cp.type,
        value: cp.value,
        minAmount: cp.minAmount ?? null,
        maxUses: cp.maxUses ?? null,
        uses: cp.uses ?? 0,
        startsAt: parseDate(cp.startsAt),
        endsAt: parseDate(cp.endsAt),
        active: cp.active !== false,
        welcome: !!cp.welcome,
        onePerCustomer: !!cp.onePerCustomer,
        note: cp.note ?? null,
      },
      update: {
        code: cp.code.toUpperCase(),
        type: cp.type,
        value: cp.value,
        minAmount: cp.minAmount ?? null,
        maxUses: cp.maxUses ?? null,
        uses: cp.uses ?? 0,
        startsAt: parseDate(cp.startsAt),
        endsAt: parseDate(cp.endsAt),
        active: cp.active !== false,
        welcome: !!cp.welcome,
        onePerCustomer: !!cp.onePerCustomer,
        note: cp.note ?? null,
      },
    });
    return noStoreJson({ coupon });
  } catch (e) {
    console.error("[POST /api/admin/coupons]", e);
    return noStoreJson({ error: "No se pudo guardar el cupón" }, { status: 500 });
  }
}
