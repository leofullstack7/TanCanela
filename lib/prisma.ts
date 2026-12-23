import "@/lib/load-env";
import { PrismaClient } from "@prisma/client";

const PRISMA_CLIENT_GENERATION = "2026-12-07-tc-v1";

type PrismaGlobal = {
  prisma?: PrismaClient;
  prismaGeneration?: string;
};

const globalForPrisma = globalThis as unknown as PrismaGlobal;

function withNeonFriendlyParams(rawUrl: string | undefined): string | undefined {
  if (!rawUrl) return rawUrl;
  try {
    const u = new URL(rawUrl);
    if (!u.searchParams.has("connect_timeout")) u.searchParams.set("connect_timeout", "15");
    if (!u.searchParams.has("pool_timeout")) u.searchParams.set("pool_timeout", "30");
    if (u.hostname.includes("-pooler.") || u.searchParams.get("pgbouncer") === "true") {
      if (!u.searchParams.has("pgbouncer")) u.searchParams.set("pgbouncer", "true");
    }
    return u.toString();
  } catch {
    return rawUrl;
  }
}

function createPrismaClient(): PrismaClient {
  const url = withNeonFriendlyParams(process.env.DATABASE_URL);
  return new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    ...(url ? { datasources: { db: { url } } } : {}),
  });
}

export const prisma =
  globalForPrisma.prismaGeneration === PRISMA_CLIENT_GENERATION && globalForPrisma.prisma
    ? globalForPrisma.prisma
    : createPrismaClient();

globalForPrisma.prisma = prisma;
globalForPrisma.prismaGeneration = PRISMA_CLIENT_GENERATION;