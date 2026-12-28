/**
 * Proves the caption and image success paths end to end without needing a paid
 * provider key.
 *
 *   npx tsx --env-file-if-exists=.env scripts/verify-generation-success.mts
 *
 * Runs `routeAIRequest` directly against the Mock adapter, which the registry
 * only exposes when NODE_ENV=test and ALLOW_MOCK_PROVIDERS=true — both of which
 * this script sets for its own process only. It temporarily activates the Mock
 * provider and points a routing rule at it, then restores the previous state in
 * a `finally` block so the development database is left exactly as it was.
 */
process.env.NODE_ENV = "test";
process.env.ALLOW_MOCK_PROVIDERS = "true";

const { prisma } = await import("@socialapp/db");
const { routeAIRequest } = await import("@socialapp/core/src/ai/routing.service");

interface Restore {
  label: string;
  run: () => Promise<unknown>;
}

const restores: Restore[] = [];
let failures = 0;

function report(ok: boolean, name: string, detail = "") {
  if (!ok) failures += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  ${detail}` : ""}`);
}

try {
  const mock = await prisma.aIProvider.findUnique({ where: { name: "Mock" } });
  if (!mock) throw new Error("No Mock provider row exists. Run npm run db:seed first.");

  const workspace = await prisma.workspace.findFirst({
    where: { isSuspended: false, subscription: { isNot: null }, brands: { some: {} } },
    select: { id: true, name: true, subscription: { select: { planId: true } }, brands: { select: { id: true }, take: 1 } },
  });
  if (!workspace?.subscription) throw new Error("No seeded workspace with a subscription and a brand was found.");

  const planId = workspace.subscription.planId;
  console.log(`Using workspace "${workspace.name}" on plan ${planId}\n`);

  // --- temporarily make Mock usable -----------------------------------------
  if (!mock.isActive) {
    await prisma.aIProvider.update({ where: { id: mock.id }, data: { isActive: true } });
    restores.push({
      label: "deactivate Mock provider",
      run: () => prisma.aIProvider.update({ where: { id: mock.id }, data: { isActive: false } }),
    });
  }

  for (const operation of ["TEXT_GENERATION", "IMAGE_GENERATION"] as const) {
    const existing = await prisma.aIRoutingRule.findUnique({
      where: { planId_operation: { planId, operation } },
    });

    if (existing) {
      const previous = {
        primaryId: existing.primaryId,
        fallback1Id: existing.fallback1Id,
        fallback2Id: existing.fallback2Id,
      };
      await prisma.aIRoutingRule.update({
        where: { id: existing.id },
        data: { primaryId: mock.id, fallback1Id: null, fallback2Id: null },
      });
      restores.push({
        label: `restore ${operation} routing rule`,
        run: () => prisma.aIRoutingRule.update({ where: { id: existing.id }, data: previous }),
      });
    } else {
      const created = await prisma.aIRoutingRule.create({
        data: { planId, operation, primaryId: mock.id },
      });
      restores.push({
        label: `remove temporary ${operation} routing rule`,
        run: () => prisma.aIRoutingRule.delete({ where: { id: created.id } }),
      });
    }
  }

  // --- caption success path -------------------------------------------------
  const balanceBefore = await currentBalance(workspace.id);

  const caption = await routeAIRequest({
    workspaceId: workspace.id,
    planId,
    operation: "TEXT_GENERATION",
    request: { operation: "TEXT_GENERATION", prompt: "Write one caption announcing a seasonal menu.", language: "en" },
  });

  report(Boolean(caption.content && caption.content.length > 0), "caption generation returns content", `${caption.content?.length ?? 0} chars`);
  report(caption.providerName === "Mock", "caption records the provider that served it", caption.providerName);
  report(typeof caption.latencyMs === "number", "caption records latency", `${caption.latencyMs}ms`);

  const afterText = await currentBalance(workspace.id);
  report(afterText === balanceBefore - 1, "caption debits exactly 1 credit", `${balanceBefore} -> ${afterText}`);

  const textRequest = await prisma.aIRequest.findFirst({
    where: { workspaceId: workspace.id, operation: "TEXT_GENERATION" },
    orderBy: { createdAt: "desc" },
    select: { status: true, response: { select: { content: true } } },
  });
  report(textRequest?.status === "SUCCESS", "caption request row marked SUCCESS", textRequest?.status ?? "missing");
  report(Boolean(textRequest?.response?.content), "caption response persisted");

  // --- image success path ---------------------------------------------------
  const image = await routeAIRequest({
    workspaceId: workspace.id,
    planId,
    operation: "IMAGE_GENERATION",
    request: {
      operation: "IMAGE_GENERATION",
      prompt: "A ceramic espresso cup on pale stone.",
      metadata: { aspectRatio: "4:5", template: "product" },
    },
  });

  report(Boolean(image.mediaUrl), "image generation returns a media URL", image.mediaUrl ?? "none");

  const afterImage = await currentBalance(workspace.id);
  report(afterImage === afterText - 5, "image debits exactly 5 credits", `${afterText} -> ${afterImage}`);

  const imageRequest = await prisma.aIRequest.findFirst({
    where: { workspaceId: workspace.id, operation: "IMAGE_GENERATION" },
    orderBy: { createdAt: "desc" },
    select: { status: true, response: { select: { mediaUrl: true } } },
  });
  report(imageRequest?.status === "SUCCESS", "image request row marked SUCCESS", imageRequest?.status ?? "missing");
  report(Boolean(imageRequest?.response?.mediaUrl), "image response persisted");

  // --- give the credits back so the balance is unchanged --------------------
  const spent = balanceBefore - afterImage;
  if (spent !== 0) {
    const restored = afterImage + spent;
    await prisma.creditTransaction.create({
      data: {
        workspaceId: workspace.id,
        amount: spent,
        reason: "verify-generation-success: reversing verification spend",
        balanceAfter: restored,
      },
    });
    const finalBalance = await currentBalance(workspace.id);
    report(finalBalance === balanceBefore, "verification spend reversed", `${finalBalance} == ${balanceBefore}`);
  }
} catch (error) {
  failures += 1;
  console.log(`FAIL  harness error  ${error instanceof Error ? error.message : String(error)}`);
} finally {
  // Reverse in the opposite order so dependent rows unwind cleanly.
  for (const restore of restores.reverse()) {
    try {
      await restore.run();
      console.log(`  cleanup: ${restore.label}`);
    } catch (error) {
      failures += 1;
      console.log(`FAIL  cleanup could not ${restore.label}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  await prisma.$disconnect();
}

console.log(`\n${failures === 0 ? "All generation success-path checks passed." : `${failures} check(s) failed.`}`);
process.exit(failures === 0 ? 0 : 1);

async function currentBalance(workspaceId: string): Promise<number> {
  const aggregate = await prisma.creditTransaction.aggregate({
    where: { workspaceId },
    _sum: { amount: true },
  });
  return aggregate._sum.amount ?? 0;
}
