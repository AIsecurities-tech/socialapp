import { Worker, Job } from "bullmq";
import { Prisma, prisma } from "@socialapp/db";
import { redis } from "../../redis";
import { QUEUE_NAMES } from "../queues";
import { GeneratePostJobPayload } from "../job-types";
import { routeAIRequest } from "../../ai/routing.service";
import { RoutingServiceV2 } from "../../ai/routing.service.v2";
import { buildCaptionPrompt } from "../../ai/prompt-builder";
import { isTerminalFailure, rethrowAsUnrecoverableIfTerminal } from "../failure-classification";
import { BusinessContextService } from "../../business/business-context.service";
import { CreditService } from "../../credits/credit.service";
import { GenerationRecordService } from "../../telemetry/generation-record.service";
import { getAdapter } from "../../ai/provider.registry";
import { CostProtectionService } from "../../billing/cost-protection.service";

export function startAIGenerationWorker() {
  const worker = new Worker<any>(
    QUEUE_NAMES.AI_GENERATION,
    async (job: Job<any>) => {
      try {
        if (job.name === "generate-variant" || job.data.moduleType) {
          return await generateVariantV2(job);
        }
        return await generatePost(job);
      } catch (error) {
        rethrowAsUnrecoverableIfTerminal(error);
      }
    },
    {
      connection: redis,
      concurrency: 5,
      limiter: { max: 20, duration: 1000 },
    }
  );

  worker.on("failed", async (job, error) => {
    if (!job) return;
    const terminal = isTerminalFailure(error) || job.attemptsMade >= (job.opts.attempts ?? 1);
    await mirrorJobStatus(job, terminal ? "DEAD_LETTER" : "QUEUED", error.message);
    if (terminal && job.data.postId) {
      await prisma.post.update({ where: { id: job.data.postId }, data: { status: "FAILED" } }).catch(() => undefined);
    }
  });

  return worker;
}

import { logger } from "../../telemetry/logger";

// ==========================================
// Phase 2: V2 Generation Flow
// ==========================================
async function generateVariantV2(job: Job<any>) {
  const { workspaceId, variantId, platform, systemPrompt, moduleType, promptVersionId } = job.data;
  logger.info("generation_worker_started", { workspaceId, variantId, feature: moduleType });
  await mirrorJobStatus(job, "RUNNING");

  // Fetch the active plan for this workspace
  const subscription = await prisma.subscription.findUnique({ where: { workspaceId } });
  if (!subscription) throw new Error("SUBSCRIPTION_CONTEXT_INVALID");

  const featureKey = `social.${moduleType.toLowerCase()}`;
  
  // 1. Resolve Route (Entitlement -> Feature -> Capabilities -> Override -> Policy -> Matrix -> Model)
  const route = await RoutingServiceV2.resolveRoute(workspaceId, featureKey).catch((e) => {
    logger.error("routing_failed", e, { workspaceId, featureKey });
    throw new Error(`ROUTING_FAILED: ${e.message}`);
  });

  const modelIdToUse = route.primaryModelId;
  if (!modelIdToUse) {
    logger.warn("no_primary_model_resolved", { workspaceId, featureKey });
    throw new Error("NO_PRIMARY_MODEL_RESOLVED");
  }

  const modelInfo = await prisma.aIModel.findUnique({ 
    where: { id: modelIdToUse },
    include: { provider: true }
  });

  if (!modelInfo || !modelInfo.provider) {
     throw new Error("RESOLVED_MODEL_OR_PROVIDER_NOT_FOUND");
  }

  // 2. Cost Protection
  const estimatedCost = 0.02; // Placeholder for model-specific cost estimation
  const costProtection = await CostProtectionService.evaluateCostProtection(workspaceId, subscription.planId, estimatedCost);
  if (costProtection.action === "BLOCK") {
    logger.warn("cost_protection_block", { workspaceId, featureKey, reason: costProtection.reason });
    throw new Error(`COST_PROTECTION_BLOCK: ${costProtection.reason}`);
  }

  // 3. Reserve Credits
  const creditsRequired = 1;
  const creditTxn = await CreditService.reserveCredits(workspaceId, estimatedCost, creditsRequired, `Reserve for ${featureKey}`);
  logger.info("credits_reserved", { workspaceId, creditTxnId: creditTxn.id, credits: creditsRequired });

  // 4. Start Telemetry
  const record = await GenerationRecordService.startGeneration({
    workspaceId,
    featureKey,
    modelId: modelIdToUse,
    providerId: modelInfo.provider.id,
    promptVersionId,
    estimatedProviderCost: estimatedCost,
    routingDecision: "PRIMARY",
    inputReferences: { variantId, platform }
  });

  let result;
  let latency = 0;
  try {
    // 5. Execute Generation
    const startTime = Date.now();
    const adapter = getAdapter(modelInfo.provider.name);
    result = await adapter.generate({
       operation: "TEXT_GENERATION",
       prompt: systemPrompt,
       language: "en"
    });
    latency = Date.now() - startTime;
    logger.info("provider_generation_success", { workspaceId, provider: modelInfo.provider.name, latency });
  } catch (err: any) {
    // 6. Fail Telemetry & Refund
    logger.error("provider_generation_failed", err, { workspaceId, provider: modelInfo.provider.name });
    await GenerationRecordService.failGeneration(record.id, err.message || "Provider Error");
    await CreditService.refundReservation(creditTxn.id, `Provider error on ${featureKey}`);
    logger.info("credits_refunded", { workspaceId, creditTxnId: creditTxn.id });
    throw err; // Trigger BullMQ retry
  }

  // 7. Success Telemetry & Settle Credits
  await GenerationRecordService.completeGeneration({
    recordId: record.id,
    latencyMs: latency,
    creditsConsumed: creditsRequired,
    actualProviderCost: estimatedCost, // Update with real cost if adapter provides it
    outputReferences: { modelUsed: result.modelUsed, tokensUsed: result.tokensUsed }
  });

  await CreditService.settleReservation(creditTxn.id, estimatedCost, creditsRequired);
  logger.info("credits_settled", { workspaceId, creditTxnId: creditTxn.id });

  // 8. Update Variant
  await prisma.postVariant.update({
    where: { id: variantId },
    data: {
      caption: result.content ?? "",
      hashtags: extractHashtags(result.content ?? ""),
    }
  });

  // Ensure Post moves to REVIEW
  const variant = await prisma.postVariant.findUnique({ where: { id: variantId }});
  if (variant) {
    await prisma.post.update({ where: { id: variant.postId }, data: { status: "REVIEW" }});
  }

  await mirrorJobStatus(job, "SUCCESS");
  return { variantId };
}


