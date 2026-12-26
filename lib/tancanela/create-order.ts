import { prisma } from "@/lib/prisma";
import { priceCart, shippingCost, validateCouponRecord } from "@/lib/tancanela/pricing";
import { readSitePayload } from "@/lib/tancanela/site-payload";
import { upsertStoreCustomer } from "@/lib/tancanela/customers";
import type { LegacyOrder } from "@/lib/tancanela/legacy-types";

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`;
}

export type CreateOrderInput = {
  customer: {
    name: string;
    email: string;
    phone?: string;
    city?: string;
    address?: string;
    doc?: string;
    notes?: string;
  };
  items: { productId: string; variantId?: string | null; qty: number }[];
  couponCode?: string;
  delivery?: string;
  payment?: string;
};

export async function createStoreOrder(input: CreateOrderInput): Promise<LegacyOrder> {
  const email = input.customer.email.trim().toLowerCase();
  if (!email.includes("@")) throw new Error("Correo no válido");
  if (!input.items?.length) throw new Error("El carrito está vacío");

  const products = await prisma.product.findMany({
    where: { id: { in: input.items.map((i) => i.productId) }, active: true },
    include: { variants: true },
  });
  const discounts = await prisma.discount.findMany();
  const site = await readSitePayload();

  const pricedItems = input.items.map((it) => {
    const product = products.find((p) => p.id === it.productId);
    if (!product) throw new Error("Hay un producto que ya no está disponible");
    const qty = Math.max(1, Math.floor(Number(it.qty) || 0));
    if (product.variants.length) {
      const variant = product.variants.find((v) => v.id === it.variantId);
      if (!variant) throw new Error(`Elige una presentación de ${product.name}`);
      if (variant.stock < qty) throw new Error(`No hay suficiente stock de ${product.name}`);
    } else if (product.stock < qty) {
      throw new Error(`No hay suficiente stock de ${product.name}`);
    }
    return { product, variantId: it.variantId ?? null, qty };
  });

  const priced = priceCart(pricedItems, discounts);
  let couponAmount = 0;
  let freeShip = false;
  let couponCode = "";
  if (input.couponCode?.trim()) {
    const coupon = await prisma.coupon.findUnique({ where: { code: input.couponCode.trim().toUpperCase() } });
    const previous = await prisma.order.findMany({
      where: { couponCode: coupon?.code ?? "__none__" },
      select: { couponCode: true, customerEmail: true },
    });
    const checked = validateCouponRecord(coupon, priced.subtotal, email, previous);
    if (!checked.ok) throw new Error(checked.msg);
    couponAmount = checked.amount;
    freeShip = checked.freeShipping;
    couponCode = checked.code;
  }

  const shipping = shippingCost(priced.subtotal, input.delivery, site.settings, freeShip);
  const total = Math.max(0, priced.subtotal - couponAmount + shipping);
  const pay = input.payment || "Transferencia";
  const paidDemo = pay === "Pasarela en línea" || pay === "Pasarela (demo)";

  const customer = await upsertStoreCustomer({
    name: input.customer.name,
    email,
    phone: input.customer.phone,
    city: input.customer.city,
    source: "Compra web",
  });

  const last = await prisma.order.aggregate({ _max: { number: true } });
  const number = (last._max.number ?? 1000) + 1;
  const orderId = uid("o");
  const now = new Date();

  await prisma.$transaction(async (tx) => {
    for (const line of priced.lines) {
      const product = pricedItems.find((p) => p.product.id === line.productId)!.product;
      if (line.variantId) {
        const updated = await tx.productVariant.updateMany({
          where: { id: line.variantId, stock: { gte: line.qty } },
          data: { stock: { decrement: line.qty } },
        });
        if (!updated.count) throw new Error(`No hay suficiente stock de ${product.name}`);
      } else {
        const updated = await tx.product.updateMany({
          where: { id: product.id, stock: { gte: line.qty } },
          data: { stock: { decrement: line.qty }, sold: { increment: line.qty } },
        });
        if (!updated.count) throw new Error(`No hay suficiente stock de ${product.name}`);
      }
      if (line.variantId) {
        await tx.product.update({
          where: { id: product.id },
          data: { sold: { increment: line.qty } },
        });
      }
      await tx.stockMove.create({
        data: {
          id: uid("mv"),
          productId: product.id,
          variantId: line.variantId,
          qty: -line.qty,
          reason: `Venta pedido #${number}`,
          date: now,
        },
      });
    }

    if (couponCode) {
      await tx.coupon.update({
        where: { code: couponCode },
        data: { uses: { increment: 1 } },
      });
    }

    await tx.order.create({
      data: {
        id: orderId,
        number,
        reference: `TC-${number}`,
        status: paidDemo ? "PAID" : "PENDING_PAYMENT",
        paymentStatus: paidDemo ? "APPROVED" : "PENDING",
        paymentProvider: paidDemo ? "demo" : pay,
        subtotal: priced.subtotal,
        discount: couponAmount,
        shipping,
        total,
        couponCode: couponCode || null,
        customerEmail: email,
        customerName: input.customer.name,
        customerPhone: input.customer.phone ?? null,
        customerCity: input.customer.city ?? null,
        shippingAddress: {
          address: input.customer.address ?? "",
          notes: input.customer.notes ?? "",
          doc: input.customer.doc ?? "",
          delivery: input.delivery ?? "envio",
        },
        paymentMethod: paidDemo ? "Pasarela (demo)" : pay,
        customerId: customer.id,
        items: {
          create: priced.lines.map((line, idx) => ({
            id: `${orderId}_li_${idx}`,
            productId: line.productId,
            variantId: line.variantId,
            name: line.name,
            variantLabel: line.variantLabel,
            unitPrice: line.unit,
            quantity: line.qty,
            lineTotal: line.total,
          })),
        },
      },
    });

    await tx.customer.update({
      where: { id: customer.id },
      data: {
        lastSeen: now,
        events: { create: { type: "compra", date: now, data: { order: number, total } } },
      },
    });
  });

  return {
    id: orderId,
    number,
    date: now.toISOString(),
    customerId: customer.id,
    customer: {
      name: input.customer.name,
      email,
      phone: input.customer.phone,
      city: input.customer.city,
      address: input.customer.address,
    },
    items: priced.lines.map((line) => ({
      productId: line.productId,
      variantId: line.variantId,
      name: line.name,
      variantLabel: line.variantLabel,
      price: line.unit,
      qty: line.qty,
    })),
    subtotal: priced.subtotal,
    discount: couponAmount,
    couponCode,
    shipping,
    total,
    status: paidDemo ? "Pagado" : "Pendiente de pago",
    payment: paidDemo ? "Pasarela (demo)" : pay,
  };
}
