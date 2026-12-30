import { prisma } from "@/lib/prisma";
import { readSitePayload } from "@/lib/tancanela/site-payload";
import { sendEmail, type EmailResult } from "@/lib/email/send";
import {
  renderCustomerOrderEmail,
  renderStoreOrderEmail,
  type OrderEmailData,
  type StoreEmailData,
} from "@/lib/email/order-templates";

const str = (value: unknown) => (typeof value === "string" ? value.trim() : "");

function siteUrl() {
  const url = process.env.NEXT_PUBLIC_SITE_URL || process.env.RENDER_EXTERNAL_URL || "http://localhost:3000";
  return url.replace(/\/+$/, "");
}

/** El optimizador de Next entrega JPEG a los correos que no leen WebP (Outlook). */
function emailImage(url: string | undefined): string | null {
  if (!url || url.startsWith("data:")) return null;
  if (/^https?:/.test(url)) return url;
  return `${siteUrl()}/_next/image?url=${encodeURIComponent(url.startsWith("/") ? url : `/${url}`)}&w=256&q=75`;
}

export async function readStoreEmailData(): Promise<{ store: StoreEmailData; notifyEmail: string }> {
  const { settings } = await readSitePayload();
  return {
    store: {
      siteUrl: siteUrl(),
      address: str(settings.address),
      hours: str(settings.hours),
      whatsapp: str(settings.whatsapp),
      instagram: str(settings.instagram),
      transferInfo: str(settings.transferInfo),
    },
    notifyEmail: str(settings.orderNotifyEmail) || str(process.env.ORDER_NOTIFY_EMAIL) || str(settings.email),
  };
}

async function loadOrder(orderId: string): Promise<OrderEmailData | null> {
  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!order) return null;
  const images = await prisma.productImage.findMany({
    where: { productId: { in: order.items.flatMap((i) => (i.productId ? [i.productId] : [])) } },
    orderBy: { sortOrder: "asc" },
  });
  const shipping = (order.shippingAddress ?? {}) as Record<string, unknown>;
  return {
    number: order.number,
    createdAt: order.createdAt,
    customer: {
      name: order.customerName,
      email: order.customerEmail,
      phone: order.customerPhone ?? "",
      city: order.customerCity ?? "",
      address: str(shipping.address),
      doc: str(shipping.doc),
      notes: str(shipping.notes),
    },
    pickup: shipping.delivery === "recoger",
    payment: order.paymentMethod ?? "Transferencia",
    demoPayment: order.paymentProvider === "demo",
    items: order.items.map((i) => ({
      name: i.name,
      variant: i.variantLabel ?? "",
      qty: i.quantity,
      unit: i.unitPrice,
      total: i.lineTotal,
      image: emailImage(images.find((img) => img.productId === i.productId)?.url),
    })),
    subtotal: order.subtotal,
    discount: order.discount,
    couponCode: order.couponCode ?? "",
    shipping: order.shipping,
    total: order.total,
  };
}

/** Confirmación para quien compra y aviso para la tienda. Un envío que falla no afecta al otro ni al pedido. */
export async function sendOrderEmails(orderId: string): Promise<void> {
  const [order, { store, notifyEmail }] = await Promise.all([loadOrder(orderId), readStoreEmailData()]);
  if (!order) return;

  const log = (who: string, result: EmailResult) => {
    if (!result.ok) console.error(`[email] pedido #${order.number}, ${who}: ${result.error}`);
  };

  await Promise.all([
    sendEmail({
      to: order.customer.email,
      ...renderCustomerOrderEmail(order, store),
      replyTo: notifyEmail || undefined,
      idempotencyKey: `order-customer/${orderId}`,
    }).then((r) => log("cliente", r)),
    notifyEmail
      ? sendEmail({
          to: notifyEmail,
          ...renderStoreOrderEmail(order, store),
          replyTo: order.customer.email,
          idempotencyKey: `order-store/${orderId}`,
        }).then((r) => log("tienda", r))
      : console.error(`[email] pedido #${order.number}: falta el correo de avisos de la tienda`),
  ]);
}

/** Pedido de muestra para revisar el diseño desde el panel. */
export async function sampleOrder(email: string): Promise<OrderEmailData> {
  const products = await prisma.product.findMany({
    where: { active: true },
    orderBy: { sortOrder: "asc" },
    take: 2,
    include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } },
  });
  const items = products.map((p, i) => ({
    name: p.name,
    variant: "",
    qty: i + 1,
    unit: p.price,
    total: p.price * (i + 1),
    image: emailImage(p.images[0]?.url),
  }));
  const subtotal = items.reduce((sum, i) => sum + i.total, 0);
  return {
    number: 1000,
    createdAt: new Date(),
    customer: {
      name: "Pedido de prueba",
      email,
      phone: "300 000 0000",
      city: "Manizales",
      address: "Dirección de ejemplo",
      doc: "",
      notes: "",
    },
    pickup: false,
    payment: "Transferencia",
    demoPayment: false,
    items,
    subtotal,
    discount: 0,
    couponCode: "",
    shipping: 12000,
    total: subtotal + 12000,
  };
}
