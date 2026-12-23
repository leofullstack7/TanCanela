import "@/lib/load-env";
import { prisma } from "@/lib/prisma";
import { buildLegacyDb } from "@/lib/tancanela/build-legacy-db";
import { importLegacySnapshot } from "@/lib/tancanela/import-legacy-snapshot";

async function main() {
  const db = await buildLegacyDb();
  db.customers = db.customers.filter((c) => !c.demo);
  db.orders = db.orders.filter((o) => !o.demo);
  db.meta.demo = false;
  await importLegacySnapshot(db);
  console.log("Datos demo eliminados (clientes y pedidos marcados demo).");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());