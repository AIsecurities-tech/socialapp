import { NextResponse } from "next/server";
import { z } from "zod";
import { requireWorkspaceContext } from "@/lib/api-auth";
import { routeAIRequest } from "@socialapp/core";

const requestSchema = z.object({
  content: z.string().min(1).max(2000),
});

export async function POST(req: Request) {
  try {
    const context = await requireWorkspaceContext();
    const body = await req.json();
    const { content } = requestSchema.parse(body);

    const systemPrompt = "You are an expert social media AI quality evaluator.\n" +
"Analyze the provided text and return a JSON object with a checklist.\n" +
"Return exactly this JSON schema:\n" +
"{\n" +
"  \"score\": number (0-100),\n" +
"  \"feedback\": \"A short overall sentence.\",\n" +
"  \"checklist\": [\n" +
"    { \"label\": \"Strong Hook\", \"passed\": boolean },\n" +
"    { \"label\": \"Clear CTA\", \"passed\": boolean },\n" +
"    { \"label\": \"Engaging Tone\", \"passed\": boolean }\n" +
"  ]\n" +
"}";

    const response = await routeAIRequest({
      workspaceId: context.workspaceId,
      planId: context.planId ?? "free",
      operation: "TEXT_GENERATION",
      request: {
        operation: "TEXT_GENERATION",
        prompt: systemPrompt + "\n\nContent to Evaluate:\n" + content + "\n\nReturn JSON.",
      },
    });

    let result;
    try {
      const respContent = response.content ?? "";
      const jsonMatch = respContent.match(/\{[\s\S]*\}/);
      const rawJson = jsonMatch ? jsonMatch[0] : respContent;
      result = JSON.parse(rawJson);
    } catch (e) {
      result = {
        score: 0,
        feedback: "Could not evaluate quality.",
        checklist: [],
      };
    }

    return NextResponse.json({ result });
  } catch (error: any) {
    console.error("[QUALITY_CHECK_ERROR]", error);
    return NextResponse.json(
      { error: "Failed to process quality check" },
      { status: 500 }
    );
  }
}
