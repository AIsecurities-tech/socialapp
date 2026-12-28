import { Worker, Job } from "bullmq";
import { Prisma, prisma } from "@socialapp/db";
import { redis } from "../../redis";
import { QUEUE_NAMES } from "../queues";
import { GenerateImageJobPayload } from "../job-types";
import { routeAIRequest } from "../../ai/routing.service";
import { RoutingServiceV2 } from "../../ai/routing.service.v2";
import { isTerminalFailure, rethrowAsUnrecoverableIfTerminal } from "../failure-classification";
import { BusinessContextService } from "../../business/business-context.service";
import { CreditService } from "../../credits/credit.service";
import { GenerationRecordService } from "../../telemetry/generation-record.service";
import { getAdapter } from "../../ai/provider.registry";
import { CostProtectionService } from "../../billing/cost-protection.service";

import { logger } from "../../telemetry/logger";

const TEMPLATE_DIRECTION: Record<string, string> = {
  product: "clean product photography with controlled studio lighting",
  lifestyle: "natural lifestyle photography showing the subject in use",
  abstract: "an abstract branded composition with restrained geometric forms",
  infographic: "a clear editorial infographic with strong visual hierarchy and minimal text",
  default: "a high quality visual fitting for the brand"
};

export function startImageGenerationWorker() {
  const worker = new Worker<any>(
    QUEUE_NAMES.IMAGE_GENERATION,
    async (job: Job<any>) => {
      try {
        if (job.name === "generate-image-v2" || job.data.moduleType) {
           return await generateImageV2(job);
        }
        return await generateImageLegacy(job);
      } catch (error) {
        rethrowAsUnrecoverableIfTerminal(error);
      }
    },
    { connection: redis, concurrency: 2, limiter: { max: 5, duration: 1000 } }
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

// ==========================================
// Phase 3: V2 Image Generation Flow
// ==========================================
async function generateImageV2(job: Job<any>) {
  const { workspaceId, postId, platform, ratio, prompt, template = "default" } = job.data;
  logger.info("image_generation_worker_started", { workspaceId, postId });
  await mirrorJobStatus(job, "RUNNING");

  const subscription = await prisma.subscription.findUnique({ where: { workspaceId } });
  if (!subscription) throw new Error("SUBSCRIPTION_CONTEXT_INVALID");

  const featureKey = `social.image`;
  
  // 1. Resolve Route for Image Generation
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

  if (!modelInfo || !modelInfo.provider) throw new Error("RESOLVED_MODEL_OR_PROVIDER_NOT_FOUND");

  // 2. Cost Protection
  const estimatedCost = 0.05; // Base cost for image generation
  const costProtection = await CostProtectionService.evaluateCostProtection(workspaceId, subscription.planId, estimatedCost);
  if (costProtection.action === "BLOCK") {
    logger.warn("cost_protection_block", { workspaceId, featureKey, reason: costProtection.reason });
    throw new Error(`COST_PROTECTION_BLOCK: ${costProtection.reason}`);
  }

  // 3. Reserve Credits
  const creditsRequired = 5; // Image takes 5 credits
  const creditTxn = await CreditService.reserveCredits(workspaceId, estimatedCost, creditsRequired, `Reserve for ${featureKey}`);
  logger.info("credits_reserved", { workspaceId, creditTxnId: creditTxn.id, credits: creditsRequired });

  // 4. Telemetry Start
  const record = await GenerationRecordService.startGeneration({
    workspaceId,
    featureKey,
    modelId: modelIdToUse,
    providerId: modelInfo.provider.id,
    estimatedProviderCost: estimatedCost,
    routingDecision: "PRIMARY",
    inputReferences: { postId, platform, ratio }
  });

  let result;
  let latency = 0;

  try {
    const businessContextString = await BusinessContextService.getContextString(workspaceId);
    const direction = TEMPLATE_DIRECTION[template] || TEMPLATE_DIRECTION.default;
    
    const imagePrompt = [
      prompt,
      `Art direction: ${direction}.`,
      `Brand Context: ${businessContextString}`,
      `Target aspect ratio: ${ratio}.`,
      "Do not include logos, watermarks, signatures, or unreadable text.",
    ].filter(Boolean).join("\n");

    const startTime = Date.now();
    const adapter = getAdapter(modelInfo.provider.name);
    result = await adapter.generate({
       operation: "IMAGE_GENERATION",
       prompt: imagePrompt,
       metadata: { aspectRatio: ratio, template }
    });
    latency = Date.now() - startTime;
    logger.info("provider_generation_success", { workspaceId, provider: modelInfo.provider.name, latency });
  } catch (err: any) {
    logger.error("provider_generation_failed", err, { workspaceId, provider: modelInfo.provider.name });
    await GenerationRecordService.failGeneration(record.id, err.message || "Provider Error");
    await CreditService.refundReservation(creditTxn.id, `Provider error on ${featureKey}`);
    logger.info("credits_refunded", { workspaceId, creditTxnId: creditTxn.id });
    throw err; 
  }

  if (!result.mediaUrl) {
    const errorMsg = "IMAGE_PROVIDER_RETURNED_NO_MEDIA";
    logger.error(errorMsg, new Error(errorMsg), { workspaceId });
    await GenerationRecordService.failGeneration(record.id, errorMsg);
    await CreditService.refundReservation(creditTxn.id, errorMsg);
    logger.info("credits_refunded", { workspaceId, creditTxnId: creditTxn.id });
    throw new Error(errorMsg);
  }

  // 7. Success Telemetry & Settle Credits
  await GenerationRecordService.completeGeneration({
    recordId: record.id,
    latencyMs: latency,
    creditsConsumed: creditsRequired,
    actualProviderCost: estimatedCost,
    outputReferences: { modelUsed: result.modelUsed, mediaUrl: result.mediaUrl }
  });

  await CreditService.settleReservation(creditTxn.id, estimatedCost, creditsRequired);
  logger.info("credits_settled", { workspaceId, creditTxnId: creditTxn.id });

  // 8. Update Post with Media
  await prisma.$transaction([
    prisma.media.create({
      data: { postId, type: "image", url: result.mediaUrl, provider: modelInfo.provider.name },
    }),
    prisma.post.update({ where: { id: postId }, data: { status: "REVIEW" } }),
  ]);

  await mirrorJobStatus(job, "SUCCESS");
  return { postId, mediaUrl: result.mediaUrl };
}

// ==========================================
// V1 Image Generation Flow
// ==========================================
/**
 * The customer endpoint POST /api/ai/images/generate enqueues "generate-image"
 * with no moduleType, so every customer image request lands here rather than in
 * generateImageV2. This previously threw
 * "Legacy image generation not fully implemented in this test scaffold",
 * which meant customer image generation could never succeed: the job burned all
 * five attempts and dead-lettered, and the post was left FAILED.
 *
 * It now routes through the same V1 routeAIRequest the caption path uses, which
 * already supports IMAGE_GENERATION end to end: provider chain with fallback,
 * ProviderHealth telemetry, AIRequest/AIResponse persistence including mediaUrl,
 * and the 5-credit deduction from estimateCredits. No new routing, billing, or
 * provider machinery is introduced here.
 */
async function generateImageLegacy(job: Job<GenerateImageJobPayload>) {
  const { workspaceId, brandId, planId, template, ratio, prompt } = job.data;
  await mirrorJobStatus(job, "RUNNING");

  const [brand, subscription] = await Promise.all([
    prisma.brand.findFirst({ where: { id: brandId, workspaceId } }),
    prisma.subscription.findUnique({ where: { workspaceId } }),
  ]);
  if (!brand) throw new Error("BRAND_ACCESS_INVALID");
  if (!subscription || subscription.planId !== planId || !["ACTIVE", "TRIALING"].includes(subscription.status)) {
    throw new Error("SUBSCRIPTION_CONTEXT_INVALID");
  }

  const post = job.data.postId
    ? await prisma.post.findFirst({ where: { id: job.data.postId, brandId } })
    : await prisma.post.create({ data: { brandId, contentType: job.data.contentType, status: "GENERATING" } });
  if (!post) throw new Error("POST_CONTEXT_INVALID");

  if (!job.data.postId) {
    job.data.postId = post.id;
    await job.updateData(job.data);
    await mirrorJobStatus(job, "RUNNING");
  }

  const businessContextString = await BusinessContextService.getContextString(workspaceId);
  const direction = TEMPLATE_DIRECTION[template] ?? TEMPLATE_DIRECTION.default;
  const imagePrompt = [
    prompt,
    `Art direction: ${direction}.`,
    `Brand context: ${businessContextString}`,
    `Target aspect ratio: ${ratio}.`,
    "Do not include logos, watermarks, signatures, or unreadable text.",
  ]
    .filter(Boolean)
    .join("\n");

  const result = await routeAIRequest({
    workspaceId,
    planId,
    operation: "IMAGE_GENERATION",
    request: {
      operation: "IMAGE_GENERATION",
      prompt: imagePrompt,
      metadata: { aspectRatio: ratio, template },
    },
  });

  // A provider that reports success without a usable asset is a failure for this
  // job: there is nothing to attach to the post.
  if (!result.mediaUrl) {
    throw new Error("IMAGE_PROVIDER_RETURNED_NO_MEDIA");
  }

  await prisma.$transaction([
    prisma.media.create({
      data: { postId: post.id, type: "image", url: result.mediaUrl, provider: result.providerName ?? null },
    }),
    prisma.post.update({ where: { id: post.id }, data: { status: "REVIEW" } }),
  ]);

  await mirrorJobStatus(job, "SUCCESS");
  return { postId: post.id, mediaUrl: result.mediaUrl };
}

async function mirrorJobStatus(job: Job<any>, status: string, error?: string) {
  const id = job.id ?? `${job.name}-${job.timestamp}`;
  await prisma.job.upsert({
    where: { id },
    create: {
      id,
      workspaceId: job.data.workspaceId,
      queue: QUEUE_NAMES.IMAGE_GENERATION,
      type: "GENERATE_IMAGE",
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
