import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_SETUP_EMAIL;
  const password = process.env.ADMIN_SETUP_PASSWORD;
  const name = process.env.ADMIN_SETUP_NAME || "WAVYLOKA Admin";

  if (!email || !password) {
    console.error(
      "ERROR: ADMIN_SETUP_EMAIL and ADMIN_SETUP_PASSWORD environment variables are required.\n" +
        "Example (PowerShell): $env:ADMIN_SETUP_EMAIL='admin@example.com'; $env:ADMIN_SETUP_PASSWORD='StrongPassword123!'; npm run setup:admin"
    );
    process.exit(1);
  }

  if (password.length < 10) {
    console.error("ERROR: ADMIN_SETUP_PASSWORD must be at least 10 characters long.");
    process.exit(1);
  }

  const superRole = await prisma.adminRole.findUnique({ where: { code: "SUPER_ADMIN" } });
  if (!superRole) {
    console.error("ERROR: Admin roles not seeded yet. Run `npx prisma db seed` first.");
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.upsert({
    where: { email: email.toLowerCase() },
    update: {
      name,
      passwordHash,
      role: "ADMIN",
      status: "ACTIVE",
    },
    create: {
      email: email.toLowerCase(),
      name,
      passwordHash,
      role: "ADMIN",
      status: "ACTIVE",
      profile: { create: {} },
      preferences: { create: { language: "th", currency: "THB" } },
    },
  });

  await prisma.adminUser.upsert({
    where: { userId: user.id },
    update: { roleId: superRole.id },
    create: { userId: user.id, roleId: superRole.id },
  });

  await prisma.auditLog.create({
    data: {
      actorId: user.id,
      action: "ADMIN_ACCOUNT_PROVISIONED",
      entityType: "User",
      entityId: user.id,
      metadata: JSON.stringify({ method: "CLI_SETUP_ENV" }),
    },
  });

  console.log(`Admin account provisioned securely for: ${user.email}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
