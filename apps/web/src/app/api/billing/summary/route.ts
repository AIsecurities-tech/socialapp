import { NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { getCreditBalance } from "@socialapp/core/src/credits/credit.service";
import { apiAccessErrorResponse, requireWorkspaceContext } from "@/lib/api-auth";

export async function GET() {
  try {
    const context = await requireWorkspaceContext();
    const workspace = await prisma.workspace.findUnique({
      where: { id: context.workspaceId },
      select: {
        _count: { select: { brands: true } },
        subscription: {
          select: {
            status: true,
            currentPeriodEnd: true,
            plan: {
              select: {
                name: true,
                credits: true,
                textGenLimit: true,
                imageGenLimit: true,
                maxBrands: true,
                maxPlatforms: true,
                priceMonthlyCents: true,
              },
            },
          },
        },
      },
    });
    if (!workspace?.subscription) {
      return NextResponse.json({ error: "Billing configuration was not found." }, { status: 404 });
    }

    const [creditBalance, connectedAccounts, publishedPosts, usage, plans, creditHistory] = await Promise.all([
      getCreditBalance(context.workspaceId),
      prisma.socialAccount.count({ where: { brand: { workspaceId: context.workspaceId }, status: "CONNECTED" } }),
      prisma.post.count({ where: { brand: { workspaceId: context.workspaceId }, status: "PUBLISHED" } }),
      prisma.usage.groupBy({
        by: ["operation"],
        where: { workspaceId: context.workspaceId },
        _count: { _all: true },
        _sum: { creditsSpent: true },
      }),
      prisma.plan.findMany({
        where: { isActive: true },
        orderBy: { priceMonthlyCents: "asc" },
        select: {
          id: true, name: true, priceMonthlyCents: true, credits: true,
          textGenLimit: true, imageGenLimit: true, videoGenLimit: true,
          maxPlatforms: true, maxBrands: true, maxUsers: true,
          automationEnabled: true, advancedAiEnabled: true,
        },
      }),
      prisma.creditTransaction.findMany({
        where: { workspaceId: context.workspaceId },
        orderBy: { createdAt: "desc" },
        take: 50,
        select: { id: true, amount: true, reason: true, balanceAfter: true, createdAt: true },
      }),
    ]);

    const usageByOperation = Object.fromEntries(
      usage.map((row) => [row.operation, { count: row._count._all, creditsSpent: row._sum.creditsSpent ?? 0 }])
    );

    return NextResponse.json({
      workspace: { id: context.workspaceId, name: context.workspaceName },
      subscription: {
        status: workspace.subscription.status,
        currentPeriodEnd: workspace.subscription.currentPeriodEnd,
        plan: workspace.subscription.plan,
      },
      usage: {
        creditBalance,
        brands: workspace._count.brands,
        connectedAccounts,
        publishedPosts,
        byOperation: usageByOperation,
      },
      plans,
      creditHistory,
      currentPlanName: workspace.subscription.plan.name,
      checkout: {
        available: false,
        reason: process.env.STRIPE_SECRET_KEY
          ? "Stripe keys are present, but hosted Checkout is not wired up in this deployment. Plan changes are applied by an administrator."
          : "No Stripe credentials are configured, so self-serve checkout is unavailable. Plan changes are applied by an administrator.",
      },
      invoices: [],
    });
  } catch (error) {
    const accessResponse = apiAccessErrorResponse(error);
    if (accessResponse) return accessResponse;
    return NextResponse.json({ error: "Billing data could not be loaded." }, { status: 500 });
  }
}
