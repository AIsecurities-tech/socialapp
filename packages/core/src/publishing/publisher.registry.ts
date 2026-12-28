import { SocialPlatform } from "@socialapp/db";

export interface PublishInput {
  caption: string;
  hashtags: string[];
  mediaUrl?: string;
  accessToken?: string;
}

export interface PublishResult {
  ok: boolean;
  externalPostId?: string;
  error?: string;
}

export interface SocialPublisher {
  connect(authCode: string): Promise<{ accessToken: string; refreshToken?: string }>;
  disconnect(accountId: string): Promise<void>;
  publish(input: PublishInput): Promise<PublishResult>;
  schedule(input: PublishInput, at: Date): Promise<PublishResult>;
  getStatus(externalPostId: string): Promise<{ status: string }>;
  getAnalytics(externalPostId: string): Promise<{ reach?: number; likes?: number; comments?: number; shares?: number }>;
  refreshToken(refreshToken: string): Promise<{ accessToken: string; refreshToken?: string }>;
}

export class SocialIntegrationNotConfiguredError extends Error {
  readonly code = "INTEGRATION_NOT_CONFIGURED";

  constructor(platform: SocialPlatform) {
    super(`INTEGRATION_NOT_CONFIGURED: ${platform} publishing is not configured.`);
    this.name = "SocialIntegrationNotConfiguredError";
  }
}

import { LinkedInPublisher } from "./providers/linkedin.publisher";
import { FacebookPublisher } from "./providers/facebook.publisher";
import { InstagramPublisher } from "./providers/instagram.publisher";
import { GooglePublisher } from "./providers/google.publisher";

const _publishers: Partial<Record<SocialPlatform, SocialPublisher>> = {
  LINKEDIN: new LinkedInPublisher(),
  FACEBOOK: new FacebookPublisher(),
  INSTAGRAM: new InstagramPublisher(),
  GOOGLE_BUSINESS: new GooglePublisher(),
};

export function isPublisherConfigured(platform: SocialPlatform): boolean {
  return _publishers[platform] !== undefined;
}

export function getPublisher(platform: SocialPlatform): SocialPublisher {
  const pub = _publishers[platform];
  if (!pub) throw new SocialIntegrationNotConfiguredError(platform);
  return pub;
}
