import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { isPublisherConfigured, publishingQueue } from "@socialapp/core";
import { apiAccessErrorResponse, requireOwnedPost } from "@/lib/api-auth";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const context = await requireOwnedPost(id);
    if (context.role === "VIEWER") return NextResponse.json({ error: "Editor access is required." }, { status: 403 });
    if (context.post.status !== "SCHEDULED") {
      return NextResponse.json({ error: `Only scheduled content can be published. Current state: ${context.post.status}.`, code: "INVALID_TRANSITION" }, { status: 409 });
    }

    const variants = await prisma.postVariant.findMany({
      where: { postId: id, isSelected: true },
      include: { socialAccount: { select: { status: true, accessToken: true } } },
    });
    if (variants.length === 0) return NextResponse.json({ error: "Select a content variant before publishing." }, { status: 409 });

    const unavailable = variants.find((variant) => variant.socialAccount?.status !== "CONNECTED" || !variant.socialAccount.accessToken || !isPublisherConfigured(variant.platform));
    if (unavailable) {
      return NextResponse.json(
        { error: `${unavailable.platform} publishing is not configured and verified. No publish job was created.`, code: "INTEGRATION_NOT_CONFIGURED" },
        { status: 503 }
      );
    }

    for (const variant of variants) {
      await publishingQueue.add("publish-variant", { postVariantId: variant.id });
    }
    await prisma.auditLog.create({ data: { workspaceId: context.workspaceId, userId: context.userId, action: "POST_PUBLISH_QUEUED", metadata: { postId: id, variants: variants.length } } });
    return NextResponse.json({ enqueued: variants.length }, { status: 202 });
  } catch (error) {
    const accessResponse = apiAccessErrorResponse(error);
    if (accessResponse) return accessResponse;
    return NextResponse.json({ error: "Publishing could not be started." }, { status: 500 });
  }
}
