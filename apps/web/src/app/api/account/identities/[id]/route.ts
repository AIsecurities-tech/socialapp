import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { apiAccessErrorResponse, requireClientIdentity } from "@/lib/api-auth";

/**
 * Unlinks a social sign-in from the current account.
 *
 * Refuses to remove the last remaining way in. Without this guard, a user whose
 * account was created through Google — and therefore has no password — could
 * unlink Google and permanently lock themselves out, with no email delivery
 * configured to recover through.
 */
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const identity = await requireClientIdentity();
    const { id } = await params;

    const [link, user, linkCount] = await Promise.all([
      prisma.userIdentity.findUnique({ where: { id }, select: { id: true, userId: true, provider: true } }),
      prisma.user.findUnique({ where: { id: identity.id }, select: { passwordHash: true } }),
      prisma.userIdentity.count({ where: { userId: identity.id } }),
    ]);

    // Scoped to the caller, so one user cannot unlink another's account.
    if (!link || link.userId !== identity.id) {
      return NextResponse.json({ error: "That connection was not found.", code: "IDENTITY_NOT_FOUND" }, { status: 404 });
    }

    const remainingMethods = (user?.passwordHash ? 1 : 0) + linkCount - 1;
    if (remainingMethods < 1) {
      return NextResponse.json(
        {
          error:
            "This is the only way to sign in to this account. Set a password first, then disconnect it.",
          code: "LAST_SIGN_IN_METHOD",
        },
        { status: 409 }
      );
    }

    await prisma.$transaction([
      prisma.userIdentity.delete({ where: { id: link.id } }),
      prisma.auditLog.create({
        data: { userId: identity.id, action: "auth.oauth_unlinked", metadata: { provider: link.provider } },
      }),
    ]);

    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiAccessErrorResponse(error) ?? NextResponse.json({ error: "The connection could not be removed." }, { status: 500 });
  }
}
