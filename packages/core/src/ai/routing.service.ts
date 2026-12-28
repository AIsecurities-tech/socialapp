import { prisma } from "@socialapp/db";
import { getAdapter } from "./provider.registry";
import {
  AIGenerationRequest,
  AIGenerationResult,
  OperationType,
  ProviderError,
  ProviderNotConfiguredError,
} from "./provider.interface";
import { CreditService } from "../credits/credit.service";

interface RouteContext {
  workspaceId: string;
  planId: string;
  operation: OperationType;
  request: AIGenerationRequest;
}

/** Routes one persisted request through configured real providers. Provider
 * calls may fall back; database/accounting failures never trigger another
 * billable provider call. */
export async function routeAIRequest(ctx: RouteContext): Promise<AIGenerationResult> {
  const { workspaceId, planId, operation, request } = ctx;
  const persistedRequest = await prisma.aIRequest.create({
    data: { workspaceId, operation, prompt: request.prompt, status: "PENDING" },
  });

  const rule = await prisma.aIRoutingRule.findUnique({
    where: { planId_operation: { planId, operation } },
  });
  if (!rule) {
    await markRequestFailed(persistedRequest.id);
    throw new ProviderNotConfiguredError("Routing", `No routing rule is configured for ${operation}.`);
  }

  const chain = [rule.primaryId, rule.fallback1Id, rule.fallback2Id].filter(Boolean) as string[];
  let lastProviderError: ProviderError | undefined;
  let eligibleProviders = 0;
  // Tracked separately from lastProviderError: if *every* attempt failed for a
  // configuration reason, the whole request is a configuration problem and must
  // not be reported as a transient failure that is worth retrying.
  let attemptedProviders = 0;
  let configurationFailures = 0;
  const misconfigured: string[] = [];

  for (const [index, providerId] of chain.entries()) {
    const provider = await prisma.aIProvider.findUnique({ where: { id: providerId } });
    if (!provider?.isActive) continue;
    eligibleProviders += 1;

    const windowStart = currentHealthWindow();
    let result: AIGenerationResult;
    attemptedProviders += 1;
    try {
      const adapter = getAdapter(provider.name);
      result = await adapter.generate(request);
    } catch (error) {
      if (!(error instanceof ProviderError)) {
        await markRequestFailed(persistedRequest.id);
        throw error;
      }

      lastProviderError = error;
      if (error instanceof ProviderNotConfiguredError) {
        configurationFailures += 1;
        misconfigured.push(provider.apiKeyEnvVar ? `${provider.name} (${provider.apiKeyEnvVar})` : provider.name);
      }
      await recordHealth(provider.id, windowStart, {
        requests: 1,
        // A provider that was never actually called is not an error against its
        // own health — counting it would make a configuration gap look like an
        // outage on the provider's side.
        errors: error instanceof ProviderNotConfiguredError ? 0 : 1,
        timeouts: /timeout|timed out|aborted/i.test(error.message) ? 1 : 0,
        latencyMs: 0,
      }).catch(() => undefined);
      continue;
    }

    try {
      // Telemetry must never fail an otherwise successful generation: the user
      // has already been served real output, and losing a health sample is a far
      // smaller problem than discarding the result.
      await recordHealth(provider.id, windowStart, {
        requests: 1,
        errors: 0,
        timeouts: 0,
        latencyMs: result.latencyMs,
      }).catch(() => undefined);

      await CreditService.deductCredits(
        workspaceId,
        operation,
        estimateCredits(operation),
        provider.name,
        result.modelUsed,
        result.tokensUsed
      );
      await finalize(persistedRequest.id, index === 0 ? "SUCCESS" : "FALLBACK_USED", result, provider.id);
      return result;
    } catch (error) {
      await markRequestFailed(persistedRequest.id);
      throw error;
    }
  }

  await markRequestFailed(persistedRequest.id);

  if (eligibleProviders === 0) {
    throw new ProviderNotConfiguredError(
      "Routing",
      `The routing rule for ${operation} points only at providers that are switched off.`
    );
  }

  // Every provider in the chain refused for a configuration reason, so retrying
  // cannot help. Name the missing variables so the gap is fixable at a glance.
  if (attemptedProviders > 0 && configurationFailures === attemptedProviders) {
    throw new ProviderNotConfiguredError(
      "Routing",
      `No provider for ${operation} has credentials. Set one of: ${misconfigured.join(", ")}.`
    );
  }

  throw new ProviderError(
    `All configured providers failed for ${operation}.`,
    "Routing",
    true,
    lastProviderError
  );
}

async function finalize(requestId: string, status: string, result: AIGenerationResult, providerId: string) {
  await prisma.$transaction([
    prisma.aIRequest.update({
      where: { id: requestId },
      data: { status, providerId, modelName: result.modelUsed, latencyMs: result.latencyMs },
    }),
    prisma.aIResponse.create({
      data: {
        requestId,
        content: result.content,
        mediaUrl: result.mediaUrl,
        raw: (result.raw as object | undefined) ?? {},
      },
    }),
  ]);
}

async function markRequestFailed(requestId: string) {
  await prisma.aIRequest
    .update({ where: { id: requestId }, data: { status: "FAILED" } })
    .catch(() => undefined);
}

function currentHealthWindow(): Date {
  const date = new Date();
  date.setSeconds(0, 0);
  return date;
}

/**
 * Accumulates one provider call into its current health window.
 *
 * `delta` is destructured rather than spread: `latencyMs` is an input to the
 * running average, not a column on ProviderHealth, and spreading it produced an
 * unknown-argument error that only ever fired on the success path.
 *
 * The average is a read-then-write, so two calls landing in the same minute can
 * race and one may be lost. That is acceptable for latency telemetry and is
 * cheaper than serialising every provider call.
 */
async function recordHealth(
  providerId: string,
  windowStart: Date,
  delta: { requests: number; errors: number; timeouts: number; latencyMs: number }
) {
  const { requests, errors, timeouts, latencyMs } = delta;

  const existing = await prisma.providerHealth.findUnique({
    where: { providerId_windowStart: { providerId, windowStart } },
    select: { requests: true, avgLatencyMs: true },
  });

  if (!existing) {
    return prisma.providerHealth.create({
      data: { providerId, windowStart, requests, errors, timeouts, avgLatencyMs: latencyMs },
    });
  }

  const totalRequests = existing.requests + requests;
  const avgLatencyMs =
    totalRequests > 0
      ? Math.round((existing.avgLatencyMs * existing.requests + latencyMs * requests) / totalRequests)
      : existing.avgLatencyMs;

  return prisma.providerHealth.update({
    where: { providerId_windowStart: { providerId, windowStart } },
    data: {
      requests: { increment: requests },
      errors: { increment: errors },
      timeouts: { increment: timeouts },
      avgLatencyMs,
    },
  });
}

function estimateCredits(operation: OperationType): number {
  switch (operation) {
    case "IMAGE_GENERATION":
      return 5;
    case "VIDEO_GENERATION":
      return 15;
    case "VOICE_GENERATION":
      return 8;
    default:
      return 1;
  }
}
