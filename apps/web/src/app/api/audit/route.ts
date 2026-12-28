import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { apiAccessErrorResponse, requireWorkspaceContext } from "@/lib/api-auth";

/** Client-visible activity trail for the current workspace (design spec §2.4:
 * the audit trail is visible to the client, not only to administrators). */
export async function GET(req: NextRequest) {
  try {
    const context = await requireWorkspaceContext();
    const postId = req.nextUrl.searchParams.get("postId")?.trim();

    const entries = await prisma.auditLog.findMany({
      where: { workspaceId: context.workspaceId },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        action: true,
        metadata: true,
        createdAt: true,
        user: { select: { email: true, name: true } },
      },
    });

    const scoped = postId
      ? entries.filter((entry) => {
          const metadata = entry.metadata as Record<string, unknown> | null;
          return metadata?.postId === postId;
        })
      : entries;

    return NextResponse.json({
      entries: scoped.map((entry) => ({
        id: entry.id,
        action: entry.action,
        actor: entry.user?.name ?? entry.user?.email ?? "system",
        createdAt: entry.createdAt,
        postId: (entry.metadata as Record<string, unknown> | null)?.postId ?? null,
      })),
    });
  } catch (error) {
    const accessResponse = apiAccessErrorResponse(error);
    if (accessResponse) return accessResponse;
    return NextResponse.json({ error: "Activity could not be loaded." }, { status: 500 });
  }
}
