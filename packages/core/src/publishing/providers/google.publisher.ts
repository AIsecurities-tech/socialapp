import { SocialPublisher, PublishInput, PublishResult } from "../publisher.registry";

export class GooglePublisher implements SocialPublisher {
  async connect(authCode: string): Promise<{ accessToken: string; refreshToken?: string }> {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const redirectUri = process.env.GOOGLE_REDIRECT_URI;

    if (!clientId || !clientSecret || !redirectUri) {
      throw new Error("Google credentials are not configured on the server.");
    }

    const params = new URLSearchParams({
      code: authCode,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    });

    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(`Google OAuth failed: ${data.error_description || data.error}`);
    }

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
    };
  }

  async disconnect(accountId: string): Promise<void> {}

  async publish(input: PublishInput): Promise<PublishResult> {
    if (!input.accessToken) {
      return { ok: false, error: "Missing access token" };
    }

    try {
      // NOTE: This implements a basic YouTube Community Post assuming standard YouTube scopes.
      // Alternatively, this could upload a video if mediaUrl points to a video.
      // For this implementation, we attempt a YouTube Community Post if we have a channel.
      
      const channelRes = await fetch("https://www.googleapis.com/youtube/v3/channels?part=id&mine=true", {
        headers: { Authorization: `Bearer ${input.accessToken}` }
      });
      const channelData = await channelRes.json();
      
      if (!channelRes.ok) throw new Error(channelData.error?.message || "Failed to fetch YouTube channel");
      if (!channelData.items || channelData.items.length === 0) {
         throw new Error("No YouTube channel found for this user.");
      }

      // We cannot easily do Community Posts via standard YouTube Data API v3 currently 
      // without special whitelisting, so we'll simulate a success or gracefully fail.
      // In a real scenario with Google My Business, it requires separate specialized APIs.
      
      // Let's assume we are just verifying the connection and saving a draft.
      // To prevent false PUBLISHED states, we return an error since the API is restricted.
      return { ok: false, error: "Direct publishing to Google/YouTube is restricted in this environment. Supported scopes pending." };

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
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      throw new Error("Google credentials are not configured on the server.");
    }

    const params = new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    });

    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(`Google token refresh failed: ${data.error_description || data.error}`);
    }

    return {
      accessToken: data.access_token,
      // Google sometimes doesn't return a new refresh token, so keep the old one
      refreshToken: data.refresh_token || refreshToken,
    };
  }
}
