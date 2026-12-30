/** Correos de pedido. HTML con tablas y estilos en línea para que se vean igual en Gmail, Outlook y iPhone. */

export type OrderEmailData = {
  number: number;
  createdAt: Date;
  customer: { name: string; email: string; phone: string; city: string; address: string; doc: string; notes: string };
  pickup: boolean;
  payment: string;
  /** Pasarela en modo demostración: el pedido figura pagado, pero no hubo cobro. */
  demoPayment: boolean;
  items: { name: string; variant: string; qty: number; unit: number; total: number; image: string | null }[];
  subtotal: number;
  discount: number;
  couponCode: string;
  shipping: number;
  total: number;
};

export type StoreEmailData = {
  siteUrl: string;
  address: string;
  hours: string;
  whatsapp: string;
  instagram: string;
  transferInfo: string;
};

export type RenderedEmail = { subject: string; html: string; text: string };

const SERIF = "'Cormorant Garamond','New York',Georgia,'Times New Roman',serif";
const SANS = "'Jost','Helvetica Neue',Helvetica,Arial,sans-serif";
const MONO = "'Source Code Pro','Courier New',monospace";
const C = {
  page: "#E9DDC8",
  paper: "#FBF7F0",
  sand: "#F3EADB",
  line: "#E0D1BA",
  espresso: "#1B130F",
  ink: "#2B211B",
  soft: "#6E5D4F",
  canela: "#96684A",
  gold: "#E6C893",
};

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
const esc = escapeHtml;
const lines = (value: string) => esc(value.trim()).replace(/\r?\n/g, "<br/>");
const money = (n: number) => `$${Math.round(n).toLocaleString("es-CO")}`;
/** Una sola línea: los asuntos no pueden llevar saltos. */
const oneLine = (value: string) => value.replace(/\s+/g, " ").trim();
const firstName = (name: string) => oneLine(name).split(" ")[0].slice(0, 30);
const phoneDigits = (phone: string) => {
  const digits = phone.replace(/\D/g, "");
  return digits.length === 10 ? `57${digits}` : digits;
};

/** El servidor corre en UTC; el pedido se muestra en hora de Colombia. */
const dateLabel = (date: Date) =>
  date.toLocaleString("es-CO", {
    timeZone: "America/Bogota",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

function label(text: string, color = C.canela) {
  return `<p style="margin:0 0 10px;font-family:${MONO};font-size:11px;letter-spacing:2px;text-transform:uppercase;color:${color};">${esc(text)}</p>`;
}

function button(text: string, href: string) {
  return `<a href="${esc(href)}" style="display:inline-block;margin:4px;padding:14px 26px;border-radius:999px;background:${C.espresso};color:${C.gold};font-family:${SANS};font-size:15px;text-decoration:none;">${esc(text)}</a>`;
}

function row(inner: string, padding = "0 32px 28px") {
  return `<tr><td class="px" style="padding:${padding};">${inner}</td></tr>`;
}

function card(inner: string) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.sand};border:1px solid ${C.line};border-radius:16px;"><tr><td style="padding:20px 22px;font-family:${SANS};font-size:15px;line-height:1.6;color:${C.ink};">${inner}</td></tr></table>`;
}

function itemsTable(order: OrderEmailData) {
  const rows = order.items
    .map((item) => {
      const picture = item.image
        ? `<img src="${esc(item.image)}" width="64" height="80" alt="" style="display:block;width:64px;height:80px;object-fit:cover;border-radius:12px;background:${C.sand};"/>`
        : `<div style="width:64px;height:80px;border-radius:12px;background:${C.line};"></div>`;
      const detail = [item.variant, `${item.qty} × ${money(item.unit)}`].filter(Boolean).join(" · ");
      return `<tr>
<td width="64" style="padding:12px 16px 12px 0;border-bottom:1px solid ${C.line};">${picture}</td>
<td style="padding:12px 0;border-bottom:1px solid ${C.line};font-family:${SANS};color:${C.ink};"><span style="font-family:${SERIF};font-size:21px;line-height:1.2;">${esc(item.name)}</span><br/><span style="font-size:14px;color:${C.soft};">${esc(detail)}</span></td>
<td align="right" style="padding:12px 0 12px 10px;border-bottom:1px solid ${C.line};font-family:${SANS};font-size:15px;color:${C.ink};white-space:nowrap;">${money(item.total)}</td>
</tr>`;
    })
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table>`;
}

function totalsRows(order: OrderEmailData): [string, string][] {
  return [
    ["Subtotal", money(order.subtotal)],
    ...(order.discount
      ? ([[`Cupón ${order.couponCode}`.trim(), `−${money(order.discount)}`]] as [string, string][])
      : []),
    order.pickup
      ? ["Entrega", "Recoge en tienda"]
      : ["Envío", order.shipping ? money(order.shipping) : "Gratis"],
  ];
}

function totalsTable(order: OrderEmailData) {
  const rows = totalsRows(order)
    .map(
      ([k, v]) =>
        `<tr><td style="padding:4px 0;font-family:${SANS};font-size:15px;color:${C.soft};">${esc(k)}</td><td align="right" style="padding:4px 0;font-family:${SANS};font-size:15px;color:${C.ink};">${esc(v)}</td></tr>`,
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}
<tr><td style="padding:14px 0 0;font-family:${SERIF};font-size:22px;color:${C.ink};">Total</td><td align="right" style="padding:14px 0 0;font-family:${SERIF};font-size:30px;color:${C.ink};">${money(order.total)}</td></tr></table>`;
}

