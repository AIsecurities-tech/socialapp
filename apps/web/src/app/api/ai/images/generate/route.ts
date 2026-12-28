import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { assertSufficientCredits, InsufficientCreditsError } from "@socialapp/core";
import { apiAccessErrorResponse, requireWorkspaceContext } from "@/lib/api-auth";
import { enqueueImageGeneration, QueueUnavailableError } from "@/lib/enqueue-generation";
import { FeatureDisabledError, assertFeatureEnabled } from "@/lib/feature-flags";
import { prisma } from "@socialapp/db";

const ImageSchema = z
  .object({
    brandId: z.string().min(1).optional(),
    template: z.enum(["product", "lifestyle", "abstract", "infographic"]),
    ratio: z.enum(["1:1", "4:5", "9:16", "16:9"]),
    prompt: z.string().trim().min(8, "Describe the image in at least 8 characters.").max(1200),
    useMyBrand: z.boolean().optional(),
  })
  .strict();

export async function POST(req: NextRequest) {
  const parsed = ImageSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Check the image brief and try again.", fields: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  try {
    const context = await requireWorkspaceContext(parsed.data.brandId);
    await assertFeatureEnabled(
      "client.image_generation",
      context.workspaceId,
      "Visual generation is turned off for this platform."
    );
    await assertSufficientCredits(context.workspaceId, 5);
    const contentType = parsed.data.template === "infographic" ? "EDUCATIONAL" : "PRODUCT";

    let finalPrompt = parsed.data.prompt;

    if (parsed.data.useMyBrand && context.brandId) {
      const brand = await prisma.brand.findUnique({
        where: { id: context.brandId },
        select: { name: true, description: true, tone: true, industry: true },
      });
      if (brand) {
        finalPrompt = "Brand Context: " + brand.name + " (" + (brand.industry ?? "Business") + "). " + (brand.description ?? "") + ". Tone: " + (brand.tone ?? "Professional") + ". \n" +
        "Visual Request: " + finalPrompt;
      }
    }

    const queued = await enqueueImageGeneration({
      workspaceId: context.workspaceId,
      brandId: context.brandId,
      planId: context.planId,
      contentType,
      template: parsed.data.template,
      ratio: parsed.data.ratio,
      prompt: finalPrompt,
    });

    return NextResponse.json({ ...queued, status: "QUEUED" }, { status: 202 });
  } catch (error) {
    const accessResponse = apiAccessErrorResponse(error);
    if (accessResponse) return accessResponse;
    if (error instanceof FeatureDisabledError) {
      return NextResponse.json({ error: error.message, code: "FEATURE_DISABLED" }, { status: 403 });
    }
    if (error instanceof InsufficientCreditsError) {
      return NextResponse.json(
        { error: "Image generation requires 5 credits.", code: "INSUFFICIENT_CREDITS" },
        { status: 402 }
      );
    }
    if (error instanceof QueueUnavailableError) {
      return NextResponse.json({ error: error.message, code: "QUEUE_UNAVAILABLE" }, { status: 503 });
    }
    return NextResponse.json(
      { error: "Image generation could not be started.", code: "GENERATION_START_FAILED" },
      { status: 500 }
    );
  }
}
