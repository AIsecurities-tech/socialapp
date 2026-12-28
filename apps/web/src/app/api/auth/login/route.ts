import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@socialapp/db";
import { verifyPassword } from "@socialapp/core";
import { createClientSession } from "@/lib/session";

const Schema = z.object({ email: z.string().email(), password: z.string() });

/** Client login. Queries ONLY the `User` table — structurally cannot
 *  authenticate an AdminUser, even with the right password, because that
 *  table doesn't exist in this app's query surface. */
export async function POST(req: NextRequest) {
  const parsed = Schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  const { email, password } = parsed.data;

  const user = await prisma.user.findUnique({ where: { email }, include: { memberships: true } });
  if (!user || !user.passwordHash) return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  if (user.isDisabled) return NextResponse.json({ error: "This account has been disabled. Contact support." }, { status: 403 });

  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });

  await createClientSession({ sub: user.id, email: user.email, role: user.memberships[0]?.role ?? "OWNER" });
  return NextResponse.json({
    userId: user.id,
    mustResetPassword: user.mustResetPassword,
    workspaceId: user.memberships[0]?.workspaceId ?? null,
  });
}
