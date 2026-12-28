/**
 * Phase: customer image generation, end to end, plus the admin -> customer
 * feature-flag propagation that gates it.
 *
 * This phase also covers the "intentional failure" requirement: the image
 * provider chain is exercised for real, and whatever terminal state it reaches
 * (SUCCESS, or a bounded controlled failure) is asserted rather than assumed.
 *
 * The flag is restored to its original value at the end regardless of outcome.
 */
import { prisma } from "@socialapp/db";
import { imageGenerationQueue } from "@socialapp/core/src/queue/queues";
import {
  CREDS,
  expectStatus,
  expectTrue,
  info,
  loginAdmin,
  loginCustomer,
  phase,
  record,
  requireEnv,
  sleep,
  summary,
  truncate,
} from "./lib.mts";

requireEnv();

const FLAG = "client.image_generation";

const A = await loginCustomer("A", CREDS.a.email, CREDS.a.password);
const admin = await loginAdmin();

phase("Admin feature-flag control plane");

const flagsRes = await admin.get("/api/feature-flags");
expectStatus("admin GET /api/feature-flags", flagsRes, 200);
const originalRow = await prisma.featureFlag.findUnique({ where: { key: FLAG } });
info("original flag state", `${FLAG} isEnabled=${originalRow?.isEnabled} scopedWorkspaces=${originalRow?.workspaceIds.length ?? 0}`);

// Customer is blocked while the flag is off.
if (originalRow && !originalRow.isEnabled) {
  const blocked = await A.client.post("/api/ai/images/generate", {
    template: "product",
    ratio: "1:1",
    prompt: "flag-off probe",
  });
  expectStatus("customer image generation refused while the flag is off", blocked, 403);
  expectTrue(
    "refusal carries FEATURE_DISABLED",
    (blocked.json as { code?: string } | null)?.code === "FEATURE_DISABLED",
    "code FEATURE_DISABLED",
    truncate(blocked.text, 140)
  );
}

// Enable it through the real admin API (SUPER_ADMIN required).
const enable = await admin.patch("/api/feature-flags", { key: FLAG, isEnabled: true, workspaceIds: [] });
expectStatus("admin PATCH enables the flag", enable, 200);

const afterWrite = await prisma.featureFlag.findUnique({ where: { key: FLAG } });
expectTrue(
  "admin write persisted to the database",
  afterWrite?.isEnabled === true,
  "isEnabled=true",
  `isEnabled=${afterWrite?.isEnabled} updatedBy=${afterWrite?.updatedBy}`
);
{
  const auditRow = await prisma.auditLog.findFirst({
    where: { action: "admin.flag_enabled" },
    orderBy: { createdAt: "desc" },
  });
  expectTrue(
    "admin action wrote an audit log entry with the acting admin",
    Boolean(auditRow) && JSON.stringify(auditRow!.metadata).includes("adminEmail"),
    "audit row naming the admin",
    truncate(JSON.stringify(auditRow?.metadata ?? {}), 200)
  );
}

let restored = false;
async function restoreFlag() {
  if (restored) return;
  restored = true;
  if (!originalRow) return;
  await prisma.featureFlag.update({
    where: { key: FLAG },
    data: { isEnabled: originalRow.isEnabled, workspaceIds: originalRow.workspaceIds },
  });
  const check = await prisma.featureFlag.findUnique({ where: { key: FLAG } });
  info("flag restored", `${FLAG} isEnabled=${check?.isEnabled}`);
}

