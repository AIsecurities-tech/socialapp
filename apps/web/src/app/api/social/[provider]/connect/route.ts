import { NextResponse } from "next/server";
import { requireWorkspaceContext, apiAccessErrorResponse } from "@/lib/api-auth";

export async function GET(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  try {
    const context = await requireWorkspaceContext();
    const { provider: paramProvider } = await params;
    const provider = paramProvider.toUpperCase();

    // State encodes the workspaceId to correctly associate the account on callback
    const state = Buffer.from(JSON.stringify({ workspaceId: context.workspaceId, brandId: context.brandId })).toString("base64");

    let authUrl = "";

    switch (provider) {
      case "LINKEDIN":
        authUrl = `https://www.linkedin.com/oauth/v2/authorization?response_type=code&client_id=${process.env.LINKEDIN_CLIENT_ID}&redirect_uri=${process.env.LINKEDIN_REDIRECT_URI}&state=${state}&scope=w_member_social%20r_liteprofile`;
        break;
      case "FACEBOOK":
      case "META":
      case "INSTAGRAM":
        // Meta handles FB and IG together in our implementation
        authUrl = `https://www.facebook.com/v19.0/dialog/oauth?client_id=${process.env.META_CLIENT_ID}&redirect_uri=${process.env.META_REDIRECT_URI}&state=${state}&scope=pages_manage_posts,pages_read_engagement,instagram_basic,instagram_content_publish`;
        break;
      case "GOOGLE_BUSINESS":
        authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${process.env.GOOGLE_CLIENT_ID}&redirect_uri=${process.env.GOOGLE_REDIRECT_URI}&response_type=code&scope=https://www.googleapis.com/auth/youtube.readonly&access_type=offline&state=${state}&prompt=consent`;
        break;
      default:
        return NextResponse.json({ error: "Unsupported provider" }, { status: 400 });
    }

    return NextResponse.redirect(authUrl);
  } catch (error) {
    const accessResponse = apiAccessErrorResponse(error);
    if (accessResponse) return accessResponse;
    return NextResponse.json({ error: "Failed to initialize OAuth" }, { status: 500 });
  }
}
