import { SocialPublisher, PublishInput, PublishResult } from "../publisher.registry";

export class FacebookPublisher implements SocialPublisher {
  async connect(authCode: string): Promise<{ accessToken: string; refreshToken?: string }> {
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

    // Exchange code for short-lived token
    const res = await fetch(`https://graph.facebook.com/v19.0/oauth/access_token?${params.toString()}`);
    const data = await res.json();
    if (!res.ok) {
      throw new Error(`Meta OAuth failed: ${data.error?.message || "Unknown error"}`);
    }

    const shortLivedToken = data.access_token;

    // Exchange short-lived token for long-lived token
    const llParams = new URLSearchParams({
      grant_type: "fb_exchange_token",
      client_id: clientId,
      client_secret: clientSecret,
      fb_exchange_token: shortLivedToken,
    });

    const llRes = await fetch(`https://graph.facebook.com/v19.0/oauth/access_token?${llParams.toString()}`);
    const llData = await llRes.json();
    
    // Meta uses long-lived tokens instead of refresh tokens typically for this flow
    return {
      accessToken: llRes.ok ? llData.access_token : shortLivedToken,
    };
  }

  async disconnect(accountId: string): Promise<void> {}

  async publish(input: PublishInput): Promise<PublishResult> {
    if (!input.accessToken) {
      return { ok: false, error: "Missing access token" };
    }

    try {
      // 1. Get the Facebook Page ID and Page Access Token
      // The user connected their user account, but we need to publish to a page.
      // For this simplified implementation, we grab the first page the user manages.
      // In a production UX, the user selects the page during connection.
      
      const pagesRes = await fetch(`https://graph.facebook.com/v19.0/me/accounts?access_token=${input.accessToken}`);
      const pagesData = await pagesRes.json();
      
      if (!pagesRes.ok) throw new Error(pagesData.error?.message || "Failed to fetch Facebook pages");
      if (!pagesData.data || pagesData.data.length === 0) {
        throw new Error("No Facebook pages found for this user.");
      }

      const page = pagesData.data[0];
      const pageId = page.id;
      const pageAccessToken = page.access_token;

      // 2. Publish
      const message = `${input.caption}\n\n${input.hashtags.join(" ")}`;
      let publishUrl = `https://graph.facebook.com/v19.0/${pageId}/feed`;
      const body: any = {
        message,
        access_token: pageAccessToken
      };

      if (input.mediaUrl) {
        publishUrl = `https://graph.facebook.com/v19.0/${pageId}/photos`;
        body.url = input.mediaUrl;
      }

      const postRes = await fetch(publishUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const postData = await postRes.json();
      if (!postRes.ok) throw new Error(postData.error?.message || "Failed to publish to Facebook Page");

      return {
        ok: true,
        externalPostId: postData.id,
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
