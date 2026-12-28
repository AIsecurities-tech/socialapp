import { NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { getPublisher } from "@socialapp/core/src/publishing/publisher.registry";
import { encryptToken } from "@socialapp/core/src/publishing/oauth-crypto";
import { SocialPlatform } from "@socialapp/db";

import { requireWorkspaceContext } from "@/lib/api-auth";

export async function GET(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  try {
    const { provider } = await params;
    const url = new URL(req.url);
    const code = url.searchParams.get("code");
    const errorStr = url.searchParams.get("error");

    if (errorStr) {
      return NextResponse.redirect(new URL(`/dashboard/ai-marketing/business-profile?error=${errorStr}`, req.url));
    }

    if (!code) {
      return NextResponse.redirect(new URL(`/dashboard/ai-marketing/business-profile?error=MissingAuthCode`, req.url));
    }

    // SECURITY: Authenticate the user session returning from OAuth.
    // Do NOT rely on the 'state' parameter to determine the target workspace,
    // as it can be forged in a CSRF attack (Login CSRF).
    const context = await requireWorkspaceContext();
    const brandId = context.brandId;
    
    let platform = provider.toUpperCase() as SocialPlatform;
    
    // Normalize provider parameter to match SocialPlatform enum
    if (platform === "META" as any) platform = "FACEBOOK";

    const publisher = getPublisher(platform);
    
    // Connect and get tokens
    const { accessToken, refreshToken } = await publisher.connect(code);

    // Encrypt at rest
    const encryptedAccess = encryptToken(accessToken);
    const encryptedRefresh = refreshToken ? encryptToken(refreshToken) : null;

    // Upsert social account in DB
    const existing = await prisma.socialAccount.findFirst({
      where: { brandId, platform }
    });

    if (existing) {
      await prisma.socialAccount.update({
        where: { id: existing.id },
        data: {
          accessToken: encryptedAccess,
          refreshToken: encryptedRefresh,
          status: "CONNECTED",
        }
      });
    } else {
      await prisma.socialAccount.create({
        data: {
          brandId,
          platform,
          externalId: `ext_${Date.now()}`, // Would typically come from a me() endpoint
          accessToken: encryptedAccess,
          refreshToken: encryptedRefresh,
          status: "CONNECTED",
        }
      });
    }

    return NextResponse.redirect(new URL("/dashboard/ai-marketing/business-profile?success=AccountConnected", req.url));
  } catch (error: any) {
    console.error("Social callback error", error);
    return NextResponse.redirect(new URL(`/dashboard/ai-marketing/business-profile?error=${encodeURIComponent(error.message || "Failed to connect")}`, req.url));
  }
}
