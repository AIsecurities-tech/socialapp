/**
 * Reports whether caption and image generation can actually succeed in this
 * deployment, and says exactly which link in the chain is missing.
 *
 *   npx tsx --env-file-if-exists=.env scripts/diagnose-generation.mts
 *
 * Credential presence is reported as a boolean only — no key value is printed.
 */
import { prisma } from "@socialapp/db";

const OPERATIONS = ["TEXT_GENERATION", "IMAGE_GENERATION"] as const;

function mark(ok: boolean) {
  return ok ? "OK  " : "GAP ";
}

const providers = await prisma.aIProvider.findMany({
  orderBy: { priority: "asc" },
  select: { id: true, name: true, isActive: true, apiKeyEnvVar: true, capabilities: true },
});

console.log("=== AI providers ===");
if (providers.length === 0) console.log("GAP  no AIProvider rows exist — run npm run db:seed");
for (const provider of providers) {
  const keyPresent = provider.apiKeyEnvVar ? Boolean(process.env[provider.apiKeyEnvVar]) : false;
  const usable = provider.isActive && keyPresent;
  console.log(
    `${mark(usable)} ${provider.name.padEnd(12)} active=${provider.isActive} ` +
      `env=${provider.apiKeyEnvVar ?? "none"} present=${keyPresent} ` +
      `caps=${provider.capabilities.join("/")}`
  );
}

const plans = await prisma.plan.findMany({ select: { id: true, name: true } });
const rules = await prisma.aIRoutingRule.findMany({
  select: { planId: true, operation: true, primaryId: true, fallback1Id: true, fallback2Id: true },
});
const providerById = new Map(providers.map((provider) => [provider.id, provider]));

console.log("\n=== Routing rules (plan x operation) ===");
for (const plan of plans) {
  for (const operation of OPERATIONS) {
    const rule = rules.find((candidate) => candidate.planId === plan.id && candidate.operation === operation);
    if (!rule) {
      console.log(`${mark(false)} ${plan.name.padEnd(9)} ${operation.padEnd(17)} no rule — routeAIRequest throws ProviderNotConfiguredError`);
      continue;
    }
    const chain = [rule.primaryId, rule.fallback1Id, rule.fallback2Id].filter(Boolean) as string[];
    const usable = chain.filter((id) => {
      const provider = providerById.get(id);
      if (!provider?.isActive) return false;
      return provider.apiKeyEnvVar ? Boolean(process.env[provider.apiKeyEnvVar]) : false;
    });
    const names = chain.map((id) => providerById.get(id)?.name ?? id).join(" -> ");
    console.log(`${mark(usable.length > 0)} ${plan.name.padEnd(9)} ${operation.padEnd(17)} ${names}  usable=${usable.length}/${chain.length}`);
  }
}

console.log("\n=== Recent generation jobs ===");
const jobs = await prisma.job.findMany({
  orderBy: { createdAt: "desc" },
  take: 12,
  select: { id: true, type: true, status: true, attempts: true, error: true, createdAt: true },
});
if (jobs.length === 0) console.log("(none)");
for (const job of jobs) {
  console.log(
    `${job.status.padEnd(12)} ${job.type.padEnd(15)} attempts=${job.attempts} ` +
      `${job.createdAt.toISOString()} ${job.error ?? ""}`
  );
}

console.log("\n=== Output actually produced ===");
const [variants, media, requests] = await Promise.all([
  prisma.postVariant.count(),
  prisma.media.count(),
  prisma.aIRequest.groupBy({ by: ["status", "operation"], _count: { _all: true } }),
]);
console.log(`postVariant rows (captions): ${variants}`);
console.log(`media rows (images):         ${media}`);
for (const row of requests) {
  console.log(`aIRequest ${row.operation.padEnd(17)} ${row.status.padEnd(14)} ${row._count._all}`);
}

console.log("\n=== Queue ===");
console.log(`REDIS_URL present: ${Boolean(process.env.REDIS_URL)}`);

await prisma.$disconnect();
