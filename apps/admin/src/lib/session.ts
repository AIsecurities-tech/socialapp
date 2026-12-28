import { cookies } from "next/headers";
import { resolveAuthSecret, signSession, verifySession, SessionPayload } from "@socialapp/core";

const COOKIE_NAME = "socialapp_admin_session";

function authSecret() {
  const secret = resolveAuthSecret(
    process.env.ADMIN_AUTH_SECRET,
    "ADMIN_AUTH_SECRET",
    "dev-only-insecure-admin-secret-change-me"
  );
  if (process.env.NODE_ENV === "production" && secret === process.env.AUTH_SECRET) {
    throw new Error("ADMIN_AUTH_SECRET must differ from AUTH_SECRET.");
  }
  return secret;
}

export interface AdminSessionPayload extends SessionPayload {
  role: "ADMIN" | "SUPER_ADMIN";
}

export async function createAdminSession(payload: AdminSessionPayload) {
  const token = await signSession(payload, authSecret(), "12h");
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
}

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySession<AdminSessionPayload>(token, authSecret());
}

export async function clearAdminSession() {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, "", { path: "/", maxAge: 0 });
}

export const ADMIN_COOKIE_NAME = COOKIE_NAME;
