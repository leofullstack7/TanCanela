import { prisma } from "@/lib/prisma";
import type { LegacyDb, LegacyOrder } from "@/lib/tancanela/legacy-types";

/** Ensambla el JSON legacy desde PostgreSQL para el adaptador del frontend. */
export async function buildLegacyDb(): Promise<LegacyDb> {
  const [products, attributeLibrary, stockMoves, customers, orders, coupons, discounts, site, visits] =
    await Promise.all([
      prisma.product.findMany({
        include: { images: { orderBy: { sortOrder: "asc" } }, variants: true },
        orderBy: { sortOrder: "asc" },
      }),
      prisma.attributeLibraryEntry.findMany(),
      prisma.stockMove.findMany({ orderBy: { date: "desc" }, take: 400 }),
      prisma.customer.findMany({ include: { events: { orderBy: { date: "desc" } } } }),
      prisma.order.findMany({ include: { items: true }, orderBy: { createdAt: "desc" } }),
      prisma.coupon.findMany(),
      prisma.discount.findMany(),
      prisma.siteSettings.findUnique({ where: { id: 1 } }),
      prisma.dailyVisit.findMany({ orderBy: { date: "asc" } }),
    ]);

  const siteData = (site?.data ?? {}) as Record<string, unknown>;
  const meta = (siteData.meta as LegacyDb["meta"]) ?? {
    schema: 1,
    createdAt: new Date().toISOString(),
    version: "1.0.0",
    versionCounter: 0,
    demo: false,
  };
  const settings = (siteData.settings as Record<string, unknown>) ?? {};
  const content = (siteData.content as Record<string, unknown>) ?? {};
  const campaigns = (siteData.campaigns as unknown[]) ?? [];
  const versions = (siteData.versions as LegacyDb["versions"]) ?? [];
  const analyticsEvents = (siteData.analyticsEvents as unknown[]) ?? [];

  const legacyOrders: LegacyOrder[] = orders.map((o) => ({
    id: o.id,
    demo: o.demo,
    number: o.number,
    date: o.createdAt.toISOString(),
    customerId: o.customerId ?? undefined,
    customer: {
      name: o.customerName,
      email: o.customerEmail,
      phone: o.customerPhone ?? undefined,
      city: o.customerCity ?? undefined,
      address:
        o.shippingAddress && typeof o.shippingAddress === "object" && "address" in o.shippingAddress
          ? String((o.shippingAddress as { address?: string }).address ?? "")
          : undefined,
    },
    items: o.items.map((it) => ({
      productId: it.productId ?? "",
      variantId: it.variantId,
      name: it.name,
      variantLabel: it.variantLabel ?? "",
      price: it.unitPrice,
      qty: it.quantity,
    })),
    subtotal: o.subtotal,
    discount: o.discount,
    couponCode: o.couponCode ?? "",
    shipping: o.shipping,
    total: o.total,
    status: mapOrderStatusToLegacy(o.status),
    payment: o.paymentMethod ?? undefined,
  }));

  return {
    meta,
    settings: {
      ...settings,
      adminPin: undefined,
      aiEndpoint: (settings.aiEndpoint as string) || "/api/canela",
      emailEndpoint: (settings.emailEndpoint as string) || "/api/admin/email",
    },
    content,
    products: products.map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      subtitle: p.subtitle ?? undefined,
      category: p.category,
      needs: p.needs,
      price: p.price,
      comparePrice: p.comparePrice,
      description: p.description,
      howTo: p.howTo ?? undefined,
      ingredients: p.ingredients,
      svg: p.svg,
      active: p.active,
      featured: p.featured,
      onShelf: p.onShelf,
      order: p.sortOrder,
      lowStock: p.lowStock,
      stock: p.stock,
      sold: p.sold,
      sku: p.sku ?? undefined,
      images: p.images.map((i) => i.url),
      attributes: p.attributes as LegacyDb["products"][0]["attributes"],
      variants: p.variants.map((v) => ({
        id: v.id,
        options: v.options as Record<string, string>,
        price: v.price,
        stock: v.stock,
        sku: v.sku ?? undefined,
      })),
      createdAt: p.createdAt.toISOString(),
      page: p.page ?? {},
    })),
    attributeLibrary: attributeLibrary.map((a) => ({ name: a.name, values: a.values })),
    stockMoves: stockMoves.map((m) => ({
      id: m.id,
      productId: m.productId,
      variantId: m.variantId,
      qty: m.qty,
      reason: m.reason,
      date: m.date.toISOString(),
    })),
    customers: customers.map((c) => ({
      id: c.id,
      demo: c.demo,
      name: c.name,
      email: c.email,
      phone: c.phone ?? undefined,
      city: c.city ?? undefined,
      source: c.source ?? undefined,
      tags: c.tags,
      consent: c.consent,
      createdAt: c.createdAt.toISOString(),
      lastSeen: c.lastSeen?.toISOString(),
      notes: c.notes ?? undefined,
      events: c.events.map((e) => ({
        type: e.type,
        date: e.date.toISOString(),
        data: e.data as Record<string, unknown>,
      })),
    })),
    orders: legacyOrders,
    coupons: coupons.map((cp) => ({
      id: cp.id,
      code: cp.code,
      type: cp.type,
      value: cp.value,
      minAmount: cp.minAmount ?? undefined,
      maxUses: cp.maxUses ?? undefined,
      uses: cp.uses,
      startsAt: cp.startsAt?.toISOString() ?? "",
      endsAt: cp.endsAt?.toISOString() ?? "",
      active: cp.active,
      welcome: cp.welcome,
      onePerCustomer: cp.onePerCustomer,
      note: cp.note ?? undefined,
    })),
    discounts: discounts.map((d) => ({
      id: d.id,
      name: d.name,
      type: d.type,
      value: d.value,
      scope: d.scope,
      productIds: d.productIds,
      category: d.category ?? "",
      minQty: d.minQty,
      startsAt: d.startsAt?.toISOString() ?? "",
      endsAt: d.endsAt?.toISOString() ?? "",
      active: d.active,
    })),
    campaigns,
    versions,
    analytics: {
      visits: visits.map((v) => ({ date: v.date, count: v.count })),
      events: analyticsEvents,
    },
  };
}

function mapOrderStatusToLegacy(status: string): string {
  switch (status) {
    case "PAID":
      return "Pagado";
    case "CANCELLED":
      return "Cancelado";
    case "FAILED":
      return "Fallido";
    default:
      return "Pendiente de pago";
  }
}