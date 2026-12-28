import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { apiAccessErrorResponse, requireOwnedPost } from "@/lib/api-auth";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const context = await requireOwnedPost(id);
    if (context.role === "VIEWER") return NextResponse.json({ error: "Editor access is required." }, { status: 403 });
    if (context.post.status !== "REVIEW") {
      return NextResponse.json({ error: `Only content in review can be approved. Current state: ${context.post.status}.`, code: "INVALID_TRANSITION" }, { status: 409 });
    }

    const [, post] = await prisma.$transaction([
      prisma.auditLog.create({ data: { workspaceId: context.workspaceId, userId: context.userId, action: "POST_APPROVED", metadata: { postId: id } } }),
      prisma.post.update({ where: { id }, data: { status: "APPROVED" } }),
    ]);
    return NextResponse.json({ post });
  } catch (error) {
    const accessResponse = apiAccessErrorResponse(error);
    if (accessResponse) return accessResponse;
    return NextResponse.json({ error: "Content could not be approved." }, { status: 500 });
  }
}
