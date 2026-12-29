/**
 * Aplica una sola vez los datos y fotos del brochure 2026 a la base de datos.
 * Corre en cada arranque de Render, pero la marca en CatalogVersion evita que
 * vuelva a pisar lo que después se edite desde el panel.
 */
import "@/lib/load-env";
import { prisma } from "@/lib/prisma";
import { BROCHURE_2026 } from "@/lib/tancanela/brochure-2026";

const MARK = "brochure-2026";

async function main() {
  if (await prisma.catalogVersion.findFirst({ where: { label: MARK } })) {
    console.log("Brochure 2026: ya estaba aplicado.");
    return;
  }

  await prisma.$transaction(
    async (tx) => {
      for (const data of BROCHURE_2026) {
        const current = await tx.product.findUnique({ where: { id: data.id }, include: { variants: true } });
        if (!current) {
          console.warn(`Brochure 2026: no existe ${data.id}, se omite.`);
          continue;
        }

        const slug = current.slug;
        const urls = data.photos.map((p) => `/assets/productos/${slug}/${p.file}.webp`);
        const hasSizes = data.sizes.length > 1;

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
        await tx.productImage.deleteMany({ where: { productId: data.id } });
        await tx.productImage.createMany({
          data: urls.map((url, sortOrder) => ({ productId: data.id, url, sortOrder })),
        });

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
            ingredients: data.ingredients,
            attributes: hasSizes ? [{ name: "Tamaño", values: data.sizes.map((s) => s.label) }] : [],
            page: {
              ...data.page,
              // Con una sola presentación no hay selector: el contenido se muestra aparte.
              ...(hasSizes ? {} : { size: data.sizes[0].label }),
              alts: Object.fromEntries(data.photos.map((p, i) => [urls[i], p.alt])),
            },
          },
        });
        console.log(`Brochure 2026: ${data.name} actualizado.`);
      }

      const last = await tx.catalogVersion.aggregate({ _max: { number: true } });
      await tx.catalogVersion.create({
        data: { number: (last._max.number ?? 0) + 1, label: MARK, summary: "Datos y fotografías del brochure 2026" },
      });
    },
    { timeout: 60000 },
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
