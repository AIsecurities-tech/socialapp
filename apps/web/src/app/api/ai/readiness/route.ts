import { NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { apiAccessErrorResponse, requireWorkspaceContext } from "@/lib/api-auth";

type Operation = "TEXT_GENERATION" | "IMAGE_GENERATION" | "VIDEO_GENERATION";

const LABELS: Record<Operation, string> = {
  TEXT_GENERATION: "Caption and copy generation",
  IMAGE_GENERATION: "Image generation",
  VIDEO_GENERATION: "Video generation",
};

/**
 * Reports whether generation can actually succeed for this workspace's plan,
 * before the user spends a click and a credit hold on a request that is certain
 * to fail.
 *
 * Only presence of each provider's environment variable is evaluated — key
 * values are never read into the response, and provider names are included
 * because a tenant can already see them on the Social/Brand screens.
 */
export async function GET() {
  try {
    const context = await requireWorkspaceContext();
    const operations: Operation[] = ["TEXT_GENERATION", "IMAGE_GENERATION", "VIDEO_GENERATION"];

    const [rules, providers, credentials] = await Promise.all([
      prisma.aIRoutingRule.findMany({
        where: { planId: context.planId, operation: { in: operations } },
        select: { operation: true, primaryId: true, fallback1Id: true, fallback2Id: true },
      }),
      prisma.aIProvider.findMany({ select: { id: true, name: true, isActive: true, apiKeyEnvVar: true } }),
      prisma.integrationCredential.findMany(),
    ]);

    const credentialByKey = new Map(credentials.map(c => [c.key, c]));
    const providerById = new Map(providers.map((provider) => [provider.id, provider]));

    const readiness = operations.map((operation) => {
      const rule = rules.find((candidate) => candidate.operation === operation);
      if (!rule) {
        return {
          operation,
          label: LABELS[operation],
          ready: false,
          reason: `No provider route is configured for ${LABELS[operation].toLowerCase()} on your plan.`,
        };
      }

      const chain = [rule.primaryId, rule.fallback1Id, rule.fallback2Id].filter((id): id is string => Boolean(id));
      const usable = chain.filter((id) => {
        const provider = providerById.get(id);
        if (!provider?.isActive) return false;
        if (!provider.apiKeyEnvVar) return false;
        const dbCred = credentialByKey.get(provider.apiKeyEnvVar);
        return Boolean(dbCred?.value) || Boolean(process.env[provider.apiKeyEnvVar]);
      });

      if (usable.length > 0) {
        return {
          operation,
          label: LABELS[operation],
          ready: true,
          reason: null,
          provider: providerById.get(usable[0])?.name ?? null,
        };
      }

      return {
        operation,
        label: LABELS[operation],
        ready: false,
        reason:
          "No AI provider credentials are configured for this deployment, so a request would be recorded as a configuration failure instead of producing content.",
      };
    });

    return NextResponse.json({
      readiness,
      allReady: readiness.every((entry) => entry.ready),
      anyReady: readiness.some((entry) => entry.ready),
    });
  } catch (error) {
    return apiAccessErrorResponse(error) ?? NextResponse.json({ error: "Readiness could not be checked." }, { status: 500 });
  }
}
