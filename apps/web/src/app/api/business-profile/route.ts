import { NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { requireWorkspaceContext, apiAccessErrorResponse } from "@/lib/api-auth";
import { BusinessContextService, BusinessContextPayload } from "@socialapp/core/src/business/business-context.service";

export async function GET() {
  try {
    const context = await requireWorkspaceContext();
    const payload = await BusinessContextService.getContext(context.workspaceId);
    return NextResponse.json({ profile: payload });
  } catch (error) {
    const accessResponse = apiAccessErrorResponse(error);
    if (accessResponse) return accessResponse;
    return NextResponse.json({ error: "Failed to load business profile" }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const context = await requireWorkspaceContext();
    const body: BusinessContextPayload = await req.json();

    // The workspace must have a brand. Let's find it.
    const brand = await prisma.brand.findFirst({
      where: { workspaceId: context.workspaceId },
      include: { knowledge: true }
    });

    if (!brand) {
      return NextResponse.json({ error: "Brand not found for workspace" }, { status: 404 });
    }

    if (!body.businessProfile || !body.brandIdentity || !body.audience) {
      return NextResponse.json({ error: "Malformed payload. Missing required sections." }, { status: 400 });
    }

    // Merge the new rules into existing rules, or create a new rules object
    const currentRules = (brand.knowledge?.brandRules as Record<string, any>) || {};
    const updatedRules = {
      ...currentRules,
      ...(body.brandIdentity.rules || {}),
      exampleCopy: body.brandIdentity.exampleCopy || currentRules.exampleCopy,
      targetLocations: body.audience.targetLocations || currentRules.targetLocations,
      customerSegments: body.audience.customerSegments || currentRules.customerSegments,
      customerProblems: body.audience.customerProblems || currentRules.customerProblems,
      postStyle: body.marketingPreferences?.postStyle || currentRules.postStyle,
      hashtagPreferences: body.marketingPreferences?.hashtagPreferences || currentRules.hashtagPreferences,
    };

    // Update Brand
    await prisma.brand.update({
      where: { id: brand.id },
      data: {
        name: body.businessProfile.name,
        industry: body.businessProfile.industry || null,
        location: body.businessProfile.location || null,
        description: body.businessProfile.description || null,
        website: body.businessProfile.website || null,
        tone: body.brandIdentity.tone || null,
        ctaStyle: body.brandIdentity.ctaStyle || null,
        targetAudience: body.audience.targetAudience || null,
        language: body.brandIdentity.language || "en",
        // Optional colors update if provided
        ...(body.brandIdentity.colors ? { colors: body.brandIdentity.colors } : {}),
      }
    });

    // Update BrandKnowledge
    if (brand.knowledge) {
      await prisma.brandKnowledge.update({
        where: { id: brand.knowledge.id },
        data: {
          wordsToUse: body.brandIdentity.wordsToUse || [],
          wordsToAvoid: body.brandIdentity.wordsToAvoid || [],
          brandRules: updatedRules,
          services: body.services || [],
          offers: body.offers || [],
        }
      });
    } else {
      await prisma.brandKnowledge.create({
        data: {
          brandId: brand.id,
          wordsToUse: body.brandIdentity.wordsToUse || [],
          wordsToAvoid: body.brandIdentity.wordsToAvoid || [],
          brandRules: updatedRules,
          services: body.services || [],
          offers: body.offers || [],
        }
      });
    }

    // Products: We fully replace the products list for simplicity, or upsert.
    // Given the BusinessContextPayload just has an array of objects, we can delete all and recreate,
    // or upsert based on name. Since IDs aren't in the payload, delete and recreate is safest for a "sync" operation.
    if (Array.isArray(body.products)) {
      await prisma.product.deleteMany({ where: { brandId: brand.id } });
      if (body.products.length > 0) {
        await prisma.product.createMany({
          data: body.products.map((p: any) => ({
            brandId: brand.id,
            name: p.name,
            description: p.description || null,
            price: p.price || null,
            currency: p.currency || null,
            url: p.url || null,
            imageUrl: p.imageUrl || null,
          }))
        });
      }
    }
    
    await BusinessContextService.invalidateCache(context.workspaceId);

    return NextResponse.json({ success: true });
  } catch (error) {
    const accessResponse = apiAccessErrorResponse(error);
    if (accessResponse) return accessResponse;
    console.error("PUT /api/business-profile error", error);
    return NextResponse.json({ error: "Failed to update business profile" }, { status: 500 });
  }
}
