import "@/lib/load-env";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { prisma } from "@/lib/prisma";
import { importLegacySnapshot } from "@/lib/tancanela/import-legacy-snapshot";
import type { LegacyDb } from "@/lib/tancanela/legacy-types";

async function main() {
  const file = process.argv[2];
  if (!file) {
    console.error("Uso: npm run import:backup -- ruta/al/respaldo.json");
    process.exit(1);
  }
  const raw = readFileSync(resolve(file), "utf8");
  const db = JSON.parse(raw) as LegacyDb;
  if (!db?.meta || !Array.isArray(db.products)) {
    throw new Error("El archivo no parece un respaldo de Tan Canela");
  }
  if (db.settings) delete (db.settings as Record<string, unknown>).adminPin;
  await importLegacySnapshot(db);
  console.log(`Importados ${db.products.length} productos, ${db.customers?.length ?? 0} clientes y ${db.orders?.length ?? 0} pedidos.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
