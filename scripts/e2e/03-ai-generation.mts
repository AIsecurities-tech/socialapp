/**
 * Phase: the complete AI generation path, driven over real HTTP.
 *
 *   authenticated request -> workspace resolution -> credit pre-check
 *     -> BullMQ enqueue -> Redis -> worker pickup -> routing -> REAL provider
 *     -> persistence (Post/PostVariant/AIRequest/AIResponse) -> client polling
 *
 * Nothing is mocked. The Mock adapter is unreachable here because the dev
 * servers run with NODE_ENV=development, so any success below came from a real
 * configured provider.
 */
import { prisma } from "@socialapp/db";
import { aiGenerationQueue, imageGenerationQueue } from "@socialapp/core/src/queue/queues";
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
  sleep,
  summary,
  truncate,
} from "./lib.mts";

requireEnv();

const A = await loginCustomer("A", CREDS.a.email, CREDS.a.password);

// ---------------------------------------------------------- readiness ------
phase("Generation readiness");

const readiness = await A.client.get("/api/ai/readiness");
expectStatus("GET /api/ai/readiness", readiness, 200);
info("readiness payload", truncate(readiness.text, 400));

const activeRule = await prisma.aIRoutingRule.findUnique({
  where: { planId_operation: { planId: (await prisma.subscription.findUniqueOrThrow({ where: { workspaceId: A.workspaceId } })).planId, operation: "TEXT_GENERATION" } },
  include: { primary: true },
});
info(
  "resolved V1 routing rule for this workspace's plan",
  `TEXT_GENERATION primary=${activeRule?.primary.name ?? "none"} active=${activeRule?.primary.isActive}`
);

// --------------------------------------------------- negative: validation ---
phase("Negative paths before a real generation");

{
  const res = await A.client.post("/api/ai/generate", { contentType: "NOPE", platform: "INSTAGRAM", objective: "x" });
  expectStatus("invalid enum + too-short objective is rejected", res, 400);
  expectTrue(
    "validation failure names the offending fields",
    /fields/.test(res.text),
    "field-level errors",
    truncate(res.text, 200)
  );
}
{
  const res = await A.client.post("/api/ai/generate", {
    contentType: "PROMOTIONAL",
    platform: "INSTAGRAM",
    objective: "unknown key rejection",
    workspaceId: "attacker-supplied",
    planId: "attacker-supplied",
  });
  expectStatus("caller-supplied workspaceId/planId is rejected by the strict schema", res, 400);
}
{
  const anon = new Client(WEB, "anon");
  const res = await anon.post("/api/ai/generate", {
    contentType: "PROMOTIONAL",
    platform: "INSTAGRAM",
    objective: "unauthenticated generation attempt",
  });
  expectStatus("unauthenticated generation is refused", res, 401);
}

// ------------------------------------------------ the real generation -------
phase("Real end-to-end text generation");

const creditsBefore = await prisma.creditTransaction.aggregate({
  where: { workspaceId: A.workspaceId },
  _sum: { amount: true },
  _count: true,
});
const queueCountsBefore = await aiGenerationQueue.getJobCounts();
info(
  "state before",
  `creditBalance=${creditsBefore._sum.amount ?? 0} ledgerRows=${creditsBefore._count} queue=${JSON.stringify(queueCountsBefore)}`
);

const objective = `E2E verification run ${new Date().toISOString()}`;
const started = Date.now();
const enqueue = await A.client.post("/api/ai/generate", {
  contentType: "PROMOTIONAL",
  platform: "INSTAGRAM",
  objective,
  tone: "warm",
  language: "en",
});
expectStatus("POST /api/ai/generate accepted", enqueue, 202);

const queued = enqueue.json as { jobId?: string; postId?: string; status?: string } | null;
expectTrue(
  "response carries jobId, postId and QUEUED status",
  Boolean(queued?.jobId && queued?.postId && queued?.status === "QUEUED"),
  "jobId + postId + status=QUEUED",
  truncate(enqueue.text, 200)
);

const jobId = queued!.jobId!;
const postId = queued!.postId!;
info("accepted job", `jobId=${jobId} postId=${postId}`);

