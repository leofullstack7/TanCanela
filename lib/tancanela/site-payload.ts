import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { LegacyDb } from "@/lib/tancanela/legacy-types";

export type SitePayload = {
  content: Record<string, unknown>;
  settings: Record<string, unknown>;
  meta: LegacyDb["meta"];
  campaigns: unknown[];
  versions: LegacyDb["versions"];
  analyticsEvents: unknown[];
};

const DEFAULT_META: LegacyDb["meta"] = {
  schema: 1,
  createdAt: new Date().toISOString(),
  version: "1.0.0",
  versionCounter: 0,
  demo: false,
};

export async function readSitePayload(): Promise<SitePayload> {
  const site = await prisma.siteSettings.findUnique({ where: { id: 1 } });
  const data = (site?.data ?? {}) as Record<string, unknown>;
  return {
    content: (data.content as Record<string, unknown>) ?? {},
    settings: (data.settings as Record<string, unknown>) ?? {},
    meta: (data.meta as LegacyDb["meta"]) ?? { ...DEFAULT_META, createdAt: new Date().toISOString() },
    campaigns: (data.campaigns as unknown[]) ?? [],
    versions: (data.versions as LegacyDb["versions"]) ?? [],
    analyticsEvents: (data.analyticsEvents as unknown[]) ?? [],
  };
}

export async function writeSitePayload(payload: SitePayload): Promise<void> {
  const data = payload as unknown as Prisma.InputJsonValue;
  await prisma.siteSettings.upsert({
    where: { id: 1 },
    create: { id: 1, data },
    update: { data },
  });
}

export async function patchSitePayload(patch: Partial<SitePayload>): Promise<SitePayload> {
  const current = await readSitePayload();
  const next: SitePayload = { ...current, ...patch };
  await writeSitePayload(next);
  return next;
}

export function publicSettings(settings: Record<string, unknown>): Record<string, unknown> {
  const { adminPin: _pin, orderNotifyEmail: _notify, transferInfo: _transfer, ...rest } = settings;
  return {
    ...rest,
    aiEndpoint: typeof rest.aiEndpoint === "string" && rest.aiEndpoint ? rest.aiEndpoint : "/api/canela",
  };
}
