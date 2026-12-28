import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@socialapp/db";
import { apiAccessErrorResponse, requireWorkspaceContext } from "@/lib/api-auth";

/**
 * Account and workspace settings for the signed-in user.
 *
 * Every field returned here is persisted. Capabilities that are not wired to
 * storage (for example outbound email delivery) are reported as unavailable
 * instead of being presented as a saved preference.
 */
export async function GET() {
  try {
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
      return NextResponse.json({ error: "Account could not be loaded." }, { status: 404 });
    }

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        createdAt: user.createdAt,
        mustResetPassword: user.mustResetPassword,
        hasPassword: Boolean(user.passwordHash),
      },
      workspace: {
        id: workspace.id,
        name: workspace.name,
        createdAt: workspace.createdAt,
        role: context.role,
        canManage: context.role === "OWNER" || context.role === "ADMIN",
        members: workspace.memberships.map((membership) => ({
          id: membership.id,
          role: membership.role,
          joinedAt: membership.createdAt,
          name: membership.user.name,
          email: membership.user.email,
        })),
      },
      brand,
      notifications,
      identities,
      /** A password plus each link is a way in; the last one cannot be removed. */
      signInMethodCount: (user.passwordHash ? 1 : 0) + identities.length,
      emailDelivery: {
        available: false,
        reason:
          "No transactional email provider is configured for this deployment, so notifications are delivered in-app only.",
      },
    });
  } catch (error) {
    return apiAccessErrorResponse(error) ?? NextResponse.json({ error: "Account could not be loaded." }, { status: 500 });
  }
}

const PatchSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    workspaceName: z.string().trim().min(1).max(120).optional(),
    brand: z
      .object({
        language: z.string().trim().min(2).max(16).optional(),
        tone: z.string().trim().max(120).optional(),
        ctaStyle: z.string().trim().max(120).optional(),
      })
      .strict()
      .optional(),
  })
  .strict()
  .refine(
    (value) => value.name !== undefined || value.workspaceName !== undefined || value.brand !== undefined,
    "Nothing to update."
  );

/** Persists profile, workspace, and brand-default changes the user is allowed to make. */
export async function PATCH(req: NextRequest) {
  const parsed = PatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Check the values and try again.", fields: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  try {
    const context = await requireWorkspaceContext();
    const { name, workspaceName, brand } = parsed.data;

    if (workspaceName !== undefined && context.role !== "OWNER" && context.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Only an owner or admin can rename the workspace.", code: "FORBIDDEN" },
        { status: 403 }
      );
    }

    await prisma.$transaction(async (tx) => {
      if (name !== undefined) {
        await tx.user.update({ where: { id: context.userId }, data: { name } });
      }
      if (workspaceName !== undefined) {
        await tx.workspace.update({ where: { id: context.workspaceId }, data: { name: workspaceName } });
      }
      if (brand !== undefined) {
        await tx.brand.update({ where: { id: context.brandId }, data: brand });
      }
      await tx.auditLog.create({
        data: {
          workspaceId: context.workspaceId,
          userId: context.userId,
          action: "settings.updated",
          metadata: {
            changed: [
              name !== undefined ? "profile" : null,
              workspaceName !== undefined ? "workspace" : null,
              brand !== undefined ? "brandDefaults" : null,
            ].filter(Boolean),
          },
        },
      });
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiAccessErrorResponse(error) ?? NextResponse.json({ error: "Settings could not be saved." }, { status: 500 });
  }
}
