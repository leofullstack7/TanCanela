/** Contenido propio de la página de cada producto (columna `Product.page`). */
export type ProductPageData = {
  short?: string;
  benefits?: string[];
  frequency?: string;
  skinType?: string;
  precautions?: string;
  /** "auto" reparte los estilos según el producto. */
  style?: "auto" | PageStyle;
  heroDesktop?: string;
  heroMobile?: string;
  /** Contenido neto cuando el producto tiene una sola presentación. */
  size?: string;
  /** Texto alternativo por URL de foto. */
  alts?: Record<string, string>;
};

export type PageStyle = "arco" | "editorial" | "sereno";

export const PAGE_STYLES: PageStyle[] = ["arco", "editorial", "sereno"];

export function resolvePageStyle(slug: string, style?: string): PageStyle {
  if (PAGE_STYLES.includes(style as PageStyle)) return style as PageStyle;
  let h = 0;
  for (const ch of slug) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return PAGE_STYLES[h % PAGE_STYLES.length];
}

/** Las fotos de catálogo optimizadas tienen una versión de 600 px junto a la grande. */
export function photoSrcSet(url: string): string | undefined {
  if (!url.startsWith("/assets/productos/") || !url.endsWith(".webp")) return undefined;
  return `${url.replace(/\.webp$/, "-600.webp")} 600w, ${url} 1086w`;
}
