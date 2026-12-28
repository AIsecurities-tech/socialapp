import { PrismaClient, ContentType, SocialPlatform, PostStatus } from "@prisma/client";
import { BusinessContextService } from "../business/business-context.service";
import { PromptService } from "../ai/prompt.service";
import { aiGenerationQueue, imageGenerationQueue } from "../queue/queues";

const prisma = new PrismaClient();

export interface CreateCampaignRequest {
  workspaceId: string;
  brandId: string;
  name: string;
  goal?: string;
  moduleType: "CREATE_POST" | "FESTIVAL" | "HIRING" | "PRODUCT" | "OFFER";
  inputs: Record<string, any>;
  platforms: SocialPlatform[];
}

export class CampaignService {
  /**
   * Orchestrates the creation of a Campaign → ContentItem (Post) → PlatformVariant (PostVariant)
   * Integrates BusinessContextService to make content business-aware.
   */
  static async createCampaign(req: CreateCampaignRequest) {
    const { workspaceId, brandId, name, goal, moduleType, inputs, platforms } = req;

    // 1. Fetch Business Context
    const businessContextString = await BusinessContextService.getContextString(workspaceId);

    // 2. Create the Root Campaign
    const campaign = await prisma.campaign.create({
      data: {
        brandId,
        name,
        goal,
      }
    });

    // 3. Determine Content Strategy based on Module Type
    // For Phase 2C, we map each module request to a number of ContentItems (Posts)
    // and for each ContentItem, we generate PlatformVariants (PostVariants).
    // Here we will queue generation jobs for the AI workers.

    const contentTypeMap: Record<string, ContentType> = {
      CREATE_POST: "PROMOTIONAL",
      FESTIVAL: "FESTIVAL",
      HIRING: "ANNOUNCEMENT",
      PRODUCT: "PRODUCT",
      OFFER: "PROMOTIONAL"
    };

    const contentType = contentTypeMap[moduleType] || "PROMOTIONAL";

    // Create 1 ContentItem (Post) as a starting point for the campaign
    // A complex campaign might create 3-5 posts spread across a calendar.
    const postCount = moduleType === "FESTIVAL" ? 3 : 1;

    for (let i = 0; i < postCount; i++) {
      const post = await prisma.post.create({
        data: {
          brandId,
          campaignId: campaign.id,
          contentType,
          status: "DRAFT"
        }
      });

      // 4. Construct Prompt utilizing BusinessContext and PromptVersion
      const variables = {
        businessContextString,
        goal: goal || 'Engage audience and drive conversion',
        inputs: JSON.stringify(inputs)
      };

      const { promptText, promptVersionId } = await PromptService.getPrompt(moduleType, variables);

      // 5. Create Platform Variants for this Post
      for (const platform of platforms) {
        const variant = await prisma.postVariant.create({
          data: {
            postId: post.id,
            platform,
            isSelected: false
          }
        });

        // 6. Queue AI Generation (Routing engine handles Entitlements, Costs, etc.)
        // This is where Phase 2 routing interacts with the queue.
        await aiGenerationQueue.add("generate-variant", {
          workspaceId,
          variantId: variant.id,
          platform,
          systemPrompt: promptText,
          promptVersionId,
          moduleType
        });
      }

      // 7. Queue Image Generation if the module type traditionally needs visuals
      if (moduleType === "PRODUCT" || moduleType === "FESTIVAL" || moduleType === "OFFER") {
        let template = "default";
        if (moduleType === "PRODUCT") template = "product";
        if (moduleType === "OFFER") template = "infographic";
        
        await imageGenerationQueue.add("generate-image-v2", {
          workspaceId,
          postId: post.id,
          platform: platforms[0], // General ratio based on first platform
          ratio: platforms[0] === "INSTAGRAM" ? "1:1" : "16:9",
          prompt: `Create a compelling visual for a ${moduleType} campaign. Context: ${JSON.stringify(inputs)}`,
          template
        });
      }
    }

    return campaign;
  }
}
