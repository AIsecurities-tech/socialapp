import { NextRequest, NextResponse } from "next/server";
import { prisma, type SocialPlatform, type ContentType } from "@socialapp/db";
import { assertSufficientCredits, InsufficientCreditsError, QUEUE_NAMES } from "@socialapp/core";
import { apiAccessErrorResponse, requireWorkspaceContext } from "@/lib/api-auth";
import { enqueuePostGeneration, QueueUnavailableError } from "@/lib/enqueue-generation";

/** Credits one caption draft costs (same as /api/ai/generate and the AI generation worker). */
const CAPTION_CREDIT_COST = 1;
const CONTENT_PATH = "/dashboard/content";

const FILL_DRAFTS: ReadonlyArray<{
  contentType: ContentType;
  platform: SocialPlatform;
  objective: string;
  specialInstructions: string;
}> = [
  {
    contentType: "EDUCATIONAL",
    platform: "LINKEDIN",
    objective: "Provide a helpful tip to fill a gap in the content calendar",
    specialInstructions: "Make it engaging and valuable for the audience.",
  },
  {
    contentType: "PROMOTIONAL",
    platform: "INSTAGRAM",
    objective: "Highlight a key offering to fill a gap in the content calendar",
    specialInstructions: "Use a friendly and welcoming tone.",
  },
];

const FILL_DRAFT_COUNT = FILL_DRAFTS.length;
const FILL_CREDIT_COST = FILL_DRAFT_COUNT * CAPTION_CREDIT_COST;

/**
 * Queues two caption drafts for the current brand.
 *
 * Responses (all JSON):
 * - 200 `{ filled: 2, requested: 2, creditCost, contentPath }`
 * - 402 `{ error, code: "INSUFFICIENT_CREDITS", filled: 0, requested, creditCost }`
 * - 403 `{ error, code: "EDITOR_REQUIRED" | <access code>, filled: 0 }`
 * - 409 `{ error, code: "FILL_IN_PROGRESS" | "PLAN_REQUIRED" | <access code>, filled: 0 }`
 * - 503/500 `{ error, code, filled: 0 | 1, requested, contentPath }` (partial or failed enqueue, never retried)
 */
export async function POST(req: NextRequest) {
  let queued = 0;
  try {
    const body = await req.json().catch(() => ({}));
    const brandId = typeof body?.brandId === "string" && body.brandId ? body.brandId : undefined;
    const context = await requireWorkspaceContext(brandId);

    if (context.role === "VIEWER") {
      return NextResponse.json(
        { error: "Editor access is required to draft posts.", code: "EDITOR_REQUIRED", filled: 0 },
        { status: 403 }
      );
    }

    if (!context.planId) {
      return NextResponse.json(
        { error: "This workspace has no plan, so drafts cannot be created.", code: "PLAN_REQUIRED", filled: 0 },
        { status: 409 }
      );
    }
    const planId = context.planId;

    const inProgress = await prisma.job.count({
      where: {
        workspaceId: context.workspaceId,
        queue: QUEUE_NAMES.AI_GENERATION,
        type: "GENERATE_POST",
        status: { in: ["QUEUED", "RUNNING"] },
        AND: [
          { payload: { path: ["brandId"], equals: context.brandId } },
          { OR: FILL_DRAFTS.map(({ objective }) => ({ payload: { path: ["objective"], equals: objective } })) },
        ],
      },
    });
    if (inProgress > 0) {
      return NextResponse.json(
        {
          error: "Drafts from an earlier fill are still being written. Check your content list before trying again.",
          code: "FILL_IN_PROGRESS",
          filled: 0,
          contentPath: CONTENT_PATH,
        },
        { status: 409 }
      );
    }

    await assertSufficientCredits(context.workspaceId, FILL_CREDIT_COST);

    for (const draft of FILL_DRAFTS) {
      await enqueuePostGeneration({
        workspaceId: context.workspaceId,
        brandId: context.brandId,
        planId,
        ...draft,
      });
      queued++;
    }

    return NextResponse.json({
      filled: queued,
      requested: FILL_DRAFT_COUNT,
      creditCost: FILL_CREDIT_COST,
      contentPath: CONTENT_PATH,
    });
  } catch (error) {
    const accessResponse = apiAccessErrorResponse(error);
    if (accessResponse) return accessResponse;

    if (error instanceof InsufficientCreditsError) {
      return NextResponse.json(
        {
          error: `Drafting ${FILL_DRAFT_COUNT} posts needs ${FILL_CREDIT_COST} credits. Upgrade your plan or add credits to continue.`,
          code: "INSUFFICIENT_CREDITS",
          filled: 0,
          requested: FILL_DRAFT_COUNT,
          creditCost: FILL_CREDIT_COST,
        },
        { status: 402 }
      );
    }

    const partial = queued > 0;
    return NextResponse.json(
      {
        error: partial
          ? `${queued} of ${FILL_DRAFT_COUNT} drafts was queued. The rest could not be queued and was not retried.`
          : "No drafts were queued.",
        code: partial ? "PARTIAL_FILL" : error instanceof QueueUnavailableError ? "QUEUE_UNAVAILABLE" : "FILL_START_FAILED",
        filled: queued,
        requested: FILL_DRAFT_COUNT,
        contentPath: CONTENT_PATH,
      },
      { status: partial || error instanceof QueueUnavailableError ? 503 : 500 }
    );
  }
}