// The Job/Post rows must exist immediately and be workspace-scoped.
{
  const jobRow = await prisma.job.findUnique({ where: { id: jobId } });
  expectTrue(
    "Job row persisted with the caller's workspaceId",
    jobRow?.workspaceId === A.workspaceId,
    `workspaceId=${A.workspaceId}`,
    `workspaceId=${jobRow?.workspaceId} queue=${jobRow?.queue} type=${jobRow?.type} status=${jobRow?.status}`
  );
  const payload = jobRow?.payload as Record<string, unknown> | null;
  expectTrue(
    "job payload preserves workspaceId, brandId, planId and postId",
    payload?.workspaceId === A.workspaceId &&
      payload?.brandId === A.brandId &&
      Boolean(payload?.planId) &&
      payload?.postId === postId,
    "workspaceId/brandId/planId/postId all present and correct",
    JSON.stringify({
      workspaceId: payload?.workspaceId,
      brandId: payload?.brandId,
      planId: payload?.planId,
      postId: payload?.postId,
    })
  );
  expectTrue(
    "job payload carries no caller-controlled identity fields",
    !("userId" in (payload ?? {})) || payload?.userId === A.userId,
    "no forged identity in payload",
    `userId=${String(payload?.userId)}`
  );
}

// BullMQ must actually hold the job under that exact id.
{
  const bullJob = await aiGenerationQueue.getJob(jobId);
  expectTrue(
    "BullMQ holds a job under the returned jobId (idempotency key)",
    Boolean(bullJob),
    `job ${jobId} present in Redis`,
    bullJob ? `name=${bullJob.name} attemptsMade=${bullJob.attemptsMade}` : "not found"
  );
  if (bullJob) {
    info("BullMQ job options", `attempts=${bullJob.opts.attempts} backoff=${JSON.stringify(bullJob.opts.backoff)}`);
  }
}

// Poll the customer-facing polling endpoint exactly as the UI does.
let finalJobStatus = "UNKNOWN";
let finalBody: unknown = null;
let observedStates = new Set<string>();
{
  const deadline = Date.now() + 120_000;
  while (Date.now() < deadline) {
    const poll = await A.client.get(`/api/ai/jobs/${jobId}`);
    if (poll.status !== 200) {
      record("polling /api/ai/jobs/<id>", "FAIL", "HTTP 200", `HTTP ${poll.status} ${truncate(poll.text, 160)}`);
      break;
    }
    const body = poll.json as { job: { status: string; attempts: number }; post?: unknown; error?: string; code?: string };
    observedStates.add(body.job.status);
    finalJobStatus = body.job.status;
    finalBody = body;
    if (["SUCCESS", "FAILED", "DEAD_LETTER"].includes(body.job.status)) break;
    await sleep(1500);
  }
}
const elapsed = Date.now() - started;

info("observed job statuses via polling", [...observedStates].join(" -> "));
expectTrue(
  "job reached a terminal state within 120s",
  ["SUCCESS", "FAILED", "DEAD_LETTER"].includes(finalJobStatus),
  "SUCCESS | FAILED | DEAD_LETTER",
  `${finalJobStatus} after ${elapsed}ms`
);
expectTrue(
  "generation completed successfully against a real provider",
  finalJobStatus === "SUCCESS",
  "SUCCESS",
  finalJobStatus === "SUCCESS" ? `SUCCESS in ${elapsed}ms` : `${finalJobStatus}: ${truncate(JSON.stringify(finalBody), 300)}`
);

// ------------------------------------------------------- persistence --------
phase("Persistence after generation");

