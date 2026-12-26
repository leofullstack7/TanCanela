import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { LegacyCustomer } from "@/lib/tancanela/legacy-types";

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`;
}

export function toLegacyCustomer(c: {
  id: string;
  demo: boolean;
  name: string;
  email: string;
  phone: string | null;
  city: string | null;
  source: string | null;
  tags: string[];
  consent: boolean;
  notes: string | null;
  createdAt: Date;
  lastSeen: Date | null;
  events: { type: string; date: Date; data: unknown }[];
}): LegacyCustomer {
  return {
    id: c.id,
    demo: c.demo,
    name: c.name,
    email: c.email,
    phone: c.phone ?? undefined,
    city: c.city ?? undefined,
    source: c.source ?? undefined,
    tags: c.tags,
    consent: c.consent,
    createdAt: c.createdAt.toISOString(),
    lastSeen: c.lastSeen?.toISOString(),
    notes: c.notes ?? undefined,
    events: c.events.map((e) => ({
      type: e.type,
      date: e.date.toISOString(),
      data: (e.data ?? {}) as Record<string, unknown>,
    })),
  };
}

export async function upsertStoreCustomer(input: {
  name?: string;
  email: string;
  phone?: string;
  city?: string;
  source?: string;
  consent?: boolean;
  eventType?: string;
  eventData?: Record<string, unknown>;
}): Promise<LegacyCustomer> {
  const email = input.email.trim().toLowerCase();
  if (!email || !email.includes("@")) {
    throw new Error("Correo no válido");
  }

  const existing = await prisma.customer.findUnique({
    where: { email },
    include: { events: { orderBy: { date: "desc" } } },
  });

  const now = new Date();
  if (!existing) {
    const created = await prisma.customer.create({
      data: {
        id: uid("c"),
        name: input.name?.trim() || "Sin nombre",
        email,
        phone: input.phone ?? null,
        city: input.city ?? null,
        source: input.source || "Web",
        consent: input.consent !== false,
        createdAt: now,
        lastSeen: now,
        events: {
          create: [
            { type: "registro", date: now, data: { source: input.source || "Web" } },
            ...(input.eventType
              ? [{ type: input.eventType, date: now, data: (input.eventData ?? {}) as object }]
              : []),
          ],
        },
      },
      include: { events: { orderBy: { date: "desc" } } },
    });
    return toLegacyCustomer(created);
  }

  await prisma.customer.update({
    where: { id: existing.id },
    data: {
      name: input.name?.trim() || existing.name,
      phone: input.phone || existing.phone,
      city: input.city || existing.city,
      consent: input.consent === undefined ? existing.consent : input.consent,
      lastSeen: now,
      events: input.eventType
        ? { create: { type: input.eventType, date: now, data: (input.eventData ?? {}) as object } }
        : undefined,
    },
  });

  const refreshed = await prisma.customer.findUniqueOrThrow({
    where: { id: existing.id },
    include: { events: { orderBy: { date: "desc" }, take: 120 } },
  });
  return toLegacyCustomer(refreshed);
}

export async function lookupStoreCustomer(email: string) {
  const found = await prisma.customer.findUnique({
    where: { email: email.trim().toLowerCase() },
    select: { name: true, email: true, phone: true, city: true },
  });
  return found;
}

export async function trackStoreEvent(input: {
  type: string;
  data?: Record<string, unknown>;
  email?: string | null;
}) {
  const now = new Date();
  await prisma.analyticsEvent.create({
    data: { type: input.type, date: now, data: (input.data ?? {}) as object },
  });

  const site = await prisma.siteSettings.findUnique({ where: { id: 1 } });
  const payload = ((site?.data ?? {}) as Record<string, unknown>) || {};
  const events = Array.isArray(payload.analyticsEvents) ? [...(payload.analyticsEvents as unknown[])] : [];
  events.unshift({ type: input.type, date: now.toISOString(), data: input.data ?? {} });
  if (events.length > 300) events.length = 300;
  const data = { ...payload, analyticsEvents: events } as Prisma.InputJsonValue;
  await prisma.siteSettings.upsert({
    where: { id: 1 },
    create: { id: 1, data },
    update: { data },
  });

  if (input.email) {
    const customer = await prisma.customer.findUnique({ where: { email: input.email.trim().toLowerCase() } });
    if (customer) {
      await prisma.customer.update({
        where: { id: customer.id },
        data: {
          lastSeen: now,
          events: { create: { type: input.type, date: now, data: (input.data ?? {}) as object } },
        },
      });
    }
  }
}

export async function trackStoreVisit() {
  const today = new Date().toISOString().slice(0, 10);
  await prisma.dailyVisit.upsert({
    where: { date: today },
    create: { date: today, count: 1 },
    update: { count: { increment: 1 } },
  });
}
