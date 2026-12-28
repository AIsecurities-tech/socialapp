import { ContentType, SocialPlatform } from "@socialapp/db";

export interface GeneratePostJobPayload {
  workspaceId: string;
  brandId: string;
  planId: string;
  contentType: ContentType;
  platform: SocialPlatform;
  objective: string;
  tone?: string;
  language?: string;
  specialInstructions?: string;
  postId?: string;
}

export interface GenerateImageJobPayload {
  workspaceId: string;
  brandId: string;
  planId: string;
  postId?: string;
  contentType: ContentType;
  template: "product" | "lifestyle" | "abstract" | "infographic";
  ratio: "1:1" | "4:5" | "9:16" | "16:9";
  prompt: string;
}

export interface BulkGenerateJobPayload {
  workspaceId: string;
  brandId: string;
  planId: string;
  count: number;
  platforms: SocialPlatform[];
  contentMix: Partial<Record<ContentType, number>>;
  language?: string;
}
