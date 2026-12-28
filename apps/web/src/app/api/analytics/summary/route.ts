import { NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { apiAccessErrorResponse, requireWorkspaceContext } from "@/lib/api-auth";

/**
 * Analytics for the current brand.
 *
 * Platform performance metrics require a connected account and a real platform
 * API response, so `platformDataAvailable` is false until then. Content
 * production counts come from our own database and are always real.
 */
export async function GET() {
  try {
    const context = await requireWorkspaceContext();
    const brandScope = { brand: { workspaceId: context.workspaceId } };

    const [byStatus, byContentType, connectedAccounts, analyticsRows, totalPosts] = await Promise.all([
      prisma.post.groupBy({ by: ["status"], where: brandScope, _count: { _all: true } }),
      prisma.post.groupBy({ by: ["contentType"], where: brandScope, _count: { _all: true } }),
      prisma.socialAccount.count({ where: { ...brandScope, status: "CONNECTED" } }),
      prisma.analytics.findMany({
        where: { brandId: context.brandId },
        orderBy: { recordedAt: "desc" },
        take: 50,
        select: { id: true, metric: true, value: true, recordedAt: true },
      }),
      prisma.post.count({ where: brandScope }),
    ]);

    return NextResponse.json({
      brand: { id: context.brandId, name: context.brandName },
      production: {
        totalPosts,
        byStatus: byStatus.map((row) => ({ status: row.status, count: row._count._all })),
        byContentType: byContentType.map((row) => ({ contentType: row.contentType, count: row._count._all })),
      },
      platformDataAvailable: connectedAccounts > 0 && analyticsRows.length > 0,
      connectedAccounts,
      metrics: analyticsRows,
    });
  } catch (error) {
    return apiAccessErrorResponse(error) ?? NextResponse.json({ error: "Analytics could not be loaded." }, { status: 500 });
  }
}
