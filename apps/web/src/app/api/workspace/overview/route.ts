import { NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { getCreditBalance } from "@socialapp/core";
import { apiAccessErrorResponse, requireWorkspaceContext } from "@/lib/api-auth";

/** Backs the dense client stat dashboard. Every value is a live database
 * aggregate for the current workspace. */
export async function GET() {
  try {
    const context = await requireWorkspaceContext();
    const brandScope = { brand: { workspaceId: context.workspaceId } };

    const [creditBalance, pendingApproval, scheduled, drafts, connectedAccounts, plan] = await Promise.all([
      getCreditBalance(context.workspaceId),
      prisma.post.count({ where: { ...brandScope, status: "REVIEW" } }),
      prisma.post.count({ where: { ...brandScope, status: "SCHEDULED" } }),
      prisma.post.count({ where: { ...brandScope, status: "DRAFT" } }),
      prisma.socialAccount.count({ where: { ...brandScope, status: "CONNECTED" } }),
      prisma.subscription.findUnique({
        where: { workspaceId: context.workspaceId },
        select: { status: true, plan: { select: { name: true, credits: true, maxPlatforms: true } } },
      }),
    ]);

    return NextResponse.json({
      workspace: { id: context.workspaceId, name: context.workspaceName },
      brand: { id: context.brandId, name: context.brandName },
      plan: plan?.plan ?? null,
      subscriptionStatus: plan?.status ?? null,
      stats: { creditBalance, pendingApproval, scheduled, drafts, connectedAccounts },
    });
  } catch (error) {
    const accessResponse = apiAccessErrorResponse(error);
    if (accessResponse) return accessResponse;
    return NextResponse.json({ error: "Workspace overview could not be loaded." }, { status: 500 });
  }
}
