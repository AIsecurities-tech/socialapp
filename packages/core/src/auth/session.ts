import { SignJWT, jwtVerify } from "jose";

export interface SessionPayload {
  sub: string; // user id
  email: string;
  role: string; // "OWNER" | "ADMIN" | "EDITOR" | "VIEWER" for client, "ADMIN" | "SUPER_ADMIN" for admin
  [key: string]: unknown;
}

/**
 * Signs a session JWT with the caller-supplied secret. The two apps MUST use
 * different secrets (AUTH_SECRET vs ADMIN_AUTH_SECRET) and different cookie
 * names so a token minted by one app can never be replayed against the other,
 * even though both import this same helper.
 */
export async function signSession(payload: SessionPayload, secret: string, expiresIn = "7d"): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(new TextEncoder().encode(secret));
}

export async function verifySession<T extends SessionPayload = SessionPayload>(
  token: string,
  secret: string
): Promise<T | null> {
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret));
    return payload as unknown as T;
  } catch {
    return null;
  }
}

export function resolveAuthSecret(
  value: string | undefined,
  name: string,
  developmentFallback: string
): string {
  const unsafe =
    !value ||
    value.length < 32 ||
    /replace-with|change-me|dev-only-insecure/i.test(value);

  if (process.env.NODE_ENV === "production" && unsafe) {
    throw new Error(`${name} must be a unique random secret of at least 32 characters.`);
  }
  return unsafe ? developmentFallback : value;
}

export function generateToken(bytes = 32): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
}