try {
  phase("Real end-to-end image generation");

  const creditsBefore = await prisma.creditTransaction.aggregate({
    where: { workspaceId: A.workspaceId },
    _sum: { amount: true },
    _count: true,
  });
  const mediaBefore = await prisma.media.count({ where: { post: { brandId: A.brandId } } });
  info("state before", `creditBalance=${creditsBefore._sum.amount ?? 0} mediaRows=${mediaBefore}`);

  const imageRule = await prisma.aIRoutingRule.findUnique({
    where: {
      planId_operation: {
        planId: (await prisma.subscription.findUniqueOrThrow({ where: { workspaceId: A.workspaceId } })).planId,
        operation: "IMAGE_GENERATION",
      },
    },
    include: { primary: true },
  });
  info("image routing chain primary", `${imageRule?.primary.name} active=${imageRule?.primary.isActive}`);

  const started = Date.now();
  const res = await A.client.post("/api/ai/images/generate", {
    template: "product",
    ratio: "1:1",
    prompt: "A ceramic espresso cup on a walnut counter, controlled studio light, shallow depth of field",
  });
  expectStatus("POST /api/ai/images/generate accepted once the flag is on", res, 202);

  if (res.status !== 202) {
    record("image generation run", "BLOCKED", "202 accepted", truncate(res.text, 200));
  } else {
    const q = res.json as { jobId: string; postId: string };
    info("image job", `jobId=${q.jobId} postId=${q.postId}`);

    let status = "UNKNOWN";
    let attempts = 0;
    let lastBody = "";
    const deadline = Date.now() + 240_000;
    while (Date.now() < deadline) {
      const poll = await A.client.get(`/api/ai/jobs/${q.jobId}`);
      lastBody = poll.text;
      const body = poll.json as { job?: { status: string; attempts: number } };
      status = body.job?.status ?? "UNKNOWN";
      attempts = body.job?.attempts ?? 0;
      if (["SUCCESS", "FAILED", "DEAD_LETTER"].includes(status)) break;
      await sleep(2500);
    }
    const elapsed = Date.now() - started;

    info("image job terminal state", `${status} after ${attempts} attempts in ${elapsed}ms`);
    info("image job final response", truncate(lastBody, 320));

    expectTrue(
      "image job reaches a terminal state and never hangs",
      ["SUCCESS", "FAILED", "DEAD_LETTER"].includes(status),
      "SUCCESS | FAILED | DEAD_LETTER",
      `${status} after ${elapsed}ms`
    );
    expectTrue(
      "retries stay within the configured maximum of 5 attempts",
      attempts <= 5,
      "attempts <= 5",
      `attempts=${attempts}`
    );

    const post = await prisma.post.findUnique({ where: { id: q.postId }, include: { media: true } });
    const creditsAfter = await prisma.creditTransaction.aggregate({
      where: { workspaceId: A.workspaceId },
      _sum: { amount: true },
      _count: true,
    });
    const delta = (creditsAfter._sum.amount ?? 0) - (creditsBefore._sum.amount ?? 0);

    if (status === "SUCCESS") {
      expectTrue("Post moved to REVIEW after image generation", post?.status === "REVIEW", "REVIEW", String(post?.status));
      expectTrue(
        "a Media row was persisted with a provider asset URL",
        Boolean(post?.media.length) && Boolean(post!.media[0].url),
        "1+ media row with url",
        `media=${post?.media.length} url=${truncate(post?.media[0]?.url ?? "", 90)} provider=${post?.media[0]?.provider}`
      );
      const aiReq = await prisma.aIRequest.findFirst({
        where: { workspaceId: A.workspaceId, operation: "IMAGE_GENERATION" },
        orderBy: { createdAt: "desc" },
        include: { response: true },
      });
      const usedProvider = aiReq?.providerId
        ? await prisma.aIProvider.findUnique({ where: { id: aiReq.providerId }, select: { name: true } })
        : null;
      expectTrue(
        "AIRequest for IMAGE_GENERATION recorded as successful",
        aiReq?.status === "SUCCESS" || aiReq?.status === "FALLBACK_USED",
        "SUCCESS or FALLBACK_USED",
        `status=${aiReq?.status} provider=${usedProvider?.name} model=${aiReq?.modelName}`
      );
      expectTrue(
        "the image provider used is real, not Mock",
        Boolean(usedProvider?.name) && usedProvider!.name !== "Mock",
        "any provider except Mock",
        `provider=${usedProvider?.name}`
      );
      info(
        "REAL IMAGE PROVIDER EVIDENCE",
        `provider=${usedProvider?.name} model=${aiReq?.modelName} latencyMs=${aiReq?.latencyMs} mediaUrl=${truncate(aiReq?.response?.mediaUrl ?? "", 90)}`
      );
      expectTrue(
        "a successful image generation costs exactly 5 credits",
        delta === -5,
        "balance delta -5",
        `delta ${delta}`
      );
    } else {
      // A controlled failure is still a valid verified behaviour for the worker
      // failure path, but it must be reported honestly as a provider blocker.
      record(
        "image generation reached SUCCESS",
        "BLOCKED",
        "SUCCESS against a real image provider",
        `terminal=${status}; provider chain did not return an asset. Response: ${truncate(lastBody, 200)}`
      );
      expectTrue(
        "a failed image generation marks the post FAILED rather than leaving it GENERATING",
        post?.status === "FAILED",
        "FAILED",
        String(post?.status)
      );
      expectTrue(
        "a failed image generation leaves the credit balance unchanged",
        delta === 0,
        "balance delta 0",
        `delta ${delta}`
      );
      expectTrue(
        "the client-visible failure is a mapped code, not a raw stack trace",
        !/node_modules|\bat \w+ \(/.test(lastBody),
        "mapped error code",
        truncate(lastBody, 200)
      );
    }
  }
} finally {
  phase("Restore platform state");
  await restoreFlag();
  const blockedAgain = await A.client.post("/api/ai/images/generate", {
    template: "product",
    ratio: "1:1",
    prompt: "post-restore probe",
  });
  expectTrue(
    "customer image generation is gated again after the flag is restored",
    originalRow?.isEnabled ? blockedAgain.status === 202 : blockedAgain.status === 403,
    originalRow?.isEnabled ? "HTTP 202" : "HTTP 403",
    `HTTP ${blockedAgain.status}`
  );

  await prisma.$disconnect();
  await imageGenerationQueue.close();
}

process.exit(summary("04-image-generation") > 0 ? 1 : 0);
