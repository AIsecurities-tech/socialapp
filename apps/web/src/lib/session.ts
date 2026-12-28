import { cookies } from "next/headers";
import { resolveAuthSecret, signSession, verifySession, SessionPayload } from "@socialapp/core";

const COOKIE_NAME = "socialapp_session";

function authSecret() {
  return resolveAuthSecret(
    process.env.AUTH_SECRET,
    "AUTH_SECRET",
    "dev-only-insecure-secret-change-me"
  );
}

export async function createClientSession(payload: SessionPayload) {
  const token = await signSession(payload, authSecret(), "7d");
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function getClientSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySession(token, authSecret());
}

export async function clearClientSession() {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, "", { path: "/", maxAge: 0 });
}

export const CLIENT_COOKIE_NAME = COOKIE_NAME;
