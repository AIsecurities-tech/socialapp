import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@socialapp/db";
import { apiAccessErrorResponse, requireClientIdentity } from "@/lib/api-auth";

const PLATFORMS = ["INSTAGRAM", "FACEBOOK", "TIKTOK", "LINKEDIN", "X", "PINTEREST", "GOOGLE_BUSINESS"] as const;

const OnboardingSchema = z
  .object({
    userEmail: z.string().email().optional().or(z.literal("")),
    business: z.object({
      name: z.string().trim().min(1).max(120),
      website: z.string().trim().url().optional().or(z.literal("")),
      instagramUrl: z.string().trim().url().optional().or(z.literal("")),
      industry: z.string().trim().max(120).optional(),
      location: z.string().trim().max(160).optional(),
      description: z.string().trim().max(1000).optional(),
    }),
    brand: z.object({
      logoUrl: z.string().trim().url().optional().or(z.literal("")),
      colors: z
        .object({
          primary: z.string().regex(/^#[0-9a-fA-F]{6}$/),
          secondary: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
        })
        .optional(),
      tone: z.string().trim().max(80).optional(),
      targetAudience: z.string().trim().max(400).optional(),
      language: z.string().trim().min(2).max(16).default("en"),
      ctaStyle: z.string().trim().max(160).optional(),
    }),
    platforms: z.array(z.enum(PLATFORMS)),
  })
  .strict();

/** Completes Brand Brain setup for the workspace created at signup. This
 * refines the existing tenant rather than creating a second one. */
export async function POST(req: NextRequest) {
  const parsed = OnboardingSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Check your workspace details and try again.", fields: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  try {
    const user = await requireClientIdentity();
    const membership = await prisma.membership.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
      select: {
        workspace: {
          select: {
            id: true,
            isSuspended: true,
            brands: { orderBy: { createdAt: "asc" }, take: 1, select: { id: true } },
          },
        },
      },
    });
    if (!membership) {
      return NextResponse.json(
        { error: "No workspace is associated with this account.", code: "WORKSPACE_MISSING" },
        { status: 409 }
      );
    }
    if (membership.workspace.isSuspended) {
      return NextResponse.json({ error: "This workspace is suspended.", code: "WORKSPACE_SUSPENDED" }, { status: 403 });
    }

    const { business, brand, platforms } = parsed.data;
    const workspaceId = membership.workspace.id;
    const existingBrandId = membership.workspace.brands[0]?.id;

    const brandData = {
      name: business.name,
      website: business.website || null,
      instagramUrl: business.instagramUrl || null,
      industry: business.industry || null,
      location: business.location || null,
      description: business.description || null,
      logoUrl: brand.logoUrl || null,
      colors: brand.colors,
      tone: brand.tone || null,
      targetAudience: brand.targetAudience || null,
      language: brand.language,
      ctaStyle: brand.ctaStyle || null,
    };

    const result = await prisma.$transaction(async (tx) => {
      await tx.workspace.update({ where: { id: workspaceId }, data: { name: business.name } });

      const savedBrand = existingBrandId
        ? await tx.brand.update({ where: { id: existingBrandId }, data: brandData })
        : await tx.brand.create({ data: { workspaceId, ...brandData, knowledge: { create: {} } } });

      await tx.brandKnowledge.upsert({
        where: { brandId: savedBrand.id },
        create: { brandId: savedBrand.id },
        update: {},
      });

      // Requested platforms are recorded as intent only. They stay
      // DISCONNECTED until a real OAuth connection is completed.
      for (const platform of platforms) {
        await tx.socialAccount.upsert({
          where: { brandId_platform: { brandId: savedBrand.id, platform } },
          create: { brandId: savedBrand.id, platform, status: "DISCONNECTED" },
          update: {},
        });
      }

      await tx.auditLog.create({
        data: {
          workspaceId,
          userId: user.id,
          action: "BRAND_BRAIN_UPDATED",
          metadata: { brandId: savedBrand.id, platforms: platforms.join(",") },
        },
      });

      return { workspaceId, brandId: savedBrand.id };
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    const accessResponse = apiAccessErrorResponse(error);
    if (accessResponse) return accessResponse;
    return NextResponse.json(
      { error: "Workspace setup could not be completed.", code: "ONBOARDING_FAILED" },
      { status: 500 }
    );
  }
}
