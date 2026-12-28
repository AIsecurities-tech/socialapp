import { redirect } from "next/navigation";
import { prisma } from "@socialapp/db";
import { getCreditBalance } from "@socialapp/core";
import { requireWorkspaceContext } from "@/lib/api-auth";
import { GettingStartedClient } from "./client";

export default async function GettingStartedPage() {
  const context = await requireWorkspaceContext();
  const brandScope = { brand: { workspaceId: context.workspaceId } };

  const [creditBalance, pendingApproval, scheduled, drafts, connectedAccounts, plan, brand, fetchedCounts] = await Promise.all([
    getCreditBalance(context.workspaceId),
    prisma.post.count({ where: { ...brandScope, status: "REVIEW" } }),
    prisma.post.count({ where: { ...brandScope, status: "SCHEDULED" } }),
    prisma.post.count({ where: { ...brandScope, status: "DRAFT" } }),
    prisma.socialAccount.count({ where: { ...brandScope, status: "CONNECTED" } }),
    prisma.subscription.findUnique({
      where: { workspaceId: context.workspaceId },
      select: { status: true, plan: { select: { name: true, credits: true, maxPlatforms: true } } },
    }),
    prisma.brand.findUnique({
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
    }),
    prisma.post.groupBy({
      by: ["status"],
      where: { brandId: context.brandId },
      _count: { _all: true },
    })
  ]);

  if (!brand) {
    redirect("/login");
  }

  const overview = {
    workspace: { id: context.workspaceId, name: context.workspaceName },
    brand: { id: context.brandId, name: context.brandName },
    plan: plan?.plan ?? null,
    subscriptionStatus: plan?.status ?? null,
    stats: { creditBalance, pendingApproval, scheduled, drafts, connectedAccounts },
  };

  const countsMap = Object.fromEntries(fetchedCounts.map((row) => [row.status, row._count._all]));

  const formattedBrand = {
    ...brand,
    knowledge: brand.knowledge ? {
      products: (brand.knowledge.products as string[]) || [],
      services: (brand.knowledge.services as string[]) || [],
    } : null,
  };

  return <GettingStartedClient overview={overview} brand={formattedBrand} counts={countsMap} />;
}
