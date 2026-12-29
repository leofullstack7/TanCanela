import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { LegacyDb } from "@/lib/tancanela/legacy-types";

function parseDate(s?: string | null): Date | null {
  if (!s || !String(s).trim()) return null;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Reemplaza datos de tienda por un snapshot legacy (panel / respaldo JSON). */
export async function importLegacySnapshot(db: LegacyDb): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await tx.orderItem.deleteMany();
    await tx.order.deleteMany();
    await tx.customerEvent.deleteMany();
    await tx.customer.deleteMany();
    await tx.stockMove.deleteMany();
    await tx.productVariant.deleteMany();
    await tx.productImage.deleteMany();
    await tx.product.deleteMany();
    await tx.attributeLibraryEntry.deleteMany();
    await tx.discount.deleteMany();
    await tx.coupon.deleteMany();
    await tx.emailCampaign.deleteMany();
    await tx.dailyVisit.deleteMany();
    await tx.analyticsEvent.deleteMany();

    for (const p of db.products) {
      await tx.product.create({
        data: {
          id: p.id,
          slug: p.slug,
          name: p.name,
          subtitle: p.subtitle ?? null,
          category: p.category,
          needs: p.needs ?? [],
          price: p.price,
          comparePrice: p.comparePrice ?? null,
          description: p.description,
          howTo: p.howTo ?? null,
          ingredients: (p.ingredients ?? []) as object,
          svg: (p.svg ?? undefined) as object | undefined,
          active: p.active !== false,
          featured: !!p.featured,
          onShelf: p.onShelf !== false,
          sortOrder: p.order ?? 0,
          lowStock: p.lowStock ?? 5,
          stock: p.stock ?? 0,
          sold: p.sold ?? 0,
          sku: p.sku ?? null,
          attributes: (p.attributes ?? []) as object,
          page: (p.page ?? {}) as object,
          createdAt: parseDate(p.createdAt) ?? new Date(),
          images: {
            create: (p.images ?? []).map((url, i) => ({
              url: url.startsWith("/") || /^(https?|data):/.test(url) ? url : `/${url.replace(/^assets\//, "assets/")}`,
              sortOrder: i,
            })),
          },
          variants: {
            create: (p.variants ?? []).map((v) => ({
              id: v.id,
              options: v.options as object,
              price: v.price,
              stock: v.stock,
              sku: v.sku ?? null,
            })),
          },
        },
      });
    }

    for (const a of db.attributeLibrary) {
      await tx.attributeLibraryEntry.create({
        data: { name: a.name, values: a.values },
      });
    }

    for (const m of db.stockMoves) {
      await tx.stockMove.create({
        data: {
          id: m.id,
          productId: m.productId,
          variantId: m.variantId ?? null,
          qty: m.qty,
          reason: m.reason,
          date: parseDate(m.date) ?? new Date(),
        },
      });
    }

    for (const c of db.customers) {
      await tx.customer.create({
        data: {
          id: c.id,
          demo: !!c.demo,
          name: c.name,
          email: c.email.toLowerCase(),
          phone: c.phone ?? null,
          city: c.city ?? null,
          source: c.source ?? null,
          tags: c.tags ?? [],
          consent: c.consent !== false,
          notes: c.notes ?? null,
          createdAt: parseDate(c.createdAt) ?? new Date(),
          lastSeen: parseDate(c.lastSeen),
          events: {
            create: (c.events ?? []).map((e, i) => ({
              id: `${c.id}_ev_${i}`,
              type: e.type,
              date: parseDate(e.date) ?? new Date(),
              data: (e.data ?? {}) as object,
            })),
          },
        },
      });
    }

    for (const o of db.orders) {
      const ref = `TC-${o.number}`;
      await tx.order.create({
        data: {
          id: o.id,
          number: o.number,
          reference: ref,
          status: mapOrderStatus(o.status),
          paymentStatus: o.status === "Pagado" || o.status === "Entregado" || o.status === "Enviado" ? "APPROVED" : "PENDING",
          subtotal: o.subtotal,
          discount: o.discount,
          shipping: o.shipping,
          total: o.total,
          couponCode: o.couponCode || null,
          customerEmail: o.customer.email,
          customerName: o.customer.name,
          customerPhone: o.customer.phone ?? null,
          customerCity: o.customer.city ?? null,
          shippingAddress: o.customer.address ? { address: o.customer.address } : undefined,
          paymentMethod: o.payment ?? null,
          demo: !!o.demo,
          customerId: o.customerId ?? null,
          createdAt: parseDate(o.date) ?? new Date(),
          items: {
            create: o.items.map((it, idx) => ({
              id: `${o.id}_li_${idx}`,
              productId: it.productId,
              variantId: it.variantId ?? null,
              name: it.name,
              variantLabel: it.variantLabel ?? null,
              unitPrice: it.price,
              quantity: it.qty,
              lineTotal: it.price * it.qty,
            })),
          },
        },
      });
    }

    for (const cp of db.coupons) {
      await tx.coupon.create({
        data: {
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
      });
    }

    for (const d of db.discounts) {
      await tx.discount.create({
        data: {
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
      });
    }

    for (const v of db.analytics?.visits ?? []) {
      await tx.dailyVisit.upsert({
        where: { date: v.date },
        create: { date: v.date, count: v.count },
        update: { count: v.count },
      });
    }

    const sitePayload = {
      content: db.content,
      settings: db.settings,
      meta: db.meta,
      campaigns: db.campaigns,
      versions: db.versions,
      analyticsEvents: db.analytics?.events ?? [],
    };

    const siteData = sitePayload as unknown as Prisma.InputJsonValue;
    await tx.siteSettings.upsert({
      where: { id: 1 },
      create: { id: 1, data: siteData },
      update: { data: siteData },
    });
  });
}

function mapOrderStatus(legacy: string) {
  const s = legacy.toLowerCase();
  if (s.includes("cancel")) return "CANCELLED";
  if (s.includes("pagado") || s.includes("entregado") || s.includes("enviado")) return "PAID";
  if (s.includes("fall")) return "FAILED";
  return "PENDING_PAYMENT";
}