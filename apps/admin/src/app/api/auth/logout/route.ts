import { NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { clearAdminSession, getAdminSession } from "@/lib/session";

export async function POST() {
  const session = await getAdminSession();
  await clearAdminSession();
  if (session) {
    await prisma.auditLog.create({
      data: { action: "ADMIN_LOGOUT", metadata: { adminUserId: session.sub, adminEmail: session.email, adminRole: session.role } },
    }).catch(() => undefined);
  }
  return NextResponse.json({ ok: true });
}