// ==========================================
// V1 Generation Flow (Fallback / Legacy)
// ==========================================
async function generatePost(job: Job<GeneratePostJobPayload>) {
  const { workspaceId, brandId, planId, contentType, platform, objective, tone, language, specialInstructions } = job.data;
  await mirrorJobStatus(job, "RUNNING");

  const [brand, subscription] = await Promise.all([
    prisma.brand.findFirst({ where: { id: brandId, workspaceId }, include: { knowledge: true } }),
    prisma.subscription.findUnique({ where: { workspaceId } }),
  ]);
  if (!brand) throw new Error("BRAND_ACCESS_INVALID");
  if (!subscription || subscription.planId !== planId || !["ACTIVE", "TRIALING"].includes(subscription.status)) {
    throw new Error("SUBSCRIPTION_CONTEXT_INVALID");
  }

  const post = job.data.postId
    ? await prisma.post.findFirst({ where: { id: job.data.postId, brandId } })
    : await prisma.post.create({ data: { brandId, contentType, status: "GENERATING" } });
  if (!post) throw new Error("POST_CONTEXT_INVALID");

  if (!job.data.postId) {
    job.data.postId = post.id;
    await job.updateData(job.data);
    await mirrorJobStatus(job, "RUNNING");
  }

  // Phase 2 V1 Interop: Inject Business Context into V1 Prompt Builder!
  const businessContextString = await BusinessContextService.getContextString(workspaceId);
  const prompt = `\n${businessContextString}\n` + buildCaptionPrompt({
    brand,
    contentType,
    platform,
    objective,
    tone,
    language,
    specialInstructions,
  });

  const result = await routeAIRequest({
    workspaceId,
    planId,
    operation: "TEXT_GENERATION",
    request: { operation: "TEXT_GENERATION", prompt, language },
  });

  await prisma.$transaction([
    prisma.postVariant.create({
      data: {
        postId: post.id,
        platform,
        caption: result.content ?? "",
        hashtags: extractHashtags(result.content ?? ""),
        language: language ?? brand.language,
      },
    }),
    prisma.post.update({ where: { id: post.id }, data: { status: "REVIEW" } }),
  ]);
  await mirrorJobStatus(job, "SUCCESS");
  return { postId: post.id };
}

async function mirrorJobStatus(job: Job<any>, status: string, error?: string) {
  const id = job.id ?? `${job.name}-${job.timestamp}`;
  await prisma.job.upsert({
    where: { id },
    create: {
      id,
      workspaceId: job.data.workspaceId,
      queue: QUEUE_NAMES.AI_GENERATION,
      type: "GENERATE_POST",
      payload: job.data as unknown as Prisma.InputJsonObject,
      status: status as "QUEUED",
      attempts: job.attemptsMade,
      error: error ?? null,
    },
    update: {
      payload: job.data as unknown as Prisma.InputJsonObject,
      status: status as "QUEUED",
      attempts: job.attemptsMade,
      error: error ?? null,
    },
  });
}

function extractHashtags(text: string): string[] {
  return Array.from(text.matchAll(/#[\p{L}\p{N}_]+/gu)).map((match) => match[0]);
}