if (finalJobStatus === "SUCCESS") {
  const post = await prisma.post.findUnique({
    where: { id: postId },
    include: { variants: true, brand: { select: { workspaceId: true } } },
  });
  expectTrue("Post transitioned GENERATING -> REVIEW", post?.status === "REVIEW", "REVIEW", String(post?.status));
  expectTrue(
    "Post belongs to the caller's workspace",
    post?.brand.workspaceId === A.workspaceId,
    A.workspaceId,
    String(post?.brand.workspaceId)
  );
  expectTrue(
    "a PostVariant was created with non-empty generated caption text",
    Boolean(post?.variants.length) && (post!.variants[0].caption ?? "").trim().length > 0,
    "1+ variant with caption",
    `variants=${post?.variants.length} captionChars=${(post?.variants[0]?.caption ?? "").length}`
  );
  if (post?.variants[0]?.caption) {
    info("generated caption (first 240 chars)", truncate(post.variants[0].caption, 240));
    info("extracted hashtags", JSON.stringify(post.variants[0].hashtags));
  }

  const aiRequest = await prisma.aIRequest.findFirst({
    where: { workspaceId: A.workspaceId },
    orderBy: { createdAt: "desc" },
    include: { response: true },
  });
  const usedProvider = aiRequest?.providerId
    ? await prisma.aIProvider.findUnique({ where: { id: aiRequest.providerId }, select: { name: true } })
    : null;

  expectTrue(
    "AIRequest recorded with a terminal success status",
    aiRequest?.status === "SUCCESS" || aiRequest?.status === "FALLBACK_USED",
    "SUCCESS or FALLBACK_USED",
    `status=${aiRequest?.status} provider=${usedProvider?.name}`
  );
  expectTrue(
    "AIRequest is scoped to the caller's workspace",
    aiRequest?.workspaceId === A.workspaceId,
    A.workspaceId,
    String(aiRequest?.workspaceId)
  );
  expectTrue(
    "AIResponse persisted with provider content",
    Boolean(aiRequest?.response?.content),
    "non-empty content",
    `contentChars=${aiRequest?.response?.content?.length ?? 0}`
  );
  expectTrue(
    "the provider used is a real configured provider, not Mock",
    Boolean(usedProvider?.name) && usedProvider!.name !== "Mock",
    "any provider except Mock",
    `provider=${usedProvider?.name}`
  );
  expectTrue(
    "provider latency was measured and recorded",
    typeof aiRequest?.latencyMs === "number" && aiRequest.latencyMs > 0,
    "latencyMs > 0",
    `latencyMs=${aiRequest?.latencyMs}`
  );
  info(
    "REAL PROVIDER EVIDENCE",
    `provider=${usedProvider?.name} model=${aiRequest?.modelName ?? "n/a"} latencyMs=${aiRequest?.latencyMs} operation=${aiRequest?.operation}`
  );

  const health = await prisma.providerHealth.findFirst({
    where: { providerId: aiRequest!.providerId! },
    orderBy: { windowStart: "desc" },
  });
  expectTrue(
    "ProviderHealth telemetry recorded for the window",
    Boolean(health),
    "a ProviderHealth row",
    health
      ? `requests=${health.requests} errors=${health.errors} avgLatencyMs=${health.avgLatencyMs} windowStart=${health.windowStart.toISOString()}`
      : "none"
  );
}

// ------------------------------------------------------------ credits -------
phase("Credit ledger after generation");

const creditsAfter = await prisma.creditTransaction.aggregate({
  where: { workspaceId: A.workspaceId },
  _sum: { amount: true },
  _count: true,
});
const delta = (creditsAfter._sum.amount ?? 0) - (creditsBefore._sum.amount ?? 0);
const newRows = creditsAfter._count - creditsBefore._count;
info("credit delta", `balanceDelta=${delta} newLedgerRows=${newRows}`);

if (finalJobStatus === "SUCCESS") {
  expectTrue(
    "exactly one credit ledger row was appended for one text generation",
    newRows === 1,
    "1 new CreditTransaction row",
    `${newRows} rows`
  );
  expectTrue(
    "a successful text generation costs exactly 1 credit",
    delta === -1,
    "balance delta -1",
    `delta ${delta}`
  );
  const latest = await prisma.creditTransaction.findFirst({
    where: { workspaceId: A.workspaceId },
    orderBy: { createdAt: "desc" },
  });
  info("latest ledger row", `amount=${latest?.amount} reason=${truncate(latest?.reason ?? "", 120)}`);
  expectTrue(
    "CreditTransaction is scoped to the caller's workspace",
    latest?.workspaceId === A.workspaceId,
    A.workspaceId,
    String(latest?.workspaceId)
  );
}

// ------------------------------------------- intentional worker failure -----
phase("Intentional worker failure: image generation path");

