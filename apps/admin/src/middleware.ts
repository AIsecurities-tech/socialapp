import { NextRequest, NextResponse } from "next/server";
import { resolveAuthSecret, verifySession } from "@socialapp/core/src/auth/session";

const COOKIE_NAME = "socialapp_admin_session";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  // /api/health is an unauthenticated liveness probe that exposes no data.
  if (pathname === "/login" || pathname === "/api/auth/login" || pathname === "/api/health") {
    return NextResponse.next();
  }

  const token = req.cookies.get(COOKIE_NAME)?.value;
  let session = null;
  if (token) {
    const secret = resolveAuthSecret(
      process.env.ADMIN_AUTH_SECRET,
      "ADMIN_AUTH_SECRET",
      "dev-only-insecure-admin-secret-change-me"
    );
    if (process.env.NODE_ENV === "production" && secret === process.env.AUTH_SECRET) {
      throw new Error("ADMIN_AUTH_SECRET must differ from AUTH_SECRET.");
    }
    session = await verifySession(token, secret);
  }
  if (!session || (session.role !== "ADMIN" && session.role !== "SUPER_ADMIN")) {
    if (pathname.startsWith("/api/")) {
      const hasClientSession = Boolean(req.cookies.get("socialapp_session")?.value);
      return NextResponse.json(
        { error: hasClientSession ? "Forbidden" : "Unauthorized" },
        { status: hasClientSession ? 403 : 401 }
      );
    }
    return NextResponse.redirect(new URL("/login", req.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
