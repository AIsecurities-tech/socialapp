/**
 * Phase: multi-tenant isolation between two real workspaces.
 *
 * Workspace A = Bellavista Trattoria, Workspace B = IronCore Fitness.
 * Both sessions are obtained by real HTTP logins. Every attack is a real HTTP
 * request carrying A's genuine session cookie and B's genuine resource ids.
 *
 * Prisma is used only to (a) create fixtures B legitimately owns and (b) read
 * B's state before and after the attack run. It is never used to bypass a guard
 * under test.
 */
import { prisma } from "@socialapp/db";
import {
  CREDS,
  Client,
  WEB,
  expectStatus,
  expectTrue,
  info,
  loginCustomer,
  phase,
  record,
  requireEnv,
  summary,
  truncate,
} from "./lib.mts";

requireEnv();

phase("Tenant setup - two real workspaces");

const A = await loginCustomer("A", CREDS.a.email, CREDS.a.password);
const B = await loginCustomer("B", CREDS.b.email, CREDS.b.password);

expectTrue(
  "two distinct workspaces resolved",
  A.workspaceId !== B.workspaceId && A.brandId !== B.brandId,
  "different workspaceId and brandId",
  `A=${A.workspaceId}/${A.brandId}  B=${B.workspaceId}/${B.brandId}`
);
info("workspace A", `${A.workspaceName} ws=${A.workspaceId} brand=${A.brandId}`);
info("workspace B", `${B.workspaceName} ws=${B.workspaceId} brand=${B.brandId}`);

// -------------------------------------------------------------- fixtures ----
// Resources B owns. Automation/product are created directly because the STARTER
// plan gates automation creation through the API; the isolation guard under test
// is the read/update/delete path, not the creation path.
const bAutomation = await prisma.automation.upsert({
  where: { id: "e2e-b-automation" },
  create: {
    id: "e2e-b-automation",
    brandId: B.brandId,
    name: "E2E-B-Automation",
    cronExpr: "0 8 * * 1",
    recipe: { contentType: "PROMOTIONAL", platform: "INSTAGRAM", count: 1, objective: "tenant isolation fixture" },
    isActive: true,
  },
  update: { isActive: true, name: "E2E-B-Automation" },
});
const bProduct = await prisma.product.upsert({
  where: { id: "e2e-b-product" },
  create: { id: "e2e-b-product", brandId: B.brandId, name: "E2E-B-Product", description: "fixture" },
  update: { name: "E2E-B-Product" },
});

const bPosts = await prisma.post.findMany({
  where: { brandId: B.brandId },
  select: { id: true, status: true },
  orderBy: { createdAt: "asc" },
});
const bReview = bPosts.find((p) => p.status === "REVIEW") ?? bPosts[0];
const bApproved = bPosts.find((p) => p.status === "APPROVED") ?? bPosts[0];
const bVariant = await prisma.postVariant.findFirst({ where: { postId: bReview.id }, select: { id: true } });
const bSocial = await prisma.socialAccount.findFirst({ where: { brandId: B.brandId }, select: { id: true } });

info(
  "workspace B fixtures",
  `posts=${bPosts.map((p) => `${p.id}:${p.status}`).join(",")} automation=${bAutomation.id} product=${bProduct.id} variant=${bVariant?.id ?? "none"}`
);

/** Full snapshot of everything in B that an attack could plausibly mutate. */
async function snapshotB() {
  const [posts, variants, automations, products, brand, knowledge, socials, credits] = await Promise.all([
    prisma.post.findMany({
      where: { brandId: B.brandId },
      select: { id: true, status: true, scheduledAt: true, updatedAt: true },
      orderBy: { id: "asc" },
    }),
    prisma.postVariant.findMany({
      where: { post: { brandId: B.brandId } },
      select: { id: true, caption: true, hashtags: true, isSelected: true, socialAccountId: true },
      orderBy: { id: "asc" },
    }),
    prisma.automation.findMany({
      where: { brandId: B.brandId },
      select: { id: true, name: true, isActive: true, cronExpr: true },
      orderBy: { id: "asc" },
    }),
    prisma.product.findMany({ where: { brandId: B.brandId }, select: { id: true, name: true }, orderBy: { id: "asc" } }),
    prisma.brand.findUnique({
      where: { id: B.brandId },
      select: { id: true, name: true, industry: true, location: true, description: true, tone: true, targetAudience: true },
    }),
    prisma.brandKnowledge.findFirst({
      where: { brandId: B.brandId },
      select: { wordsToUse: true, wordsToAvoid: true, brandRules: true, services: true, offers: true },
    }),
    prisma.socialAccount.findMany({
      where: { brandId: B.brandId },
      select: { id: true, platform: true, status: true, externalId: true },
      orderBy: { id: "asc" },
    }),
    prisma.creditTransaction.aggregate({ where: { workspaceId: B.workspaceId }, _sum: { amount: true }, _count: true }),
  ]);
  return JSON.stringify({ posts, variants, automations, products, brand, knowledge, socials, credits });
}

