import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { adminAccessErrorResponse, adminAuditData, requireAdmin } from "@/lib/admin-auth";

/** Disabled until reset delivery and session revocation are implemented. A
 * reset bearer token is never returned to an administrator's browser. */
export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin("SUPER_ADMIN");
    const { id } = await params;
    const user = await prisma.user.findUnique({ where: { id }, select: { id: true, email: true } });
    if (!user) return NextResponse.json({ error: "User not found." }, { status: 404 });
    await prisma.auditLog.create({ data: adminAuditData(admin, "USER_RESET_REQUEST_BLOCKED", { targetUserId: id, targetEmail: user.email, reason: "delivery_not_configured" }) });
    return NextResponse.json(
      { error: "Password reset delivery and session revocation are not configured. No reset token was created.", code: "RESET_DELIVERY_NOT_CONFIGURED" },
      { status: 501 }
    );
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "Password reset request failed safely." }, { status: 500 });
  }
}
