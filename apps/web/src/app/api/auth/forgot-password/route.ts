import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@socialapp/db";
import { generateToken } from "@socialapp/core";

const Schema = z.object({ email: z.string().email() }).strict();

/** Always returns the same public response so account existence and reset
 * tokens are never disclosed. Isolated tests may explicitly request a token. */
export async function POST(req: NextRequest) {
  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (!user) return NextResponse.json({ ok: true });

  const token = generateToken();
  await prisma.passwordResetToken.create({
    data: { userId: user.id, token, expiresAt: new Date(Date.now() + 1000 * 60 * 30) },
  });

  if (process.env.NODE_ENV === "test" && process.env.EXPOSE_TEST_RESET_TOKEN === "true") {
    return NextResponse.json({ ok: true, testResetToken: token });
  }

  // Email delivery remains deployment-configured. The token is never returned
  // from a normal runtime response, even when delivery is unavailable.
  return NextResponse.json({ ok: true });
}
