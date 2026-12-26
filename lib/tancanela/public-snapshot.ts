import { buildLegacyDb } from "@/lib/tancanela/build-legacy-db";
import { buildDefaultSnapshot } from "@/lib/tancanela/seed-default";
import type { LegacyDb } from "@/lib/tancanela/legacy-types";
import { publicSettings } from "@/lib/tancanela/site-payload";

/** Snapshot público: catálogo, contenido y reglas de precio. Sin CRM, pedidos ni historial. */
export function toPublicSnapshot(db: LegacyDb): LegacyDb {
  return {
    meta: { ...db.meta, demo: false },
    settings: publicSettings(db.settings ?? {}),
    content: db.content ?? {},
    products: (db.products ?? []).filter((p) => p.active !== false),
    attributeLibrary: db.attributeLibrary ?? [],
    stockMoves: [],
    customers: [],
    orders: [],
    coupons: (db.coupons ?? []).filter((c) => c.active !== false),
    discounts: (db.discounts ?? []).filter((d) => d.active !== false),
    campaigns: [],
    versions: [],
    analytics: { visits: [], events: [] },
  };
}

export async function buildPublicSnapshot(): Promise<LegacyDb> {
  if (!process.env.DATABASE_URL) {
    return toPublicSnapshot(buildDefaultSnapshot());
  }
  return toPublicSnapshot(await buildLegacyDb());
}
