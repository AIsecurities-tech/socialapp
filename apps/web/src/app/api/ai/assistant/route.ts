import { NextResponse } from "next/server";
import { z } from "zod";
import { requireWorkspaceContext } from "@/lib/api-auth";
import { routeAIRequest } from "@socialapp/core";

const requestSchema = z.object({
  prompt: z.string().min(2).max(1000),
});

export async function POST(req: Request) {
  try {
    const context = await requireWorkspaceContext();
    const body = await req.json();
    const { prompt } = requestSchema.parse(body);

    const systemPrompt = "You are a highly capable AI marketing assistant for a social media SaaS platform.\n" +
"The user wants to perform an action. You must classify their intent and return a JSON object with a specific action.\n" +
"The available actions are:\n" +
"1. CREATE_POST: If the user wants to create a regular social media post.\n" +
"2. CREATE_CAMPAIGN: If the user mentions a campaign, weekend promotion, festival, or a multi-post strategy.\n" +
"3. CREATE_IMAGE: If the user wants an image, graphic, or visual.\n" +
"4. REPURPOSE: If the user wants to repurpose existing content (e.g., turn a post into a Reel).\n" +
"5. IDEAS: If the user wants content ideas or strategy suggestions.\n" +
"6. IMPROVE: If the user wants to make a caption better, more premium, or rewrite something.\n" +
"7. SCHEDULE: If the user wants to plan or schedule content for next week/month.\n\n" +
"Return exactly this JSON schema:\n" +
"{\n" +
"  \"action\": \"CREATE_POST\" | \"CREATE_CAMPAIGN\" | \"CREATE_IMAGE\" | \"REPURPOSE\" | \"IDEAS\" | \"IMPROVE\" | \"SCHEDULE\" | \"UNKNOWN\",\n" +
"  \"suggestedText\": \"A friendly response acknowledging the request and providing any immediate text ideas if applicable.\",\n" +
"  \"extractedTopics\": [\"topic1\", \"topic2\"]\n" +
"}";

    const response = await routeAIRequest({
      workspaceId: context.workspaceId,
      planId: context.planId ?? "free",
      operation: "TEXT_GENERATION",
      request: {
        operation: "TEXT_GENERATION",
        prompt: systemPrompt + "\n\nUser Request: " + prompt + "\n\nReturn JSON.",
      },
    });

    let result;
    try {
      const content = response.content ?? "";
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      const rawJson = jsonMatch ? jsonMatch[0] : content;
      result = JSON.parse(rawJson);
    } catch (e) {
      result = {
        action: "UNKNOWN",
        suggestedText: response.content ?? "Sorry, I couldn't understand that.",
        extractedTopics: [],
      };
    }

    return NextResponse.json({ result });
  } catch (error: any) {
    console.error("[SMART_ASSISTANT_ERROR]", error);
    return NextResponse.json(
      { error: "Failed to process assistant request" },
      { status: 500 }
    );
  }
}
