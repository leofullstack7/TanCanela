import type { Metadata } from "next";
import { Cormorant_Garamond, Jost } from "next/font/google";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { readSitePayload } from "@/lib/tancanela/site-payload";
import { photoSrcSet, resolvePageStyle, type ProductPageData } from "@/lib/tancanela/product-page";
import ProductHero from "./ProductHero";
import ProductView, { type ShopProduct } from "./ProductView";
import "./producto.css";

export const dynamic = "force-dynamic";

const serif = Cormorant_Garamond({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--f-serif" });
const sans = Jost({ subsets: ["latin"], variable: "--f-sans" });

const getProduct = cache((slug: string) =>
  prisma.product.findFirst({
    where: { slug, active: true },
    include: { images: { orderBy: { sortOrder: "asc" } }, variants: { orderBy: { price: "asc" } } },
  }),
);

const siteUrl = () =>
  (process.env.NEXT_PUBLIC_SITE_URL || process.env.RENDER_EXTERNAL_URL || "http://localhost:3000").replace(/\/$/, "");

const absolute = (url: string) => (url.startsWith("http") ? url : `${siteUrl()}${url}`);

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const p = await getProduct(params.slug);
  if (!p) return { title: "Producto no encontrado · Tan Canela" };
  const page = (p.page ?? {}) as ProductPageData;
  const title = `${p.name}${p.subtitle ? ` · ${p.subtitle}` : ""} | Tan Canela`;
  const description = (page.short || p.description).slice(0, 160);
  const image = p.images[0]?.url;
  return {
    title,
    description,
    alternates: { canonical: `${siteUrl()}/producto/${p.slug}` },
    openGraph: { title, description, type: "website", images: image ? [absolute(image)] : undefined },
  };
}

export default async function ProductPage({ params }: { params: { slug: string } }) {
  const product = await getProduct(params.slug);
  if (!product) notFound();

  const [all, discounts, site] = await Promise.all([
    prisma.product.findMany({
      where: { active: true },
      include: { images: { orderBy: { sortOrder: "asc" } }, variants: { orderBy: { price: "asc" } } },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.discount.findMany({ where: { active: true } }),
    readSitePayload(),
  ]);

  const toShop = (p: (typeof all)[number]): ShopProduct => {
    const page = (p.page ?? {}) as ProductPageData;
    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      subtitle: p.subtitle ?? "",
      category: p.category,
      price: p.price,
      comparePrice: p.comparePrice,
      stock: p.stock,
      lowStock: p.lowStock,
      images: p.images.map((i) => i.url),
      alts: page.alts ?? {},
      variants: p.variants.map((v) => ({
        id: v.id,
        options: v.options as Record<string, string>,
        price: v.price,
        stock: v.stock,
      })),
    };
  };

  const page = (product.page ?? {}) as ProductPageData;
  const style = resolvePageStyle(product.slug, page.style);
  const svg = (product.svg ?? {}) as { type?: string; glass?: string; liquid?: string; cap?: string };
  const settings = site.settings as Record<string, unknown>;

  const related = [
    ...all.filter((p) => p.id !== product.id && p.category === product.category),
    ...all.filter((p) => p.id !== product.id && p.category !== product.category),
  ].slice(0, 3);

  const current = toShop(product as (typeof all)[number]);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${product.name}${product.subtitle ? ` · ${product.subtitle}` : ""}`,
    description: product.description,
    image: current.images.map(absolute),
    brand: { "@type": "Brand", name: "Tan Canela" },
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "COP",
      lowPrice: Math.min(product.price, ...product.variants.map((v) => v.price)),
      highPrice: Math.max(product.price, ...product.variants.map((v) => v.price)),
      availability: (product.variants.length ? product.variants.some((v) => v.stock > 0) : product.stock > 0)
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
    },
  };

  return (
    <main
      className={`pp pp-${style} ${serif.variable} ${sans.variable}`}
      style={{ "--tint": svg.liquid || "#c48a68", "--glass": svg.glass || "#e8d8c0" } as React.CSSProperties}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <ProductView
        key={product.id}
        product={current}
        catalog={all.map(toShop)}
        discounts={JSON.parse(JSON.stringify(discounts))}
        shipping={{
          flat: Number(settings.shippingFlat ?? 12000),
          freeFrom: Number(settings.freeShippingFrom ?? 200000),
        }}
        whatsapp={String(settings.whatsapp ?? "")}
        content={{
          description: product.description,
          short: page.short ?? "",
          howTo: product.howTo ?? "",
          size: page.size ?? "",
          benefits: page.benefits ?? [],
          frequency: page.frequency ?? "",
          skinType: page.skinType ?? "",
          precautions: page.precautions ?? "",
          ingredients: (product.ingredients ?? []) as { name: string; icon?: string }[],
        }}
        style={style}
        svg={svg}
        hero={
          <ProductHero
            style={style}
            name={product.name}
            subtitle={product.subtitle ?? ""}
            category={product.category}
            photo={current.images[0]}
            svg={svg}
            desktop={page.heroDesktop}
            mobile={page.heroMobile}
          />
        }
      />

      {related.length > 0 && (
        <section className="pp-related" aria-labelledby="pp-related-title">
          <h2 id="pp-related-title">Sigue tu ritual</h2>
          <div className="pp-related-grid">
            {related.map((p) => {
              const image = p.images[0]?.url;
              return (
                <Link key={p.id} href={`/producto/${p.slug}`} className="pp-related-card">
                  <div className="pp-related-media">
                    {image ? (
                      <img
                        src={image}
                        srcSet={photoSrcSet(image)}
                        sizes="(max-width: 700px) 45vw, 300px"
                        alt={((p.page ?? {}) as ProductPageData).alts?.[image] ?? p.name}
                        loading="lazy"
                      />
                    ) : (
                      <span aria-hidden>✺</span>
                    )}
                  </div>
                  <strong>{p.name}</strong>
                  <small>{p.subtitle}</small>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <footer className="pp-footer">
        <span>tancanela · bajo el sol</span>
        <a href="/">Volver al inicio</a>
      </footer>
    </main>
  );
}
