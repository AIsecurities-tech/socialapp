import { NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { isPublisherConfigured } from "@socialapp/core";
import { apiAccessErrorResponse, requireWorkspaceContext } from "@/lib/api-auth";

const ALL_PLATFORMS = ["INSTAGRAM", "FACEBOOK", "LINKEDIN", "X", "TIKTOK", "PINTEREST", "GOOGLE_BUSINESS"] as const;

/** Connected accounts plus the honest publishing availability per platform. */
export async function GET() {
  try {
    const context = await requireWorkspaceContext();
    const accounts = await prisma.socialAccount.findMany({
      where: { brandId: context.brandId },
      select: { id: true, platform: true, status: true, externalId: true, createdAt: true, updatedAt: true },
      orderBy: { platform: "asc" },
    });

    const platforms = ALL_PLATFORMS.map((platform) => {
      const account = accounts.find((candidate) => candidate.platform === platform);
      return {
        platform,
        status: account?.status ?? "DISCONNECTED",
        requested: Boolean(account),
        // Generation always works; direct publishing needs a real adapter.
        generationAvailable: true,
        publishingAvailable: isPublisherConfigured(platform),
      };
    });

    return NextResponse.json({
      brand: { id: context.brandId, name: context.brandName },
      accounts,
      platforms,
      connectedCount: accounts.filter((account) => account.status === "CONNECTED").length,
    });
  } catch (error) {
    return apiAccessErrorResponse(error) ?? NextResponse.json({ error: "Social accounts could not be loaded." }, { status: 500 });
  }
}
