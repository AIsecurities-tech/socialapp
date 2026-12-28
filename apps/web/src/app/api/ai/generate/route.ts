import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { assertSufficientCredits, InsufficientCreditsError } from "@socialapp/core";
import { apiAccessErrorResponse, requireWorkspaceContext } from "@/lib/api-auth";
import { enqueuePostGeneration, QueueUnavailableError } from "@/lib/enqueue-generation";

const GenerateSchema = z
  .object({
    brandId: z.string().min(1).optional(),
    contentType: z.enum([
      "PROMOTIONAL", "EDUCATIONAL", "PRODUCT", "SERVICE", "TESTIMONIAL", "ANNOUNCEMENT",
      "FESTIVAL", "SEASONAL", "LOCAL_EVENT", "QUESTION", "POLL", "STORY", "REEL", "TIKTOK", "CAROUSEL", "AD",
    ]),
    platform: z.enum(["INSTAGRAM", "FACEBOOK", "TIKTOK", "LINKEDIN", "X", "PINTEREST", "GOOGLE_BUSINESS"]),
    objective: z.string().trim().min(3).max(240),
    tone: z.string().trim().min(2).max(80).optional(),
    language: z.string().trim().min(2).max(16).optional(),
    specialInstructions: z.string().trim().max(600).optional(),
  })
  .strict();

/** Authenticated, non-blocking caption generation. Tenant and plan IDs are
 * derived from the current membership and are never trusted from the client. */
export async function POST(req: NextRequest) {
  const parsed = GenerateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Check the generation details and try again.", fields: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  try {
    const context = await requireWorkspaceContext(parsed.data.brandId);
    await assertSufficientCredits(context.workspaceId, 1);

    const queued = await enqueuePostGeneration({
      workspaceId: context.workspaceId,
      brandId: context.brandId,
      planId: context.planId,
      contentType: parsed.data.contentType,
      platform: parsed.data.platform,
      objective: parsed.data.objective,
      tone: parsed.data.tone,
      language: parsed.data.language,
      specialInstructions: parsed.data.specialInstructions,
    });

    return NextResponse.json({ ...queued, status: "QUEUED" }, { status: 202 });
  } catch (error) {
    const accessResponse = apiAccessErrorResponse(error);
    if (accessResponse) return accessResponse;
    if (error instanceof InsufficientCreditsError) {
      return NextResponse.json(
        { error: "Usage limit reached. Upgrade your plan to continue.", code: "INSUFFICIENT_CREDITS" },
        { status: 402 }
      );
    }
    if (error instanceof QueueUnavailableError) {
      return NextResponse.json({ error: error.message, code: "QUEUE_UNAVAILABLE" }, { status: 503 });
    }
    return NextResponse.json(
      { error: "Generation could not be started.", code: "GENERATION_START_FAILED" },
      { status: 500 }
    );
  }
}
