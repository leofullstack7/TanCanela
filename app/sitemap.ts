import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL || process.env.RENDER_EXTERNAL_URL || "http://localhost:3000";
  const products = process.env.DATABASE_URL
    ? await prisma.product.findMany({ where: { active: true }, select: { slug: true, updatedAt: true } }).catch(() => [])
    : [];
  return [
    ...products.map((p) => ({
      url: `${base}/producto/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    { url: `${base}/`, lastModified: new Date(), changeFrequency: "weekly", priority: 1 },
    { url: `${base}/pared`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.5 },
    { url: `${base}/checkout`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.4 },
  ];
}