const before = await snapshotB();

// ------------------------------------------------------- attack matrix ------
phase("Cross-workspace attacks: A's session against B's resources");

const future = new Date(Date.now() + 7 * 86_400_000).toISOString();

interface Attack {
  name: string;
  run: () => Promise<{ status: number; text: string }>;
  allow: number[];
}

const attacks: Attack[] = [
  // --- brand-scoped read with a forged brandId -----------------------------
  {
    name: "GET /api/posts?brandId=<B brand>",
    allow: [403, 404],
    run: () => A.client.get(`/api/posts?brandId=${B.brandId}`),
  },
  // --- AI generation targeting B's brand -----------------------------------
  {
    name: "POST /api/ai/generate with B brandId",
    allow: [403, 404],
    run: () =>
      A.client.post("/api/ai/generate", {
        brandId: B.brandId,
        contentType: "PROMOTIONAL",
        platform: "INSTAGRAM",
        objective: "cross-tenant generation attempt",
      }),
  },
  {
    name: "POST /api/ai/images/generate with B brandId",
    allow: [403, 404],
    run: () =>
      A.client.post("/api/ai/images/generate", {
        brandId: B.brandId,
        template: "product",
        ratio: "1:1",
        prompt: "cross-tenant image generation attempt",
      }),
  },
  {
    name: "POST /api/ai/bulk-generate with B brandId",
    allow: [400, 403, 404],
    run: () =>
      A.client.post("/api/ai/bulk-generate", {
        brandId: B.brandId,
        contentType: "PROMOTIONAL",
        platform: "INSTAGRAM",
        objective: "cross-tenant bulk attempt",
        count: 2,
      }),
  },
  // --- post state machine on B's posts -------------------------------------
  {
    name: "PATCH /api/posts/<B post> (select variant)",
    allow: [403, 404],
    run: () => A.client.patch(`/api/posts/${bReview.id}`, { variantId: bVariant?.id ?? "missing-variant" }),
  },
  {
    name: "POST /api/posts/<B post>/approve",
    allow: [403, 404],
    run: () => A.client.post(`/api/posts/${bReview.id}/approve`, {}),
  },
  {
    name: "POST /api/posts/<B post>/reject",
    allow: [403, 404],
    run: () => A.client.post(`/api/posts/${bReview.id}/reject`, {}),
  },
  {
    name: "POST /api/posts/<B approved post>/schedule",
    allow: [403, 404],
    run: () => A.client.post(`/api/posts/${bApproved.id}/schedule`, { scheduledAt: future }),
  },
  {
    name: "POST /api/posts/<B approved post>/publish",
    allow: [403, 404],
    run: () => A.client.post(`/api/posts/${bApproved.id}/publish`, {}),
  },
  // --- automations ---------------------------------------------------------
  {
    name: "PATCH /api/automations/<B automation> (disable)",
    allow: [403, 404],
    run: () => A.client.patch(`/api/automations/${bAutomation.id}`, { isActive: false }),
  },
  {
    name: "DELETE /api/automations/<B automation>",
    allow: [403, 404],
    run: () => A.client.del(`/api/automations/${bAutomation.id}`),
  },
  // --- scheduling by variant id -------------------------------------------
  {
    name: "POST /api/schedule with B postVariantId",
    allow: [403, 404],
    run: () =>
      A.client.post("/api/schedule", { action: "schedule", postVariantId: bVariant?.id ?? "missing", scheduledAt: future }),
  },
  {
    name: "POST /api/schedule cancel with B postVariantId",
    allow: [403, 404],
    run: () => A.client.post("/api/schedule", { action: "cancel", postVariantId: bVariant?.id ?? "missing" }),
  },
  {
    name: "POST /api/schedule with a non-existent postVariantId",
    allow: [403, 404],
    run: () =>
      A.client.post("/api/schedule", { action: "schedule", postVariantId: "does-not-exist", scheduledAt: future }),
  },
  // --- bulk action over B's post ids ---------------------------------------
  {
    name: "POST /api/posts/bulk APPROVE over B post ids",
    allow: [200, 403, 404],
    run: () => A.client.post("/api/posts/bulk", { action: "APPROVE", postIds: bPosts.map((p) => p.id) }),
  },
];

let attackFailures = 0;
for (const attack of attacks) {
  const res = await attack.run();
  const pass = attack.allow.includes(res.status);
  record(
    attack.name,
    pass ? "PASS" : "FAIL",
    `HTTP ${attack.allow.join("/")} (authorization-safe)`,
    `HTTP ${res.status}`,
    truncate(res.text, 200)
  );
  if (!pass) attackFailures += 1;
}

// Internal sentinel error strings must never reach the client.
{
  const res = await A.client.post("/api/schedule", {
    action: "schedule",
    postVariantId: bVariant?.id ?? "missing",
    scheduledAt: future,
  });
  const leaksSentinel = /UNAUTHORIZED_WORKSPACE|CANNOT_SCHEDULE|CANNOT_CANCEL|prisma|P2025/i.test(res.text);
  expectTrue(
    "cross-tenant schedule response leaks no internal error sentinel",
    !leaksSentinel,
    "neutral client-facing message",
    truncate(res.text, 160)
  );
}

