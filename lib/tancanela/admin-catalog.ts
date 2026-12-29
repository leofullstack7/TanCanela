import { prisma } from "@/lib/prisma";
import type { LegacyProduct } from "@/lib/tancanela/legacy-types";

function parseDate(s?: string | null): Date | null {
  if (!s || !String(s).trim()) return null;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function upsertProductRecord(p: LegacyProduct) {
  const images = (p.images ?? []).map((url, i) => ({
    url: url.startsWith("data:") ? url : url.startsWith("/") || url.startsWith("http") ? url : `/${url.replace(/^assets\//, "assets/")}`,
    sortOrder: i,
  }));

  await prisma.$transaction(async (tx) => {
    await tx.productImage.deleteMany({ where: { productId: p.id } });
    await tx.productVariant.deleteMany({ where: { productId: p.id } });
    await tx.product.upsert({
      where: { id: p.id },
      create: {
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
      },
      update: {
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
        page: (p.page ?? undefined) as object | undefined,
      },
    });
    if (images.length) {
      await tx.productImage.createMany({
        data: images.map((img) => ({ productId: p.id, url: img.url, sortOrder: img.sortOrder })),
      });
    }
    if (p.variants?.length) {
      await tx.productVariant.createMany({
        data: p.variants.map((v) => ({
          id: v.id,
          productId: p.id,
          options: v.options as object,
          price: v.price,
          stock: v.stock,
          sku: v.sku ?? null,
        })),
      });
    }
  });
}

export function mapLegacyOrderStatus(legacy: string) {
  const s = legacy.toLowerCase();
  if (s.includes("cancel")) return "CANCELLED" as const;
  if (s.includes("pagado") || s.includes("entregado") || s.includes("enviado")) return "PAID" as const;
  if (s.includes("fall")) return "FAILED" as const;
  return "PENDING_PAYMENT" as const;
}