function shell(opts: { title: string; preheader: string; hero: string; rows: string; store: StoreEmailData }) {
  const { store } = opts;
  const contact = [store.address, store.hours].filter(Boolean).map(esc).join("<br/>");
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><meta name="color-scheme" content="light"/><title>${esc(opts.title)}</title>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;1,500&amp;family=Jost:wght@400;500&amp;family=Source+Code+Pro&amp;display=swap" rel="stylesheet"/>
<style>@media (max-width:480px){.px{padding-left:20px!important;padding-right:20px!important}.h1{font-size:34px!important}}</style></head>
<body style="margin:0;padding:0;background:${C.page};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(opts.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.page};"><tr><td align="center" style="padding:28px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:${C.paper};border-radius:24px;overflow:hidden;">
<tr><td class="px" align="center" bgcolor="${C.espresso}" style="background:${C.espresso};padding:34px 32px 38px;">
<img src="${esc(store.siteUrl)}/assets/img/email-sol.png" width="84" height="49" alt="" style="display:block;margin:0 auto 6px;"/>
<p style="margin:0;font-family:${SERIF};font-size:32px;line-height:1.1;color:${C.gold};">tancanela</p>
<p style="margin:6px 0 26px;font-family:${MONO};font-size:10px;letter-spacing:4px;color:#B99579;">BAJO EL SOL</p>
${opts.hero}
</td></tr>
${opts.rows}
<tr><td class="px" align="center" style="padding:26px 32px 32px;border-top:1px solid ${C.line};font-family:${SANS};font-size:13px;line-height:1.7;color:${C.soft};">
<span style="font-family:${SERIF};font-size:20px;color:${C.ink};">Tan Canela</span><br/>${contact}${
    store.instagram
      ? `<br/><a href="https://instagram.com/${encodeURIComponent(store.instagram)}" style="color:${C.canela};">@${esc(store.instagram)}</a>`
      : ""
  }
</td></tr></table></td></tr></table></body></html>`;
}

function hero(eyebrow: string, title: string, sub: string) {
  return `${label(eyebrow, C.gold)}<h1 class="h1" style="margin:0;font-family:${SERIF};font-weight:500;font-size:42px;line-height:1.08;color:#F6EFE4;">${esc(title)}</h1><p style="margin:14px 0 0;font-family:${SANS};font-size:16px;line-height:1.6;color:#D9C7AC;">${esc(sub)}</p>`;
}

function nextStep(order: OrderEmailData, store: StoreEmailData): { title: string; text: string; bank: string } {
  if (order.demoPayment) {
    return {
      title: "Sobre el pago",
      text: "El pago en línea está en modo demostración: no se hizo ningún cobro. Te escribiremos para coordinar el pago.",
      bank: "",
    };
  }
  if (/tienda/i.test(order.payment)) {
    return { title: "Te esperamos", text: "Pagas al recoger tu pedido en el Sensorial Bar.", bank: "" };
  }
  const bank = store.transferInfo.trim();
  return {
    title: "Cómo pagar",
    text: bank
      ? `Transfiere ${money(order.total)} y responde a este correo con el comprobante. Escribe el pedido #${order.number} como referencia.`
      : `Te escribiremos con los datos para transferir ${money(order.total)}. Preparamos tu pedido al confirmar el pago.`,
    bank,
  };
}

function delivery(order: OrderEmailData, store: StoreEmailData): string[] {
  if (order.pickup) return ["Recoges en el Sensorial Bar", store.address, store.hours].filter(Boolean);
  return [order.customer.name, order.customer.address, order.customer.city, order.customer.notes].filter(Boolean);
}

function itemsText(order: OrderEmailData) {
  return [
    ...order.items.map((i) => `- ${i.name}${i.variant ? ` (${i.variant})` : ""} × ${i.qty}: ${money(i.total)}`),
    "",
    ...totalsRows(order).map(([k, v]) => `${k}: ${v}`),
    `Total: ${money(order.total)}`,
  ].join("\n");
}