{
  const imgBefore = await prisma.creditTransaction.aggregate({
    where: { workspaceId: A.workspaceId },
    _sum: { amount: true },
    _count: true,
  });

  const res = await A.client.post("/api/ai/images/generate", {
    template: "product",
    ratio: "1:1",
    prompt: "A ceramic espresso cup on a walnut counter in controlled studio light",
  });

  if (res.status === 403) {
    record(
      "image generation feature gate",
      "INFO",
      "202 or a controlled 403",
      `HTTP 403 - image generation feature flag is off: ${truncate(res.text, 140)}`
    );
  } else if (res.status === 402) {
    record("image generation credits", "INFO", "202", `HTTP 402 insufficient credits: ${truncate(res.text, 140)}`);
  } else {
    expectStatus("POST /api/ai/images/generate accepted", res, 202);
    const q = res.json as { jobId: string; postId: string };
    info("image job", `jobId=${q.jobId} postId=${q.postId}`);

    // Retries use exponential backoff from 2s across 5 attempts, so a terminal
    // dead-letter state takes ~60s to settle.
    let imgStatus = "UNKNOWN";
    let attempts = 0;
    const deadline = Date.now() + 180_000;
    while (Date.now() < deadline) {
      const poll = await A.client.get(`/api/ai/jobs/${q.jobId}`);
      const body = poll.json as { job: { status: string; attempts: number }; error?: string; code?: string };
      imgStatus = body.job?.status ?? "UNKNOWN";
      attempts = body.job?.attempts ?? 0;
      if (["SUCCESS", "FAILED", "DEAD_LETTER"].includes(imgStatus)) {
        info("image job terminal response", truncate(poll.text, 300));
        break;
      }
      await sleep(3000);
    }

    expectTrue(
      "a failing worker job reaches a controlled terminal state and does not hang",
      ["DEAD_LETTER", "FAILED", "SUCCESS"].includes(imgStatus),
      "DEAD_LETTER | FAILED | SUCCESS",
      `${imgStatus} after ${attempts} attempts`
    );

    if (imgStatus !== "SUCCESS") {
      const post = await prisma.post.findUnique({ where: { id: q.postId } });
      expectTrue(
        "the post for a failed generation is marked FAILED, not left GENERATING",
        post?.status === "FAILED",
        "FAILED",
        String(post?.status)
      );
      expectTrue(
        "retries are bounded (attempts do not exceed the configured maximum of 5)",
        attempts <= 5,
        "attempts <= 5",
        `attempts=${attempts}`
      );
      const failureBody = await A.client.get(`/api/ai/jobs/${q.jobId}`);
      expectTrue(
        "the failure surfaced to the client is a mapped code, not a raw stack trace",
        !/ at .*\\|node_modules|Error:/.test(failureBody.text),
        "mapped error code",
        truncate(failureBody.text, 220)
      );

      const imgAfter = await prisma.creditTransaction.aggregate({
        where: { workspaceId: A.workspaceId },
        _sum: { amount: true },
        _count: true,
      });
      const imgDelta = (imgAfter._sum.amount ?? 0) - (imgBefore._sum.amount ?? 0);
      expectTrue(
        "a failed image generation consumes no credits",
        imgDelta === 0,
        "balance delta 0",
        `delta ${imgDelta} newRows=${imgAfter._count - imgBefore._count}`
      );
    }
  }
}

// ------------------------------------------------------ idempotency ---------
phase("Queue idempotency and orphan check");

{
  const counts = await aiGenerationQueue.getJobCounts();
  info("ai-generation queue counts after run", JSON.stringify(counts));
  const imgCounts = await imageGenerationQueue.getJobCounts();
  info("image-generation queue counts after run", JSON.stringify(imgCounts));

  // Re-adding the same jobId must not create a second job.
  const before = await aiGenerationQueue.getJobCounts();
  await aiGenerationQueue.add("generate-post", { replay: true, workspaceId: A.workspaceId }, { jobId });
  const after = await aiGenerationQueue.getJobCounts();
  const totalBefore = Object.values(before).reduce((a, b) => a + b, 0);
  const totalAfter = Object.values(after).reduce((a, b) => a + b, 0);
  expectTrue(
    "re-adding an existing jobId does not enqueue a duplicate",
    totalAfter === totalBefore,
    "job count unchanged",
    `before=${totalBefore} after=${totalAfter}`
  );

  // No job may be left stuck in an active state from this run.
  const active = await aiGenerationQueue.getActiveCount();
  expectTrue("no ai-generation job left stuck active", active === 0, "0 active", `${active} active`);

  const stuckPosts = await prisma.post.count({
    where: { brandId: A.brandId, status: "GENERATING", updatedAt: { lt: new Date(Date.now() - 180_000) } },
  });
  expectTrue(
    "no post left orphaned in GENERATING older than 3 minutes",
    stuckPosts === 0,
    "0 orphaned posts",
    `${stuckPosts} orphaned`
  );
}

await prisma.$disconnect();
await aiGenerationQueue.close();
await imageGenerationQueue.close();

process.exit(summary("03-ai-generation") > 0 ? 1 : 0);
