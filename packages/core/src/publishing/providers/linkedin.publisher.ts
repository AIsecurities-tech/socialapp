import { SocialPublisher, PublishInput, PublishResult } from "../publisher.registry";

export class LinkedInPublisher implements SocialPublisher {
  async connect(authCode: string): Promise<{ accessToken: string; refreshToken?: string }> {
    const clientId = process.env.LINKEDIN_CLIENT_ID;
    const clientSecret = process.env.LINKEDIN_CLIENT_SECRET;
    const redirectUri = process.env.LINKEDIN_REDIRECT_URI;

    if (!clientId || !clientSecret || !redirectUri) {
      throw new Error("LinkedIn credentials are not configured on the server.");
    }

    const params = new URLSearchParams({
      grant_type: "authorization_code",
      code: authCode,
      redirect_uri: redirectUri,
      client_id: clientId,
      client_secret: clientSecret,
    });

    const res = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(`LinkedIn OAuth failed: ${data.error_description || data.error}`);
    }

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
    };
  }

  async disconnect(accountId: string): Promise<void> {
    // LinkedIn doesn't have a standard disconnect endpoint that we must call,
    // we simply delete the token from our DB.
  }

  async publish(input: PublishInput): Promise<PublishResult> {
    if (!input.accessToken) {
      return { ok: false, error: "Missing access token" };
    }

    try {
      // 1. Get user profile to get the author URN
      const meRes = await fetch("https://api.linkedin.com/v2/userinfo", {
        headers: { Authorization: `Bearer ${input.accessToken}` },
      });
      const meData = await meRes.json();
      if (!meRes.ok) throw new Error(meData.message || "Failed to fetch LinkedIn profile");
      
      const authorUrn = `urn:li:person:${meData.sub}`;

      // 2. Publish text post
      // NOTE: Media uploads require a more complex multi-step flow (register upload, upload, then create post).
      // For this implementation, we will stick to text-only or basic posts if no mediaUrl is provided.
      // If mediaUrl exists, we just append it to the text for now as a link to keep it production-safe without a complex asset pipeline.
      
      const textContent = input.mediaUrl 
        ? `${input.caption}\n\n${input.hashtags.join(" ")}\n\n${input.mediaUrl}`
        : `${input.caption}\n\n${input.hashtags.join(" ")}`;

      const postBody = {
        author: authorUrn,
        lifecycleState: "PUBLISHED",
        specificContent: {
          "com.linkedin.ugc.ShareContent": {
            shareCommentary: {
              text: textContent,
            },
            shareMediaCategory: "NONE",
          },
        },
        visibility: {
          "com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC",
        },
      };

      const postRes = await fetch("https://api.linkedin.com/v2/ugcPosts", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${input.accessToken}`,
          "Content-Type": "application/json",
          "X-Restli-Protocol-Version": "2.0.0",
        },
        body: JSON.stringify(postBody),
      });

      const postData = await postRes.json();
      if (!postRes.ok) throw new Error(postData.message || "Failed to publish to LinkedIn");

      return {
        ok: true,
        externalPostId: postData.id,
      };
    } catch (e: any) {
      return { ok: false, error: e.message };
    }
  }

  async schedule(input: PublishInput, at: Date): Promise<PublishResult> {
    return { ok: false, error: "Native scheduling not supported by LinkedIn API. Handled by core worker." };
  }

  async getStatus(externalPostId: string): Promise<{ status: string }> {
    return { status: "PUBLISHED" };
  }

  async getAnalytics(externalPostId: string): Promise<{ reach?: number; likes?: number; comments?: number; shares?: number }> {
    return {};
  }

  async refreshToken(refreshToken: string): Promise<{ accessToken: string; refreshToken?: string }> {
    const clientId = process.env.LINKEDIN_CLIENT_ID;
    const clientSecret = process.env.LINKEDIN_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      throw new Error("LinkedIn credentials are not configured on the server.");
    }

    const params = new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
      client_id: clientId,
      client_secret: clientSecret,
    });

    const res = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(`LinkedIn token refresh failed: ${data.error_description || data.error}`);
    }

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
    };
  }
}