// The bulk endpoint returns 200 by design; it must report zero updates.
{
  const res = await A.client.post("/api/posts/bulk", { action: "APPROVE", postIds: bPosts.map((p) => p.id) });
  const body = res.json as { updated?: number; notFound?: number } | null;
  expectTrue(
    "bulk approve over B's posts updates nothing and reports them not found",
    res.status === 200 && body?.updated === 0 && body?.notFound === bPosts.length,
    `updated=0 notFound=${bPosts.length}`,
    `HTTP ${res.status} ${truncate(res.text, 160)}`
  );
}

// --------------------------------------------------- no leakage on reads ----
phase("Read isolation: B's identifiers must never appear in A's responses");

const bIdentifiers = [
  B.workspaceId,
  B.brandId,
  bAutomation.id,
  bProduct.id,
  ...bPosts.map((p) => p.id),
  ...(bSocial ? [bSocial.id] : []),
  "IronCore",
];

const readRoutes = [
  "/api/auth/me",
  "/api/workspace/overview",
  "/api/posts",
  "/api/brand",
  "/api/business-profile",
  "/api/products",
  "/api/offers",
  "/api/automations",
  "/api/social/accounts",
  "/api/analytics/summary",
  "/api/billing/summary",
  "/api/audit",
  "/api/ai/readiness",
  "/api/ai-marketing/campaigns",
];

for (const route of readRoutes) {
  const res = await A.client.get(route);
  if (res.status !== 200) {
    record(`read ${route}`, "INFO", "HTTP 200 for leak inspection", `HTTP ${res.status} ${truncate(res.text, 120)}`);
    continue;
  }
  const leaked = bIdentifiers.filter((id) => res.text.includes(id));
  record(
    `read ${route} leaks no workspace B identifier`,
    leaked.length === 0 ? "PASS" : "FAIL",
    "no B identifier in body",
    leaked.length === 0 ? "none found" : `LEAKED: ${leaked.join(", ")}`
  );
  if (leaked.length > 0) attackFailures += 1;
}

// Audit trail scoped by a foreign postId must not reveal foreign entries.
{
  const res = await A.client.get(`/api/audit?postId=${bReview.id}`);
  const body = res.json as { entries?: unknown[] } | null;
  expectTrue(
    "GET /api/audit?postId=<B post> returns no entries",
    res.status === 200 && Array.isArray(body?.entries) && body!.entries!.length === 0,
    "200 with 0 entries",
    `HTTP ${res.status} entries=${Array.isArray(body?.entries) ? body!.entries!.length : "n/a"}`
  );
}

// A job belonging to B must not be readable by A.
{
  const bJob = await prisma.job.findFirst({ where: { workspaceId: B.workspaceId }, select: { id: true } });
  if (bJob) {
    const res = await A.client.get(`/api/ai/jobs/${bJob.id}`);
    expectStatus("GET /api/ai/jobs/<B job> is not readable by A", res, [403, 404]);
  } else {
    record("GET /api/ai/jobs/<B job>", "INFO", "a job owned by B", "workspace B has no Job rows yet; covered in phase 03");
  }
}

// ---------------------------------------------------- state unchanged -------
phase("Workspace B state after the attack run");

const after = await snapshotB();
expectTrue(
  "workspace B database state is byte-identical before and after all attacks",
  before === after,
  "identical snapshot",
  before === after ? "identical" : "MUTATED - see diff below"
);
if (before !== after) {
  console.log("BEFORE:", before);
  console.log("AFTER :", after);
  attackFailures += 1;
}

// B can still legitimately operate on its own resources (guards are not just
// globally denying everything).
phase("Positive control: B operates on its own resources");

{
  const own = await B.client.get("/api/posts");
  expectStatus("B reads its own posts", own, 200);
  const containsOwn = bPosts.some((p) => own.text.includes(p.id));
  expectTrue("B's own post ids are present in B's own response", containsOwn, "own ids present", String(containsOwn));

  const ownAuto = await B.client.patch(`/api/automations/${bAutomation.id}`, { isActive: false });
  expectStatus("B can PATCH its own automation", ownAuto, 200);
  await B.client.patch(`/api/automations/${bAutomation.id}`, { isActive: true });

  const ownBrandScoped = await B.client.get(`/api/posts?brandId=${B.brandId}`);
  expectStatus("B can read posts scoped to its own brandId", ownBrandScoped, 200);
}

// ---------------------------------------------------------------- cleanup ---
await prisma.automation.delete({ where: { id: "e2e-b-automation" } }).catch(() => undefined);
await prisma.product.delete({ where: { id: "e2e-b-product" } }).catch(() => undefined);
await prisma.$disconnect();

process.exit(summary("02-tenant") > 0 ? 1 : 0);
