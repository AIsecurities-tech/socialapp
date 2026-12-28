import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ContentType } from "@socialapp/db";
import { assertSufficientCredits, InsufficientCreditsError } from "@socialapp/core";
import { apiAccessErrorResponse, requireWorkspaceContext } from "@/lib/api-auth";
import { enqueuePostGeneration, QueueUnavailableError } from "@/lib/enqueue-generation";
import { FeatureDisabledError, assertFeatureEnabled } from "@/lib/feature-flags";

const CONTENT_TYPES = [
  "PROMOTIONAL", "EDUCATIONAL", "PRODUCT", "SERVICE", "TESTIMONIAL", "ANNOUNCEMENT",
  "FESTIVAL", "SEASONAL", "LOCAL_EVENT", "QUESTION", "POLL", "STORY", "REEL", "TIKTOK", "CAROUSEL", "AD",
] as const;
const PLATFORMS = ["INSTAGRAM", "FACEBOOK", "TIKTOK", "LINKEDIN", "X", "PINTEREST", "GOOGLE_BUSINESS"] as const;

const BulkSchema = z
  .object({
    brandId: z.string().min(1).optional(),
    count: z.number().int().min(1).max(60),
    platforms: z.array(z.enum(PLATFORMS)).min(1),
    language: z.string().trim().min(2).max(16).optional(),
    contentMix: z.record(z.enum(CONTENT_TYPES), z.number().min(0).max(1)).optional(),
  })
  .strict()
  .refine((value) => !value.contentMix || Object.values(value.contentMix).some((share) => share > 0), {
    message: "At least one content mix value must be greater than zero.",
    path: ["contentMix"],
  });

const DEFAULT_MIX_RATIO: Partial<Record<ContentType, number>> = {
  EDUCATIONAL: 0.33,
  PROMOTIONAL: 0.27,
  ANNOUNCEMENT: 0.17,
  TESTIMONIAL: 0.1,
  FESTIVAL: 0.07,
  REEL: 0.06,
};

export async function POST(req: NextRequest) {
  const parsed = BulkSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Check the batch settings and try again.", fields: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  try {
    const context = await requireWorkspaceContext(parsed.data.brandId);
    await assertFeatureEnabled(
      "client.bulk_generation",
      context.workspaceId,
      "Batch generation is turned off for this platform. Single generations still work."
    );
    await assertSufficientCredits(context.workspaceId, parsed.data.count);

    const mix = expandMix(parsed.data.contentMix, parsed.data.count);
    const jobs: Array<{ jobId: string; postId: string }> = [];

    for (let index = 0; index < mix.length; index += 1) {
      jobs.push(
        await enqueuePostGeneration({
          workspaceId: context.workspaceId,
          brandId: context.brandId,
          planId: context.planId,
          contentType: mix[index],
          platform: parsed.data.platforms[index % parsed.data.platforms.length],
          language: parsed.data.language,
          objective: "Build a balanced monthly content calendar",
        })
      );
    }

    return NextResponse.json({ enqueued: jobs.length, jobs }, { status: 202 });
  } catch (error) {
    const accessResponse = apiAccessErrorResponse(error);
    if (accessResponse) return accessResponse;
    if (error instanceof FeatureDisabledError) {
      return NextResponse.json({ error: error.message, code: "FEATURE_DISABLED" }, { status: 403 });
    }
    if (error instanceof InsufficientCreditsError) {
      return NextResponse.json(
        { error: "Not enough credits for this batch. Reduce the count or upgrade your plan.", code: "INSUFFICIENT_CREDITS" },
        { status: 402 }
      );
    }
    if (error instanceof QueueUnavailableError) {
      return NextResponse.json({ error: error.message, code: "QUEUE_UNAVAILABLE" }, { status: 503 });
    }
    return NextResponse.json(
      { error: "The batch could not be queued.", code: "BATCH_START_FAILED" },
      { status: 500 }
    );
  }
}

function expandMix(customMix: Partial<Record<ContentType, number>> | undefined, count: number): ContentType[] {
  const entries = Object.entries(customMix ?? DEFAULT_MIX_RATIO).filter(([, share]) => (share ?? 0) > 0) as [ContentType, number][];
  const result: ContentType[] = [];

  for (const [type, share] of entries) {
    const amount = Math.round(share * count);
    for (let index = 0; index < amount; index += 1) result.push(type);
  }
  while (result.length < count) result.push(entries[result.length % entries.length][0]);

  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result.slice(0, count);
}
