import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { apiAccessErrorResponse, requireClientIdentity } from "@/lib/api-auth";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireClientIdentity();
    const { id } = await params;
    const job = await prisma.job.findUnique({ where: { id } });

    if (!job?.workspaceId) {
      return NextResponse.json({ error: "Generation job not found.", code: "JOB_NOT_FOUND" }, { status: 404 });
    }

    const membership = await prisma.membership.findUnique({
      where: { userId_workspaceId: { userId: user.id, workspaceId: job.workspaceId } },
      select: { id: true },
    });
    if (!membership) {
      return NextResponse.json({ error: "Generation job not found.", code: "JOB_NOT_FOUND" }, { status: 404 });
    }

    const payload = job.payload as Record<string, unknown>;
    const postId = typeof payload.postId === "string" ? payload.postId : null;
    const post = postId
      ? await prisma.post.findFirst({
          where: { id: postId, brand: { workspaceId: job.workspaceId } },
          select: {
            id: true,
            status: true,
            contentType: true,
            variants: {
              orderBy: { createdAt: "asc" },
              select: { id: true, platform: true, caption: true, hashtags: true, language: true, isSelected: true },
            },
            media: {
              orderBy: { createdAt: "asc" },
              select: { id: true, type: true, url: true, provider: true },
            },
          },
        })
      : null;

    const failure = publicFailure(job.error);
    return NextResponse.json({
      job: { id: job.id, status: job.status, attempts: job.attempts, updatedAt: job.updatedAt },
      post,
      ...(failure ? { error: failure.message, code: failure.code } : {}),
    });
  } catch (error) {
    const accessResponse = apiAccessErrorResponse(error);
    if (accessResponse) return accessResponse;
    return NextResponse.json({ error: "Job status is unavailable.", code: "JOB_STATUS_FAILED" }, { status: 500 });
  }
}

function publicFailure(error: string | null) {
  if (!error) return null;
  if (/PROVIDER_NOT_CONFIGURED|not configured|No routing rule/i.test(error)) {
    return {
      code: "PROVIDER_NOT_CONFIGURED",
      message: "No eligible AI provider is configured for this feature. Ask an administrator to connect one and test it.",
    };
  }
  if (/QUEUE_UNAVAILABLE/i.test(error)) {
    return { code: "QUEUE_UNAVAILABLE", message: "The generation queue is unavailable. Try again shortly." };
  }
  return { code: "GENERATION_FAILED", message: "Generation failed without creating output. Try again or review provider health." };
}
