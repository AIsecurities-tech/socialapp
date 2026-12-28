import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { adminAccessErrorResponse, requireAdmin } from "@/lib/admin-auth";

/**
 * Platform-wide analytics.
 *
 * Only figures the database can actually prove are returned. Engagement metrics
 * that would require live platform APIs are reported as unavailable instead of
 * being estimated.
 */
export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const days = Math.min(365, Math.max(1, Number(req.nextUrl.searchParams.get("days") ?? 30) || 30));
    const since = new Date(Date.now() - days * 86400000);

    const [
      workspaces,
      newWorkspaces,
      users,
      brands,
      postsByStatus,
      postsInWindow,
      generationsByOperation,
      connectedAccounts,
      planDistribution,
      topWorkspaces,
      analyticsRows,
    ] = await Promise.all([
      prisma.workspace.count(),
      prisma.workspace.count({ where: { createdAt: { gte: since } } }),
      prisma.user.count(),
      prisma.brand.count(),
      prisma.post.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.post.count({ where: { createdAt: { gte: since } } }),
      prisma.usage.groupBy({
        by: ["operation"],
        where: { createdAt: { gte: since } },
        _count: { _all: true },
        _sum: { creditsSpent: true },
      }),
      prisma.socialAccount.count({ where: { status: "CONNECTED" } }),
      prisma.subscription.groupBy({ by: ["planId"], _count: { _all: true } }),
      prisma.usage.groupBy({
        by: ["workspaceId"],
        where: { createdAt: { gte: since } },
        _sum: { creditsSpent: true },
        orderBy: { _sum: { creditsSpent: "desc" } },
        take: 10,
      }),
      prisma.analytics.count(),
    ]);

    const plans = await prisma.plan.findMany({ select: { id: true, name: true } });
    const planNames = new Map(plans.map((plan) => [plan.id, plan.name]));

    const workspaceNames = new Map(
      (
        await prisma.workspace.findMany({
          where: { id: { in: topWorkspaces.map((row) => row.workspaceId) } },
          select: { id: true, name: true },
        })
      ).map((workspace) => [workspace.id, workspace.name])
    );

    return NextResponse.json({
      windowDays: days,
      totals: {
        workspaces,
        newWorkspaces,
        users,
        brands,
        connectedAccounts,
        postsInWindow,
      },
      postsByStatus: Object.fromEntries(postsByStatus.map((row) => [row.status, row._count._all])),
      generations: generationsByOperation.map((row) => ({
        operation: row.operation,
        requests: row._count._all,
        creditsSpent: row._sum.creditsSpent ?? 0,
      })),
      planDistribution: planDistribution.map((row) => ({
        plan: planNames.get(row.planId) ?? row.planId,
        workspaces: row._count._all,
      })),
      topWorkspaces: topWorkspaces.map((row) => ({
        workspaceId: row.workspaceId,
        name: workspaceNames.get(row.workspaceId) ?? row.workspaceId,
        creditsSpent: row._sum.creditsSpent ?? 0,
      })),
      engagement: {
        available: analyticsRows > 0,
        recordCount: analyticsRows,
        reason:
          analyticsRows > 0
            ? null
            : "No engagement metrics have been ingested. Reach, impressions, and likes require live platform API access, which is not connected in this deployment.",
      },
    });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "Analytics could not be loaded." }, { status: 500 });
  }
}
