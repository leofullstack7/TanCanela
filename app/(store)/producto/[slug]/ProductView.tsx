"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Discount, Product, ProductVariant } from "@prisma/client";
import { priceCart } from "@/lib/tancanela/pricing";
import { photoSrcSet, type PageStyle } from "@/lib/tancanela/product-page";
import BottleArt from "./BottleArt";

export type ShopProduct = {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  category: string;
  price: number;
  comparePrice: number | null;
  stock: number;
  lowStock: number;
  images: string[];
  alts: Record<string, string>;
  variants: { id: string; options: Record<string, string>; price: number; stock: number }[];
};

type Content = {
  description: string;
  short: string;
  howTo: string;
  size: string;
  benefits: string[];
  frequency: string;
  skinType: string;
  precautions: string;
  ingredients: { name: string; icon?: string }[];
};

type Props = {
  product: ShopProduct;
  catalog: ShopProduct[];
  discounts: Discount[];
  shipping: { flat: number; freeFrom: number };
  whatsapp: string;
  content: Content;
  style: PageStyle;
  hero: ReactNode;
  svg: { type?: string; glass?: string; liquid?: string; cap?: string };
};

/** Mismo formato que usa el carrito de la tienda y el checkout. */
type CartLine = { key: string; productId: string; variantId: string | null; qty: number };

const CART = "tc_cart";
const money = (n: number) => "$" + Math.round(n).toLocaleString("es-CO");

function readCart(): CartLine[] {
  try {
    return JSON.parse(localStorage.getItem(CART) || "[]") || [];
  } catch {
    return [];
  }
}

function track(type: string, product: string) {
  fetch("/api/store/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type, data: { product }, email: localStorage.getItem("tc_visitor_email") }),
  })
    .then((r) => r.text())
    .catch(() => {});
}

