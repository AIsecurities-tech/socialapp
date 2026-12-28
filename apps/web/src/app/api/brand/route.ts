import { NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { apiAccessErrorResponse, requireWorkspaceContext } from "@/lib/api-auth";

/** Brand Brain: the saved context every generation reuses. */
export async function GET() {
  try {
    const context = await requireWorkspaceContext();
    const brand = await prisma.brand.findUnique({
      where: { id: context.brandId },
      select: {
        id: true, name: true, website: true, instagramUrl: true, industry: true, location: true,
        description: true, logoUrl: true, colors: true, tone: true, targetAudience: true,
        language: true, ctaStyle: true, updatedAt: true,
        knowledge: {
          select: {
            products: true, services: true, brandRules: true, wordsToUse: true,
            wordsToAvoid: true, competitors: true, offers: true, faqs: true, updatedAt: true,
          },
        },
        assets: { select: { id: true, type: true, url: true, createdAt: true }, orderBy: { createdAt: "desc" } },
        socialAccounts: { select: { platform: true, status: true } },
      },
    });
    if (!brand) return NextResponse.json({ error: "Brand not found." }, { status: 404 });
    return NextResponse.json({ brand });
  } catch (error) {
    return apiAccessErrorResponse(error) ?? NextResponse.json({ error: "Brand could not be loaded." }, { status: 500 });
  }
}
