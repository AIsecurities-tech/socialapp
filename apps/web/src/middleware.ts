import { NextRequest, NextResponse } from "next/server";
import { resolveAuthSecret, verifySession } from "@socialapp/core/src/auth/session";
import { loginRedirectUrl } from "./lib/login-destination";

const COOKIE_NAME = "socialapp_session";

export async function middleware(req: NextRequest) {
  const token = req.cookies.get(COOKIE_NAME)?.value;
  const session = token
    ? await verifySession(
        token,
        resolveAuthSecret(
          process.env.AUTH_SECRET,
          "AUTH_SECRET",
          "dev-only-insecure-secret-change-me"
        )
      )
    : null;

  if (!session) {
    return NextResponse.redirect(loginRedirectUrl(req.nextUrl.href));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/dashboard/:path*"] };
