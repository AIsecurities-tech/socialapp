import { redirect } from "next/navigation";
import { prisma } from "@socialapp/db";
import { requireWorkspaceContext } from "@/lib/api-auth";
import { SettingsClient } from "./client";

export default async function SettingsPage() {
  const context = await requireWorkspaceContext();

  const [user, workspace, brand, notifications, identities] = await Promise.all([
    prisma.user.findUnique({
      where: { id: context.userId },
      select: { id: true, email: true, name: true, createdAt: true, mustResetPassword: true, passwordHash: true },
    }),
    prisma.workspace.findUnique({
      where: { id: context.workspaceId },
      select: {
        id: true,
        name: true,
        createdAt: true,
        memberships: {
          orderBy: { createdAt: "asc" },
          select: { id: true, role: true, createdAt: true, user: { select: { email: true, name: true } } },
        },
      },
    }),
    prisma.brand.findUnique({
      where: { id: context.brandId },
      select: { id: true, name: true, language: true, tone: true, ctaStyle: true, industry: true, location: true },
    }),
    prisma.notification.findMany({
      where: { userId: context.userId },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: { id: true, type: true, message: true, readAt: true, createdAt: true },
    }),
    prisma.userIdentity.findMany({
      where: { userId: context.userId },
      orderBy: { createdAt: "asc" },
      select: { id: true, provider: true, email: true, createdAt: true, lastLoginAt: true },
    }),
  ]);

  if (!user || !workspace || !brand) {
    redirect("/login");
  }

  const account = {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      createdAt: user.createdAt.toISOString(),
      mustResetPassword: user.mustResetPassword,
      hasPassword: Boolean(user.passwordHash),
    },
    workspace: {
      id: workspace.id,
      name: workspace.name,
      createdAt: workspace.createdAt.toISOString(),
      role: context.role,
      canManage: context.role === "OWNER" || context.role === "ADMIN",
      members: workspace.memberships.map((membership) => ({
        id: membership.id,
        role: membership.role,
        joinedAt: membership.createdAt.toISOString(),
        name: membership.user.name,
        email: membership.user.email,
      })),
    },
    brand,
    notifications: notifications.map((n) => ({
      ...n,
      readAt: n.readAt?.toISOString() ?? null,
      createdAt: n.createdAt.toISOString(),
    })),
    identities: identities.map((i) => ({
      ...i,
      createdAt: i.createdAt.toISOString(),
      lastLoginAt: i.lastLoginAt?.toISOString() ?? null,
    })),
    signInMethodCount: (user.passwordHash ? 1 : 0) + identities.length,
    emailDelivery: {
      available: false,
      reason: "No transactional email provider is configured for this deployment, so notifications are delivered in-app only.",
    },
  };

  return <SettingsClient account={account} />;
}
