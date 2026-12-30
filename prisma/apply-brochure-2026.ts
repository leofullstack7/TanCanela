/**
 * Aplica una sola vez los datos y fotos del brochure 2026 a la base de datos.
 * Corre en cada arranque de Render, pero la marca en CatalogVersion evita que
 * vuelva a pisar lo que después se edite desde el panel.
 */
import "@/lib/load-env";
import { prisma } from "@/lib/prisma";
import { BROCHURE_2026, BROCHURE_2026_B, BROCHURE_WHATSAPP, type BrochureProduct } from "@/lib/tancanela/brochure-2026";

/** Cada tanda se aplica una sola vez. */
const BATCHES: { mark: string; products: BrochureProduct[]; whatsapp?: string }[] = [
  { mark: "brochure-2026", products: BROCHURE_2026 },
  { mark: "brochure-2026-b", products: BROCHURE_2026_B, whatsapp: BROCHURE_WHATSAPP },
];
/** Número de relleno con el que se sembró la tienda. */
const PLACEHOLDER = "573000000000";

async function apply({ mark, products, whatsapp }: (typeof BATCHES)[number]) {
  if (await prisma.catalogVersion.findFirst({ where: { label: mark } })) {
    console.log(`${mark}: ya estaba aplicado.`);
    return;
  }

  await prisma.$transaction(
    async (tx) => {
      for (const data of products) {
        const current = await tx.product.findUnique({ where: { id: data.id }, include: { variants: true } });
        if (!current) {
          console.warn(`Brochure 2026: no existe ${data.id}, se omite.`);
          continue;
        }

        const slug = current.slug;
        const urls = data.photos.map((p) => `/assets/productos/${slug}/${p.file}.webp`);
        const hasSizes = data.sizes.length > 1;

        // Varias presentaciones que pasan a ser una: se suma el inventario de las que correspondan.
        const merged = !hasSizes && current.variants.length ? data.stockFrom?.[data.sizes[0].label] : undefined;
        const mergedStock = current.variants
          .filter((v) => Object.values(v.options as Record<string, string>).includes(merged ?? ""))
          .reduce((total, v) => total + v.stock, 0);

        const stockFor = (label: string) => {
          const from = data.stockFrom?.[label];
          if (from) {
            const old = current.variants.find((v) => Object.values(v.options as Record<string, string>).includes(from));
            if (old) return old.stock;
          }
          return label === data.stockSize ? current.stock : 0;
        };
        const variants = hasSizes
          ? data.sizes.map((s) => ({
              id: `v_${slug}_${s.label.replace(/\s+/g, "")}`,
              productId: data.id,
              options: { "Tamaño": s.label },
              price: s.price,
              stock: stockFor(s.label),
              sku: `TC-${slug.slice(0, 4)}-${s.label.replace(/\s+/g, "")}`.toUpperCase(),
            }))
          : [];

        await tx.productVariant.deleteMany({ where: { productId: data.id } });
        if (variants.length) await tx.productVariant.createMany({ data: variants });
        // Sin fotos nuevas se conservan las que ya tenga.
        if (urls.length) {
          await tx.productImage.deleteMany({ where: { productId: data.id } });
          await tx.productImage.createMany({
            data: urls.map((url, sortOrder) => ({ productId: data.id, url, sortOrder })),
          });
        }

        await tx.product.update({
          where: { id: data.id },
          data: {
            name: data.name,
            subtitle: data.subtitle,
            needs: data.needs,
            price: Math.min(...data.sizes.map((s) => s.price)),
            comparePrice: null,
            description: data.description,
            howTo: data.howTo || null,
            ...(merged ? { stock: mergedStock } : {}),
            ingredients: data.ingredients,
            attributes: hasSizes ? [{ name: "Tamaño", values: data.sizes.map((s) => s.label) }] : [],
            page: {
              ...(current.page as object),
              ...data.page,
              // Con una sola presentación no hay selector: el contenido se muestra aparte.
              ...(hasSizes ? {} : { size: data.sizes[0].label }),
              ...(urls.length ? { alts: Object.fromEntries(data.photos.map((p, i) => [urls[i], p.alt])) } : {}),
            },
          },
        });
        console.log(`Brochure 2026: ${data.name} actualizado.`);
      }

      if (whatsapp) {
        const site = await tx.siteSettings.findUnique({ where: { id: 1 } });
        const payload = (site?.data ?? {}) as { settings?: Record<string, unknown> };
        if (payload.settings?.whatsapp === PLACEHOLDER) {
          payload.settings.whatsapp = whatsapp;
          await tx.siteSettings.update({ where: { id: 1 }, data: { data: payload as object } });
        }
      }

      const last = await tx.catalogVersion.aggregate({ _max: { number: true } });
      await tx.catalogVersion.create({
        data: { number: (last._max.number ?? 0) + 1, label: mark, summary: "Datos y fotografías del brochure 2026" },
      });
    },
    { timeout: 60000 },
  );
}

async function main() {
  for (const batch of BATCHES) await apply(batch);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
