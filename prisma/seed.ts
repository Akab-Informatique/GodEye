import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { MODULES } from "../src/lib/modules";

const db = new PrismaClient();

async function main() {
  const role = await db.role.upsert({
    where: { name: "Administrator" },
    update: {},
    create: { name: "Administrator", description: "Full access", system: true },
  });
  const grants = MODULES.flatMap((m) => m.actions.map((a) => ({ roleId: role.id, module: m.key, action: a })));
  await db.permission.createMany({ data: grants, skipDuplicates: true });

  await db.site.upsert({
    where: { code: "steamatic-vsl" },
    update: {},
    create: { code: "steamatic-vsl", name: "Steamatic Ville Saint-Laurent" },
  });

  const email = (process.env.SEED_ADMIN_EMAIL ?? "admin@example.com").toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD ?? "change-me-now";
  await db.user.upsert({
    where: { email },
    update: {},
    create: { email, name: "Administrator", passwordHash: await bcrypt.hash(password, 12), roleId: role.id },
  });
  console.log(`Seeded admin ${email}`);
}

main().finally(() => db.$disconnect());
