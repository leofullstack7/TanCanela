import { prisma } from "@/lib/prisma";
import { validateCouponRecord } from "@/lib/tancanela/pricing";
import { noStoreJson } from "@/lib/server/no-store-json";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { code?: string; subtotal?: number; email?: string };
    const code = (body.code || "").trim().toUpperCase();
    if (!code) return noStoreJson({ ok: false, msg: "Ese cupón no existe." });

    if (!process.env.DATABASE_URL) {
      return noStoreJson({ ok: false, msg: "Ese cupón no existe." });
    }

    const coupon = await prisma.coupon.findUnique({ where: { code } });
    const previous = coupon
      ? await prisma.order.findMany({
          where: { couponCode: coupon.code },
          select: { couponCode: true, customerEmail: true },
        })
      : [];
    const result = validateCouponRecord(coupon, Number(body.subtotal) || 0, body.email, previous);
    if (!result.ok) return noStoreJson(result);
    return noStoreJson({
      ok: true,
      amount: result.amount,
      freeShipping: result.freeShipping,
      coupon: { code: result.code, type: coupon!.type, value: coupon!.value },
      msg: "Cupón aplicado",
    });
  } catch (e) {
    console.error("[POST /api/store/coupons/validate]", e);
    return noStoreJson({ ok: false, msg: "No se pudo validar el cupón." }, { status: 500 });
  }
}
