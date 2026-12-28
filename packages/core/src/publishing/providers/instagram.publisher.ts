import { SocialPublisher, PublishInput, PublishResult } from "../publisher.registry";

export class InstagramPublisher implements SocialPublisher {
  async connect(authCode: string): Promise<{ accessToken: string; refreshToken?: string }> {
    // Reuses the Meta credentials
    const clientId = process.env.META_CLIENT_ID;
    const clientSecret = process.env.META_CLIENT_SECRET;
    const redirectUri = process.env.META_REDIRECT_URI;

    if (!clientId || !clientSecret || !redirectUri) {
      throw new Error("Meta credentials are not configured on the server.");
    }

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      client_secret: clientSecret,
      code: authCode,
    });

    const res = await fetch(`https://graph.facebook.com/v19.0/oauth/access_token?${params.toString()}`);
    const data = await res.json();
    if (!res.ok) {
      throw new Error(`Meta OAuth failed: ${data.error?.message || "Unknown error"}`);
    }

    const shortLivedToken = data.access_token;
    
    // Exchange for long-lived
    const llParams = new URLSearchParams({
      grant_type: "fb_exchange_token",
      client_id: clientId,
      client_secret: clientSecret,
      fb_exchange_token: shortLivedToken,
    });

    const llRes = await fetch(`https://graph.facebook.com/v19.0/oauth/access_token?${llParams.toString()}`);
    const llData = await llRes.json();
    
    return {
      accessToken: llRes.ok ? llData.access_token : shortLivedToken,
    };
  }

  async disconnect(accountId: string): Promise<void> {}

  async publish(input: PublishInput): Promise<PublishResult> {
    if (!input.accessToken) {
      return { ok: false, error: "Missing access token" };
    }
    
    if (!input.mediaUrl) {
      return { ok: false, error: "Instagram requires an image or video." };
    }

    try {
      // 1. Get the Facebook Page ID to find the connected IG Business Account
      const pagesRes = await fetch(`https://graph.facebook.com/v19.0/me/accounts?fields=instagram_business_account&access_token=${input.accessToken}`);
      const pagesData = await pagesRes.json();
      
      if (!pagesRes.ok) throw new Error(pagesData.error?.message || "Failed to fetch Facebook pages");
      
      const pageWithIg = pagesData.data?.find((p: any) => p.instagram_business_account != null);
      if (!pageWithIg) {
        throw new Error("No connected Instagram Business account found on the user's Facebook pages.");
      }

      const igAccountId = pageWithIg.instagram_business_account.id;
      const caption = `${input.caption}\n\n${input.hashtags.join(" ")}`;

      // 2. Create IG media container
      const containerRes = await fetch(`https://graph.facebook.com/v19.0/${igAccountId}/media`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image_url: input.mediaUrl,
          caption: caption,
          access_token: input.accessToken // Using user token with pages_manage_posts and instagram_basic etc.
        }),
      });

      const containerData = await containerRes.json();
      if (!containerRes.ok) throw new Error(containerData.error?.message || "Failed to create Instagram media container");
      
      const creationId = containerData.id;

      // 3. Publish the container
      const publishRes = await fetch(`https://graph.facebook.com/v19.0/${igAccountId}/media_publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          creation_id: creationId,
          access_token: input.accessToken
        }),
      });

      const publishData = await publishRes.json();
      if (!publishRes.ok) throw new Error(publishData.error?.message || "Failed to publish Instagram media");

      return {
        ok: true,
        externalPostId: publishData.id,
      };
    } catch (e: any) {
      return { ok: false, error: e.message };
    }
  }

  async schedule(input: PublishInput, at: Date): Promise<PublishResult> {
    return { ok: false, error: "Native scheduling not supported here. Handled by core worker." };
  }

  async getStatus(externalPostId: string): Promise<{ status: string }> {
    return { status: "PUBLISHED" };
  }

  async getAnalytics(externalPostId: string): Promise<{ reach?: number; likes?: number; comments?: number; shares?: number }> {
    return {};
  }

  async refreshToken(refreshToken: string): Promise<{ accessToken: string; refreshToken?: string }> {
    throw new Error("Meta uses long-lived tokens, refresh not implemented.");
  }
}
