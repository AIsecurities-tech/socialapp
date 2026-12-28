import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@socialapp/db";
import { apiAccessErrorResponse, requireOwnedPost } from "@/lib/api-auth";

const Schema = z.object({ scheduledAt: z.string().datetime() }).strict();

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Provide a valid ISO schedule time." }, { status: 400 });
  const scheduledAt = new Date(parsed.data.scheduledAt);
  if (scheduledAt.getTime() <= Date.now()) return NextResponse.json({ error: "Schedule time must be in the future." }, { status: 400 });

  try {
    const { id } = await params;
    const context = await requireOwnedPost(id);
    if (context.role === "VIEWER") return NextResponse.json({ error: "Editor access is required." }, { status: 403 });
    if (context.post.status !== "APPROVED") {
      return NextResponse.json({ error: `Only approved content can be scheduled. Current state: ${context.post.status}.`, code: "INVALID_TRANSITION" }, { status: 409 });
    }

    const [, post] = await prisma.$transaction([
      prisma.auditLog.create({ data: { workspaceId: context.workspaceId, userId: context.userId, action: "POST_SCHEDULED", metadata: { postId: id, scheduledAt: scheduledAt.toISOString() } } }),
      prisma.post.update({ where: { id }, data: { status: "SCHEDULED", scheduledAt } }),
    ]);
    return NextResponse.json({ post });
  } catch (error) {
    const accessResponse = apiAccessErrorResponse(error);
    if (accessResponse) return accessResponse;
    return NextResponse.json({ error: "Content could not be scheduled." }, { status: 500 });
  }
}
