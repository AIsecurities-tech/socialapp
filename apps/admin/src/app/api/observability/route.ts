import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { adminAccessErrorResponse, requireAdmin } from "@/lib/admin-auth";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();

    const limit = parseInt(req.nextUrl.searchParams.get("limit") || "100", 10);
    const featureKey = req.nextUrl.searchParams.get("featureKey");
    const providerId = req.nextUrl.searchParams.get("providerId");
    const status = req.nextUrl.searchParams.get("status");

    const where: any = {};
    if (featureKey) where.featureKey = featureKey;
    if (providerId) where.providerId = providerId;
    if (status) where.status = status;

    const records = await prisma.aIGenerationRecord.findMany({
      where,
      take: Math.min(limit, 500),
      orderBy: { createdAt: "desc" },
      include: {
        workspace: { select: { id: true, name: true } },
        model: { select: { id: true, name: true } },
        provider: { select: { id: true, name: true } },
        promptVersion: { select: { id: true, versionNumber: true, template: { select: { key: true } } } }
      }
    });

    const redactedRecords = records.map((record) => {
      // Intentionally omitting userPrompt / sensitive fields if they existed, though AIGenerationRecord
      // only stores metadata (inputReferences/outputReferences). We still double-check.
      return {
        id: record.id,
        workspaceId: record.workspaceId,
        workspaceName: record.workspace.name,
        featureKey: record.featureKey,
        provider: record.provider?.name,
        model: record.model?.name,
        promptKey: record.promptVersion?.template?.key,
        promptVersion: record.promptVersion?.versionNumber,
        routingDecision: record.routingDecision,
        status: record.status,
        failureReason: record.failureReason,
        latencyMs: record.latencyMs,
        creditsConsumed: record.creditsConsumed,
        estimatedProviderCost: record.estimatedProviderCost,
        actualProviderCost: record.actualProviderCost,
        createdAt: record.createdAt,
      };
    });

    // Aggregations
    const aggregations = await prisma.aIGenerationRecord.aggregate({
      where,
      _avg: { latencyMs: true },
      _sum: { creditsConsumed: true, estimatedProviderCost: true, actualProviderCost: true },
      _count: { id: true }
    });

    const errorCount = await prisma.aIGenerationRecord.count({
      where: { ...where, status: "FAILED" }
    });

    return NextResponse.json({ 
      records: redactedRecords,
      stats: {
        totalGenerations: aggregations._count.id,
        averageLatencyMs: aggregations._avg.latencyMs,
        totalCreditsConsumed: aggregations._sum.creditsConsumed,
        totalEstimatedCost: aggregations._sum.estimatedProviderCost,
        totalActualCost: aggregations._sum.actualProviderCost,
        totalErrors: errorCount,
        errorRate: aggregations._count.id > 0 ? (errorCount / aggregations._count.id) : 0
      }
    });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "Telemetry could not be loaded." }, { status: 500 });
  }
}
