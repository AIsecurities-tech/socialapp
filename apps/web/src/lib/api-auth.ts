import { NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { getClientSession } from "@/lib/session";

export class ApiAccessError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string
  ) {
    super(message);
    this.name = "ApiAccessError";
  }
}

export async function requireClientIdentity() {
  const session = await getClientSession();
  if (!session) {
    throw new ApiAccessError(401, "AUTH_REQUIRED", "Sign in to continue.");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.sub },
    select: { id: true, email: true, isDisabled: true },
  });

  if (!user) {
    throw new ApiAccessError(401, "SESSION_INVALID", "Your session is no longer valid.");
  }
  if (user.isDisabled) {
    throw new ApiAccessError(403, "ACCOUNT_DISABLED", "This account has been disabled.");
  }

  return user;
}

export async function requireWorkspaceContext(requestedBrandId?: string) {
  const user = await requireClientIdentity();
  const memberships = await prisma.membership.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
    select: {
      role: true,
      workspace: {
        select: {
          id: true,
          name: true,
          isSuspended: true,
          subscription: { select: { planId: true, status: true } },
          brands: {
            orderBy: { createdAt: "asc" },
            select: { id: true, name: true },
          },
        },
      },
    },
  });

  const membership = requestedBrandId
    ? memberships.find(({ workspace }) => workspace.brands.some(({ id }) => id === requestedBrandId))
    : memberships.find(({ workspace }) => !workspace.isSuspended && workspace.brands.length > 0) ?? memberships[0];

  if (!membership) {
    throw new ApiAccessError(
      requestedBrandId ? 403 : 409,
      requestedBrandId ? "BRAND_ACCESS_DENIED" : "ONBOARDING_REQUIRED",
      requestedBrandId ? "You do not have access to this brand." : "Complete workspace setup before continuing."
    );
  }

  if (membership.workspace.isSuspended) {
    throw new ApiAccessError(403, "WORKSPACE_SUSPENDED", "This workspace is suspended.");
  }

  const subscription = membership.workspace.subscription;
  if (!subscription) {
    throw new ApiAccessError(409, "SUBSCRIPTION_REQUIRED", "This workspace does not have an active plan.");
  }
  if (subscription.status === "PENDING_ACTIVATION") {
    throw new ApiAccessError(403, "SUBSCRIPTION_PENDING", "Your workspace is reserved and waiting for activation by our team.");
  }
  if (subscription.status !== "ACTIVE" && subscription.status !== "TRIALING") {
    throw new ApiAccessError(403, "SUBSCRIPTION_INACTIVE", "Reactivate your plan to continue.");
  }

  const brand = requestedBrandId
    ? membership.workspace.brands.find(({ id }) => id === requestedBrandId)
    : membership.workspace.brands[0];

  if (!brand) {
    throw new ApiAccessError(409, "BRAND_REQUIRED", "Create a brand before continuing.");
  }

  return {
    userId: user.id,
    role: membership.role,
    workspaceId: membership.workspace.id,
    workspaceName: membership.workspace.name,
    brandId: brand.id,
    brandName: brand.name,
    planId: subscription.planId,
  };
}

export async function requireOwnedPost(postId: string) {
  const user = await requireClientIdentity();
  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: {
      id: true,
      brandId: true,
      contentType: true,
      status: true,
      scheduledAt: true,
      brand: { select: { workspaceId: true, workspace: { select: { isSuspended: true } } } },
    },
  });
  if (!post) throw new ApiAccessError(404, "POST_NOT_FOUND", "Content not found.");

  const membership = await prisma.membership.findUnique({
    where: { userId_workspaceId: { userId: user.id, workspaceId: post.brand.workspaceId } },
    select: { role: true },
  });
  if (!membership) throw new ApiAccessError(404, "POST_NOT_FOUND", "Content not found.");
  if (post.brand.workspace.isSuspended) {
    throw new ApiAccessError(403, "WORKSPACE_SUSPENDED", "This workspace is suspended.");
  }

  return { userId: user.id, workspaceId: post.brand.workspaceId, role: membership.role, post };
}

export function apiAccessErrorResponse(error: unknown): NextResponse | null {
  if (!(error instanceof ApiAccessError)) return null;
  return NextResponse.json(
    { error: error.message, code: error.code },
    { status: error.status }
  );
}