export default function ProductView({ product, catalog, discounts, shipping, whatsapp, content, style, hero, svg }: Props) {
  const variants = product.variants;
  const [variantId, setVariantId] = useState(() => (variants.find((v) => v.stock > 0) ?? variants[0])?.id ?? null);
  const [qty, setQty] = useState(1);
  const [image, setImage] = useState(0);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const zoom = useRef<HTMLDialogElement>(null);
  const tracked = useRef(false);

  useEffect(() => {
    const load = () => setCart(readCart());
    load();
    window.addEventListener("storage", load);
    if (!tracked.current) {
      tracked.current = true;
      track("vista", product.name);
    }
    return () => window.removeEventListener("storage", load);
  }, [product.name]);

  const variant = variants.find((v) => v.id === variantId) ?? null;
  const stock = variant ? variant.stock : product.stock;
  const photo = product.images[image];

  const price = (items: { p: ShopProduct; variantId: string | null; qty: number }[]) =>
    priceCart(
      items.map((i) => ({
        product: i.p as unknown as Product & { variants: ProductVariant[] },
        variantId: i.variantId,
        qty: i.qty,
      })),
      discounts,
    );
  // En la ficha solo se muestran descuentos sin mínimo de unidades
  const unit = price([{ p: product, variantId: variant?.id ?? null, qty: 1 }]).lines[0];
  const compare = unit.unit < unit.base ? unit.base : !variant ? product.comparePrice : null;

  const known = cart
    .map((l) => ({ line: l, p: catalog.find((p) => p.id === l.productId) }))
    .filter((x): x is { line: CartLine; p: ShopProduct } => !!x.p);
  const totals = price(known.map((x) => ({ p: x.p, variantId: x.line.variantId, qty: x.line.qty })));
  const count = known.reduce((a, x) => a + x.line.qty, 0);

  function save(next: CartLine[]) {
    localStorage.setItem(CART, JSON.stringify(next));
    setCart(next);
  }

  function add() {
    const items = readCart();
    const key = `${product.id}|${variant?.id ?? ""}`;
    const line = items.find((l) => l.key === key);
    if ((line?.qty ?? 0) + qty > stock) {
      setNotice(`Solo quedan ${stock} unidades disponibles.`);
      return;
    }
    if (line) line.qty += qty;
    else items.push({ key, productId: product.id, variantId: variant?.id ?? null, qty });
    save(items);
    setNotice("");
    setOpen(true);
    track("carrito", product.name);
  }

  function setLine(key: string, next: number, max: number) {
    save(
      next <= 0
        ? readCart().filter((l) => l.key !== key)
        : readCart().map((l) => (l.key === key ? { ...l, qty: Math.min(next, max) } : l)),
    );
  }

  const size = variant ? Object.values(variant.options).join(" · ") : content.size;
  const wa = `https://wa.me/${whatsapp}?text=${encodeURIComponent(`Hola Tan Canela ☀ quiero saber más de ${product.name}${size ? ` (${size})` : ""}`)}`;

  return (
    <>
      <header className="pp-nav">
        <a href="/" className="pp-logo">tancanela</a>
        <nav aria-label="Navegación principal">
          <a href="/index2.html#tienda">Tienda</a>
          <button type="button" onClick={() => setOpen(true)}>
            Bolsa <span>{count}</span>
          </button>
        </nav>
      </header>

      {hero}

      <section className="pp-buy">
        <div className="pp-gallery">
          <div className="pp-stage">
            {photo ? (
              <button type="button" onClick={() => zoom.current?.showModal()} aria-label="Ampliar fotografía">
                <img
                  key={photo}
                  src={photo}
                  srcSet={photoSrcSet(photo)}
                  sizes="(max-width: 860px) 100vw, 520px"
                  alt={product.alts[photo] ?? `${product.name} Tan Canela`}
                />
              </button>
            ) : (
              <BottleArt {...svg} />
            )}
          </div>
          {product.images.length > 1 && (
            <div className="pp-thumbs">
              {product.images.map((url, i) => (
                <button key={url} type="button" aria-pressed={i === image} onClick={() => setImage(i)}>
                  <img
                    src={photoSrcSet(url) ? url.replace(/\.webp$/, "-600.webp") : url}
                    alt={product.alts[url] ?? `${product.name}, vista ${i + 1}`}
                    loading="lazy"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="pp-info">
          <p className="pp-kicker">{product.category}</p>
          <h1>{product.name}</h1>
          {product.subtitle && <p className="pp-subtitle">{product.subtitle}</p>}
          <p className="pp-price">
            {compare ? <s>{money(compare)}</s> : null} {money(unit.unit)}
          </p>
          {content.short && <p className="pp-short">{content.short}</p>}

          {variants.length > 0 ? (
            <fieldset className="pp-sizes">
              <legend>Presentación</legend>
              {variants.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  aria-pressed={v.id === variantId}
                  className={v.stock > 0 ? "" : "is-out"}
                  onClick={() => {
                    setVariantId(v.id);
                    setQty(1);
                    setNotice("");
                  }}
                >
                  {Object.values(v.options).join(" · ")}
                  <small>{money(v.price)}</small>
                </button>
              ))}
            </fieldset>
          ) : (
            content.size && <p className="pp-net">Contenido neto: {content.size}</p>
          )}

          <p className="pp-stock" role="status">
            {notice ||
              (stock <= 0
                ? "Agotado por ahora"
                : stock <= product.lowStock
                  ? `Últimas ${stock} unidades`
                  : "Disponible")}
          </p>

          <div className="pp-actions">
            <div className="pp-qty">
              <button type="button" aria-label="Quitar una unidad" onClick={() => setQty(Math.max(1, qty - 1))}>−</button>
              <span>{qty}</span>
              <button type="button" aria-label="Agregar una unidad" onClick={() => setQty(Math.min(stock || 1, qty + 1))}>+</button>
            </div>
            <button type="button" className="pp-add" disabled={stock <= 0} onClick={add}>
              Agregar al carrito
            </button>
          </div>
          <a className="pp-wa" href={wa} target="_blank" rel="noopener noreferrer">
            Preguntar por WhatsApp ↗
          </a>
        </div>
      </section>

      <Details content={content} style={style} />

      {photo && (
        <dialog ref={zoom} className="pp-zoom" onClick={() => zoom.current?.close()}>
          <button type="button" aria-label="Cerrar">×</button>
          <img src={photo} alt={product.alts[photo] ?? product.name} loading="lazy" />
        </dialog>
      )}

      {open && (
        <div className="pp-drawer-back" onClick={() => setOpen(false)}>
          <aside className="pp-drawer" role="dialog" aria-label="Tu bolsa" onClick={(e) => e.stopPropagation()}>
            <div className="pp-drawer-head">
              <h2>Tu bolsa</h2>
              <button type="button" aria-label="Cerrar" onClick={() => setOpen(false)}>×</button>
            </div>
            {known.length === 0 ? (
              <p className="pp-empty">Tu carrito está esperando un poco de sol.</p>
            ) : (
              <>
                <ul>
                  {known.map(({ line, p }, i) => {
                    const v = p.variants.find((x) => x.id === line.variantId);
                    const max = v ? v.stock : p.stock;
                    return (
                      <li key={line.key}>
                        {p.images[0] ? <img src={p.images[0]} alt="" /> : <span aria-hidden>✺</span>}
                        <div>
                          <Link href={`/producto/${p.slug}`} onClick={() => setOpen(false)}>{p.name}</Link>
                          <small>{v ? Object.values(v.options).join(" · ") : p.subtitle}</small>
                          <div className="pp-qty">
                            <button type="button" aria-label="Quitar una unidad" onClick={() => setLine(line.key, line.qty - 1, max)}>−</button>
                            <span>{line.qty}</span>
                            <button type="button" aria-label="Agregar una unidad" onClick={() => setLine(line.key, line.qty + 1, max)}>+</button>
                          </div>
                        </div>
                        <strong>{money(totals.lines[i].total)}</strong>
                      </li>
                    );
                  })}
                </ul>
                <div className="pp-drawer-foot">
                  <p>
                    {totals.subtotal >= shipping.freeFrom
                      ? "¡Tienes envío gratis!"
                      : `Envío ${money(shipping.flat)} · gratis desde ${money(shipping.freeFrom)}`}
                  </p>
                  <p className="pp-total"><span>Subtotal</span><span>{money(totals.subtotal)}</span></p>
                  <a href="/checkout" className="pp-add">Finalizar compra</a>
                </div>
              </>
            )}
          </aside>
        </div>
      )}
    </>
  );
}

/** Cada estilo presenta la misma información de una forma distinta. */
function Details({ content, style }: { content: Content; style: PageStyle }) {
  const [tab, setTab] = useState(0);
  const sections: { title: string; body: ReactNode }[] = [];
  const add = (title: string, body: ReactNode, when: unknown) => when && sections.push({ title, body });

  add("Descripción", <p>{content.description}</p>, content.description);
  add("Beneficios", <ul className="pp-list">{content.benefits.map((b) => <li key={b}>{b}</li>)}</ul>, content.benefits.length);
  add(
    "Ingredientes",
    <ul className="pp-ings">{content.ingredients.map((g) => <li key={g.name}><span aria-hidden>{g.icon}</span> {g.name}</li>)}</ul>,
    content.ingredients.length,
  );
  add("Modo de uso", <p>{content.howTo}</p>, content.howTo);
  add("Frecuencia de uso", <p>{content.frequency}</p>, content.frequency);
  add("Tipo de piel", <p>{content.skinType}</p>, content.skinType);
  add("Precauciones", <p>{content.precautions}</p>, content.precautions);

  if (!sections.length) return null;

  if (style === "editorial") {
    const current = sections[Math.min(tab, sections.length - 1)];
    return (
      <section className="pp-details pp-tabs" aria-label="Información del producto">
        <div role="tablist">
          {sections.map((s, i) => (
            <button key={s.title} type="button" role="tab" aria-selected={s === current} onClick={() => setTab(i)}>
              {s.title}
            </button>
          ))}
        </div>
        <div role="tabpanel">{current.body}</div>
      </section>
    );
  }

  if (style === "sereno") {
    return (
      <section className="pp-details pp-cards" aria-label="Información del producto">
        {sections.map((s, i) => (
          <article key={s.title}>
            <span>{String(i + 1).padStart(2, "0")}</span>
            <h2>{s.title}</h2>
            {s.body}
          </article>
        ))}
      </section>
    );
  }

  return (
    <section className="pp-details pp-accordion" aria-label="Información del producto">
      {sections.map((s, i) => (
        <details key={s.title} open={i === 0}>
          <summary>{s.title}</summary>
          {s.body}
        </details>
      ))}
    </section>
  );
}
