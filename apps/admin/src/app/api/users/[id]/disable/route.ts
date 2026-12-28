import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { z } from "zod";
import { adminAccessErrorResponse, adminAuditData, requireAdmin } from "@/lib/admin-auth";

const Schema = z.object({ disabled: z.boolean() }).strict();

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid account state." }, { status: 400 });
  try {
    const admin = await requireAdmin("SUPER_ADMIN");
    const { id } = await params;
    const user = await prisma.$transaction(async (tx) => {
      const existing = await tx.user.findUnique({ where: { id }, select: { id: true, email: true } });
      if (!existing) return null;
      const updated = await tx.user.update({ where: { id }, data: { isDisabled: parsed.data.disabled } });
      await tx.auditLog.create({ data: adminAuditData(admin, parsed.data.disabled ? "USER_DISABLED" : "USER_ENABLED", { targetUserId: id, targetEmail: existing.email }) });
      return { id: updated.id, isDisabled: updated.isDisabled };
    });
    if (!user) return NextResponse.json({ error: "User not found." }, { status: 404 });
    return NextResponse.json({ user });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "Account state could not be changed." }, { status: 500 });
  }
}