export function renderCustomerOrderEmail(order: OrderEmailData, store: StoreEmailData): RenderedEmail {
  const name = firstName(order.customer.name);
  const step = nextStep(order, store);
  const place = delivery(order, store);
  const sub = "Recibimos tu pedido y ya lo tenemos en nuestras manos.";
  const wa = store.whatsapp
    ? `https://wa.me/${phoneDigits(store.whatsapp)}?text=${encodeURIComponent(`Hola, tengo una pregunta sobre mi pedido #${order.number} ☀`)}`
    : "";

  const html = shell({
    title: `Pedido #${order.number}`,
    preheader: `Pedido #${order.number} · ${money(order.total)}. ${step.text}`,
    store,
    hero: hero(`Pedido #${order.number}`, `Gracias, ${name}`, sub),
    rows: [
      row(
        card(
          `${label(step.title)}${esc(step.text)}${
            step.bank
              ? `<div style="margin-top:14px;padding:14px 16px;border:1px dashed ${C.canela};border-radius:12px;background:${C.paper};">${lines(step.bank)}</div>`
              : ""
          }`,
        ),
        "30px 32px 28px",
      ),
      row(`${label("Tu ritual")}${itemsTable(order)}`, "0 32px 14px"),
      row(totalsTable(order)),
      row(card(`${label(order.pickup ? "Dónde recoger" : "Dónde lo enviamos")}${place.map(lines).join("<br/>")}`)),
      row(
        `<div align="center">${wa ? button("Escribir por WhatsApp", wa) : ""}${button("Volver a la tienda", store.siteUrl)}<p style="margin:16px 0 0;font-family:${SANS};font-size:13px;color:${C.soft};">Pedido hecho el ${esc(dateLabel(order.createdAt))}</p></div>`,
      ),
    ].join("\n"),
  });

  const text = [
    `Gracias, ${name}`,
    sub,
    "",
    `Pedido #${order.number} · ${dateLabel(order.createdAt)}`,
    "",
    step.title.toUpperCase(),
    step.text,
    ...(step.bank ? [step.bank] : []),
    "",
    itemsText(order),
    "",
    (order.pickup ? "Dónde recoger" : "Dónde lo enviamos").toUpperCase(),
    ...place,
    ...(wa ? ["", `WhatsApp: ${wa}`] : []),
    "",
    `Tan Canela · ${store.siteUrl}`,
  ].join("\n");

  return { subject: `Recibimos tu pedido #${order.number} ☀`, html, text };
}

export function renderStoreOrderEmail(order: OrderEmailData, store: StoreEmailData): RenderedEmail {
  const c = order.customer;
  const units = order.items.reduce((sum, i) => sum + i.qty, 0);
  const status = order.demoPayment
    ? "Pasarela en modo demostración: no hubo cobro. Coordina el pago con la persona antes de despachar."
    : `Pendiente de pago · ${order.payment}`;
  const contact: [string, string][] = [
    ["Nombre", c.name],
    ["Correo", c.email],
    ["Teléfono", c.phone],
    ["Documento", c.doc],
    ["Entrega", order.pickup ? "Recoge en tienda" : [c.address, c.city].filter(Boolean).join(", ")],
    ["Notas", c.notes],
  ];
  const filled = contact.filter(([, v]) => v);
  const phone = phoneDigits(c.phone);
  const wa = phone
    ? `https://wa.me/${phone}?text=${encodeURIComponent(`Hola ${firstName(c.name)}, te escribimos de Tan Canela sobre tu pedido #${order.number} ☀`)}`
    : "";
  const panel = `${store.siteUrl}/admin`;

  const html = shell({
    title: `Nuevo pedido #${order.number}`,
    preheader: `${oneLine(c.name)} · ${units} ${units === 1 ? "unidad" : "unidades"} · ${money(order.total)}`,
    store,
    hero: hero("Nuevo pedido", `#${order.number} · ${money(order.total)}`, dateLabel(order.createdAt)),
    rows: [
      row(card(`${label("Pago")}${esc(status)}`), "30px 32px 28px"),
      row(
        card(
          `${label("Cliente")}<table role="presentation" cellpadding="0" cellspacing="0">${filled
            .map(
              ([k, v]) =>
                `<tr><td valign="top" style="padding:3px 18px 3px 0;font-family:${SANS};font-size:14px;color:${C.soft};">${esc(k)}</td><td style="padding:3px 0;font-family:${SANS};font-size:15px;color:${C.ink};">${lines(v)}</td></tr>`,
            )
            .join("")}</table>`,
        ),
      ),
      row(`${label("Productos")}${itemsTable(order)}`, "0 32px 14px"),
      row(totalsTable(order)),
      row(`<div align="center">${button("Abrir el panel", panel)}${wa ? button("Escribir por WhatsApp", wa) : ""}</div>`),
    ].join("\n"),
  });

  const text = [
    `Nuevo pedido #${order.number} · ${money(order.total)}`,
    dateLabel(order.createdAt),
    "",
    `Pago: ${status}`,
    "",
    ...filled.map(([k, v]) => `${k}: ${v}`),
    "",
    itemsText(order),
    "",
    `Panel: ${panel}`,
  ].join("\n");

  return { subject: `Nuevo pedido #${order.number} · ${money(order.total)} · ${oneLine(c.name).slice(0, 60)}`, html, text };
}
