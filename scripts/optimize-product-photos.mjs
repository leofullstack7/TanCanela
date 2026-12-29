/**
 * Genera las versiones web (WebP, 3:4 sin recorte) a partir de los originales.
 * Uso: node scripts/optimize-product-photos.mjs
 */
import { readdir, mkdir } from "node:fs/promises";
import { join, parse } from "node:path";
import sharp from "sharp";

const SRC = "assets-originales/productos";
const OUT = "public/assets/productos";

for (const slug of await readdir(SRC)) {
  await mkdir(join(OUT, slug), { recursive: true });
  for (const file of await readdir(join(SRC, slug))) {
    const input = join(SRC, slug, file);
    const { name } = parse(file);
    await sharp(input).webp({ quality: 90, smartSubsample: true }).toFile(join(OUT, slug, `${name}.webp`));
    await sharp(input).resize({ width: 600 }).webp({ quality: 88, smartSubsample: true }).toFile(join(OUT, slug, `${name}-600.webp`));
    console.log(`${slug}/${name}`);
  }
}
