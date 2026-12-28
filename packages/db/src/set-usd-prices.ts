import { prisma } from "./index";

/** Idempotent: sets USD prices and retires the FREE plan row. Never deletes. */
const USD: Record<string, number> = { STARTER: 2900, PRO: 5900, PREMIUM: 8900 };

async function main() {
  for (const [name, priceMonthlyUsdCents] of Object.entries(USD)) {
    const result = await prisma.plan.updateMany({ where: { name }, data: { priceMonthlyUsdCents } });
    console.log(`${name}: ${result.count} row(s) updated`);
  }
  const free = await prisma.plan.updateMany({ where: { name: "FREE" }, data: { isActive: false } });
  console.log(`FREE: ${free.count} row(s) deactivated`);
}

main().finally(() => prisma.$disconnect());