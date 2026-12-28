import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { adminAccessErrorResponse, requireAdmin } from "@/lib/admin-auth";

const STATUSES = ["DRAFT", "GENERATING", "REVIEW", "APPROVED", "SCHEDULED", "PUBLISHING", "PUBLISHED", "FAILED", "REJECTED"] as const;

/**
 * Cross-workspace content view for support and oversight.
 *
 * Read-only by design: an operator can see what exists and diagnose failures,
 * but editing a client's content belongs to the client.
 */
export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const requested = req.nextUrl.searchParams.get("status")?.toUpperCase();
    const status = STATUSES.find((candidate) => candidate === requested);
    const workspaceId = req.nextUrl.searchParams.get("workspaceId")?.trim() || undefined;

    const [posts, counts, failures] = await Promise.all([
      prisma.post.findMany({
        where: {
          ...(status ? { status } : {}),
          ...(workspaceId ? { brand: { workspaceId } } : {}),
        },
        orderBy: { createdAt: "desc" },
        take: 100,
        select: {
          id: true, contentType: true, status: true, scheduledAt: true, createdAt: true,
          brand: { select: { name: true, workspace: { select: { id: true, name: true } } } },
          variants: {
            where: { isSelected: true },
            take: 1,
            select: { platform: true, caption: true },
          },
          _count: { select: { variants: true } },
        },
      }),
      prisma.post.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.post.count({ where: { status: { in: ["FAILED", "REJECTED"] } } }),
    ]);

    return NextResponse.json({
      posts: posts.map((post) => ({
        id: post.id,
        contentType: post.contentType,
        status: post.status,
        scheduledAt: post.scheduledAt,
        createdAt: post.createdAt,
        brandName: post.brand.name,
        workspaceId: post.brand.workspace.id,
        workspaceName: post.brand.workspace.name,
        platform: post.variants[0]?.platform ?? null,
        /** Truncated: the panel shows enough to identify a post, not to read it whole. */
        excerpt: post.variants[0]?.caption?.slice(0, 160) ?? null,
        variantCount: post._count.variants,
      })),
      byStatus: Object.fromEntries(counts.map((row) => [row.status, row._count._all])),
      total: counts.reduce((sum, row) => sum + row._count._all, 0),
      needsAttention: failures,
      statuses: STATUSES,
    });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "Content could not be loaded." }, { status: 500 });
  }
}
