import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@socialapp/db";
import { hashPassword, verifyPassword } from "@socialapp/core";
import { apiAccessErrorResponse, requireClientIdentity } from "@/lib/api-auth";

const Schema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    newPassword: z
      .string()
      .min(12, "Use at least 12 characters.")
      .max(200)
      .refine((value) => /[a-z]/.test(value), "Include a lowercase letter.")
      .refine((value) => /[A-Z]/.test(value), "Include an uppercase letter.")
      .refine((value) => /[0-9]/.test(value), "Include a number.")
      .refine((value) => /[^A-Za-z0-9]/.test(value), "Include a symbol."),
  })
  .strict()
  .refine((value) => value.currentPassword !== value.newPassword, {
    path: ["newPassword"],
    message: "Choose a password you have not used here before.",
  });

/**
 * Changes the signed-in user's password. The current password is always
 * re-verified so a stolen session cannot be used to lock the owner out.
 */
export async function POST(req: NextRequest) {
  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Check the password requirements and try again.", fields: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  try {
    const identity = await requireClientIdentity();
    const user = await prisma.user.findUnique({
      where: { id: identity.id },
      select: { id: true, passwordHash: true },
    });

    if (!user?.passwordHash) {
      return NextResponse.json(
        { error: "This account does not use a password. Use the reset link instead.", code: "NO_PASSWORD_SET" },
        { status: 409 }
      );
    }

    const matches = await verifyPassword(parsed.data.currentPassword, user.passwordHash);
    if (!matches) {
      return NextResponse.json(
        { error: "That current password is incorrect.", code: "CURRENT_PASSWORD_INVALID" },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.newPassword);
    await prisma.$transaction([
      prisma.user.update({ where: { id: user.id }, data: { passwordHash, mustResetPassword: false } }),
      // Any outstanding reset links are burned so they cannot undo this change.
      prisma.passwordResetToken.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: new Date() },
      }),
      prisma.auditLog.create({ data: { userId: user.id, action: "account.password_changed" } }),
    ]);

    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiAccessErrorResponse(error) ?? NextResponse.json({ error: "Password could not be changed." }, { status: 500 });
  }
}
