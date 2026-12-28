import { NextResponse } from "next/server";
import { CampaignService, CreateCampaignRequest } from "@socialapp/core/src/campaigns/campaign.service";
import { assertSufficientCredits } from "@socialapp/core";
import { apiAccessErrorResponse, requireWorkspaceContext } from "@/lib/api-auth";

export async function POST(req: Request) {
  try {
    const context = await requireWorkspaceContext();

    const body = await req.json();
    const { name, goal, moduleType, inputs, platforms } = body;

    // MVP rule: at least 1 credit available to initiate
    await assertSufficientCredits(context.workspaceId, 1);

    const request: CreateCampaignRequest = {
      workspaceId: context.workspaceId,
      brandId: context.brandId,
      name,
      goal,
      moduleType,
      inputs,
      platforms
    };

    const campaign = await CampaignService.createCampaign(request);

    return NextResponse.json({ success: true, campaign });
  } catch (err: any) {
    const accessResponse = apiAccessErrorResponse(err);
    if (accessResponse) return accessResponse;
    
    if (err.name === "InsufficientCreditsError") {
      return NextResponse.json({ error: "Insufficient credits", code: "CREDITS_EXHAUSTED" }, { status: 402 });
    }
    return NextResponse.json({ error: err.message || "Failed to generate campaign" }, { status: 500 });
  }
}
