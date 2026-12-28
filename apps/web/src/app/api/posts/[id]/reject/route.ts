import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@socialapp/db";
import { assertSufficientCredits, InsufficientCreditsError } from "@socialapp/core";
import { apiAccessErrorResponse, requireOwnedPost, requireWorkspaceContext } from "@/lib/api-auth";
import { enqueuePostGeneration, QueueUnavailableError } from "@/lib/enqueue-generation";

const Schema = z.object({ regenerate: z.boolean().default(false) }).strict();

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const parsed = Schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid rejection request." }, { status: 400 });

  try {
    const { id } = await params;
    const owned = await requireOwnedPost(id);
    if (owned.role === "VIEWER") return NextResponse.json({ error: "Editor access is required." }, { status: 403 });
    if (owned.post.status !== "REVIEW") {
      return NextResponse.json({ error: `Only content in review can be rejected. Current state: ${owned.post.status}.`, code: "INVALID_TRANSITION" }, { status: 409 });
    }

    await prisma.$transaction([
      prisma.post.update({ where: { id }, data: { status: "REJECTED" } }),
      prisma.auditLog.create({ data: { workspaceId: owned.workspaceId, userId: owned.userId, action: "POST_REJECTED", metadata: { postId: id, regenerate: parsed.data.regenerate } } }),
    ]);

    if (!parsed.data.regenerate) return NextResponse.json({ postId: id, status: "REJECTED" });

    const context = await requireWorkspaceContext(owned.post.brandId);
    await assertSufficientCredits(context.workspaceId, 1);
    const previousVariant = await prisma.postVariant.findFirst({ where: { postId: id }, orderBy: [{ isSelected: "desc" }, { createdAt: "asc" }], select: { platform: true } });
    const queued = await enqueuePostGeneration({
      workspaceId: context.workspaceId,
      brandId: context.brandId,
      planId: context.planId,
      contentType: owned.post.contentType,
      platform: previousVariant?.platform ?? "INSTAGRAM",
      objective: "Create a revised version of a rejected content draft",
      specialInstructions: "Produce a meaningfully different angle from the previous draft",
    });
    return NextResponse.json({ postId: id, status: "REJECTED", regeneration: queued }, { status: 202 });
  } catch (error) {
    const accessResponse = apiAccessErrorResponse(error);
    if (accessResponse) return accessResponse;
    if (error instanceof InsufficientCreditsError) return NextResponse.json({ error: "Not enough credits to regenerate.", code: "INSUFFICIENT_CREDITS" }, { status: 402 });
    if (error instanceof QueueUnavailableError) return NextResponse.json({ error: error.message, code: "QUEUE_UNAVAILABLE" }, { status: 503 });
    return NextResponse.json({ error: "Content could not be rejected." }, { status: 500 });
  }
}
