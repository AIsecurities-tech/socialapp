import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { apiAccessErrorResponse, requireWorkspaceContext } from "@/lib/api-auth";

export async function GET(req: NextRequest) {
  try {
    const requestedBrandId = req.nextUrl.searchParams.get("brandId") ?? undefined;
    const context = await requireWorkspaceContext(requestedBrandId);

    const VALID_STATUSES = ["DRAFT", "GENERATING", "REVIEW", "APPROVED", "SCHEDULED", "PUBLISHING", "PUBLISHED", "FAILED", "REJECTED"] as const;
    const requestedStatus = req.nextUrl.searchParams.get("status")?.toUpperCase();
    const status = VALID_STATUSES.find((candidate) => candidate === requestedStatus);
    if (requestedStatus && !status) {
      return NextResponse.json({ error: "Unknown content status filter." }, { status: 400 });
    }

    const posts = await prisma.post.findMany({
      where: { brandId: context.brandId, ...(status ? { status } : {}) },
      select: {
        id: true,
        contentType: true,
        status: true,
        scheduledAt: true,
        createdAt: true,
        updatedAt: true,
        variants: {
          orderBy: [{ isSelected: "desc" }, { createdAt: "asc" }],
          select: { id: true, platform: true, caption: true, hashtags: true, language: true, isSelected: true },
        },
        media: {
          orderBy: { createdAt: "asc" },
          select: { id: true, type: true, url: true, provider: true },
        },
      },
      orderBy: [{ scheduledAt: "asc" }, { createdAt: "desc" }],
      take: 250,
    });

    const counts = await prisma.post.groupBy({
      by: ["status"],
      where: { brandId: context.brandId },
      _count: { _all: true },
    });

    return NextResponse.json({
      brand: { id: context.brandId, name: context.brandName },
      posts,
      appliedStatus: status ?? null,
      counts: Object.fromEntries(counts.map((row) => [row.status, row._count._all])),
    });
  } catch (error) {
    const accessResponse = apiAccessErrorResponse(error);
    if (accessResponse) return accessResponse;
    return NextResponse.json({ error: "Content could not be loaded.", code: "POSTS_LOAD_FAILED" }, { status: 500 });
  }
}
