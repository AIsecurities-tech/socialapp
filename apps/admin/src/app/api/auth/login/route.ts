import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@socialapp/db";
import { verifyPassword } from "@socialapp/core";
import { createAdminSession } from "@/lib/session";

const Schema = z.object({ email: z.string().email(), password: z.string().min(1) }).strict();

export async function POST(req: NextRequest) {
  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid credentials." }, { status: 400 });

  const admin = await prisma.adminUser.findUnique({ where: { email: parsed.data.email } });
  if (!admin || admin.isDisabled || !(await verifyPassword(parsed.data.password, admin.passwordHash))) {
    return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
  }

  await prisma.$transaction([
    prisma.adminUser.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } }),
    prisma.auditLog.create({
      data: {
        action: "ADMIN_LOGIN",
        metadata: { adminUserId: admin.id, role: admin.role },
      },
    }),
  ]);
  await createAdminSession({ sub: admin.id, email: admin.email, role: admin.role });
  return NextResponse.json({ ok: true });
}
