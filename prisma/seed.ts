import "@/lib/load-env";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { buildDefaultSnapshot } from "@/lib/tancanela/seed-default";
import { importLegacySnapshot } from "@/lib/tancanela/import-legacy-snapshot";

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL?.trim() || "admin@tancanela.local";
  const password = process.env.SEED_ADMIN_PASSWORD?.trim() || "CambiaEstaClave123!";
  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.user.upsert({
    where: { email },
    update: { role: "ADMIN", passwordHash, name: "Admin Tan Canela" },
    create: { email, role: "ADMIN", passwordHash, name: "Admin Tan Canela" },
  });

  const productCount = await prisma.product.count();
  if (productCount === 0) {
    await importLegacySnapshot(buildDefaultSnapshot());
    console.log("Seed: catálogo y datos demo importados.");
  } else {
    console.log("Seed: catálogo ya existe, se omite importación.");
  }

  await prisma.catalogVersionMeta.upsert({
    where: { id: 1 },
    create: { id: 1, currentVersionNumber: 1, headVersionNumber: 1 },
    update: {},
  });

  const baseline = await prisma.catalogVersion.findFirst({ where: { number: 1 } });
  if (!baseline) {
    await prisma.catalogVersion.create({
      data: {
        number: 1,
        label: "v1.0.0",
        summary: "Estado inicial del catálogo Tan Canela",
        isBaseline: true,
        createdBy: email,
      },
    });
  }

  console.log(`Admin: ${email}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });