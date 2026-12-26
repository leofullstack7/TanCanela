import type { Coupon, Discount, Product, ProductVariant } from "@prisma/client";

export type PricedLine = {
  productId: string;
  variantId: string | null;
  name: string;
  variantLabel: string;
  qty: number;
  base: number;
  unit: number;
  total: number;
  saved: number;
};

function inRange(startsAt?: Date | string | null, endsAt?: Date | string | null): boolean {
  const t = Date.now();
  if (startsAt) {
    const s = new Date(startsAt).getTime();
    if (!Number.isNaN(s) && s > t) return false;
  }
  if (endsAt) {
    const e = new Date(endsAt).getTime();
    if (!Number.isNaN(e) && e + 86400000 < t) return false;
  }
  return true;
}

function discountMatches(
  d: Pick<Discount, "scope" | "productIds" | "category">,
  product: Pick<Product, "id" | "category">,
): boolean {
  return (
    d.scope === "all" ||
    (d.scope === "products" && d.productIds.includes(product.id)) ||
    (d.scope === "category" && d.category === product.category)
  );
}

export function priceCart(
  items: { product: Product & { variants: ProductVariant[] }; variantId?: string | null; qty: number }[],
  discounts: Discount[],
): { lines: PricedLine[]; subtotal: number; saved: number } {
  const active = discounts.filter((d) => d.active && d.value && inRange(d.startsAt, d.endsAt));
  const lines: PricedLine[] = items.map((item) => {
    const variant = item.variantId ? item.product.variants.find((v) => v.id === item.variantId) : null;
    const options = (variant?.options ?? {}) as Record<string, string>;
    return {
      productId: item.product.id,
      variantId: variant?.id ?? null,
      name: item.product.name,
      variantLabel: variant ? Object.values(options).join(" · ") : "",
      qty: item.qty,
      base: variant ? variant.price : item.product.price,
      unit: variant ? variant.price : item.product.price,
      total: 0,
      saved: 0,
    };
  });

  lines.forEach((ln, i) => {
    const product = items[i].product;
    let best: Discount | null = null;
    for (const d of active) {
      if (!discountMatches(d, product)) continue;
      const groupQty = items
        .filter((o) => discountMatches(d, o.product))
        .reduce((a, o) => a + o.qty, 0);
      if ((d.minQty || 1) > groupQty) continue;
      if (!best || d.value > best.value) best = d;
    }
    ln.unit = best
      ? best.type === "percent"
        ? Math.round(ln.base * (1 - best.value / 100))
        : Math.max(0, ln.base - best.value)
      : ln.base;
    ln.total = ln.unit * ln.qty;
    ln.saved = (ln.base - ln.unit) * ln.qty;
  });

  return {
    lines,
    subtotal: lines.reduce((a, l) => a + l.total, 0),
    saved: lines.reduce((a, l) => a + l.saved, 0),
  };
}

export function validateCouponRecord(
  coupon: Coupon | null,
  subtotal: number,
  email: string | undefined,
  previousUses: { couponCode: string | null; customerEmail: string }[],
): { ok: true; amount: number; freeShipping: boolean; code: string } | { ok: false; msg: string } {
  if (!coupon) return { ok: false, msg: "Ese cupón no existe." };
  if (!coupon.active) return { ok: false, msg: "Este cupón no está activo." };
  if (!inRange(coupon.startsAt, coupon.endsAt)) return { ok: false, msg: "Este cupón está fuera de su vigencia." };
  if (coupon.maxUses && coupon.uses >= coupon.maxUses) {
    return { ok: false, msg: "Este cupón ya alcanzó su límite de usos." };
  }
  if (coupon.minAmount && subtotal < coupon.minAmount) {
    return { ok: false, msg: `Compra mínima de $${coupon.minAmount.toLocaleString("es-CO")} para este cupón.` };
  }
  if (coupon.onePerCustomer && email) {
    const used = previousUses.some(
      (o) => o.couponCode === coupon.code && o.customerEmail.toLowerCase() === email.toLowerCase(),
    );
    if (used) return { ok: false, msg: "Ya usaste este cupón anteriormente." };
  }
  const amount =
    coupon.type === "percent"
      ? Math.round((subtotal * coupon.value) / 100)
      : coupon.type === "fixed"
        ? Math.min(subtotal, coupon.value)
        : 0;
  return { ok: true, amount, freeShipping: coupon.type === "shipping", code: coupon.code };
}

export function shippingCost(
  subtotal: number,
  delivery: string | undefined,
  settings: Record<string, unknown>,
  freeShippingCoupon: boolean,
): number {
  if (!subtotal || delivery === "recoger" || freeShippingCoupon) return 0;
  const flat = Number(settings.shippingFlat ?? 12000);
  const freeFrom = Number(settings.freeShippingFrom ?? 200000);
  return subtotal >= freeFrom ? 0 : flat;
}
