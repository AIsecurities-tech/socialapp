import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { createRemoteJWKSet, jwtVerify } from "jose";
import {
  clientCredentials,
  redirectUriFor,
  type OAuthProviderDefinition,
} from "./oauth-providers";

/** One cookie carries the whole pending flow, and is deleted on completion. */
const FLOW_COOKIE = "socialapp_oauth_flow";
const FLOW_TTL_SECONDS = 600;

export class OAuthFlowError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    /** Safe to show a signed-out visitor. */
    public readonly userMessage: string
  ) {
    super(message);
    this.name = "OAuthFlowError";
  }
}

interface FlowState {
  provider: string;
  state: string;
  nonce: string;
  verifier: string;
  /** Where to send the user after a successful sign-in. */
  next: string;
  /** Paid plan chosen on /signup, carried to account creation. */
  plan?: string;
  issuedAt: number;
}

function base64Url(input: Buffer): string {
  return input.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function flowSecret(): string {
  // Reuses the session secret: the flow cookie has the same trust requirement
  // and the same lifetime ceiling as a session.
  return process.env.AUTH_SECRET ?? "dev-only-insecure-secret-change-me";
}

/**
 * The flow cookie is signed so a tampered `state` or `next` is rejected before
 * it can be used. HttpOnly keeps it away from page scripts; SameSite=Lax still
 * arrives on the provider's top-level redirect back to us.
 */
function sign(payload: string): string {
  return createHmac("sha256", flowSecret()).update(payload).digest("base64url");
}

export async function beginFlow(definition: OAuthProviderDefinition, next: string, plan?: string): Promise<string> {
  const credentials = clientCredentials(definition);
  const redirectUri = redirectUriFor(definition.id);
  if (!credentials || !redirectUri) {
    throw new OAuthFlowError(
      "OAUTH_NOT_CONFIGURED",
      `${definition.id} is missing credentials or a redirect base URL.`,
      `${definition.label} sign-in is not configured for this deployment.`
    );
  }

  const state = base64Url(randomBytes(24));
  const nonce = base64Url(randomBytes(24));
  const verifier = base64Url(randomBytes(32));

  const flow: FlowState = { provider: definition.id, state, nonce, verifier, next, plan, issuedAt: Date.now() };
  const encoded = Buffer.from(JSON.stringify(flow)).toString("base64url");

  const cookieStore = await cookies();
  cookieStore.set(FLOW_COOKIE, `${encoded}.${sign(encoded)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    // Lax, not Strict: the provider redirects back as a top-level GET, and a
    // Strict cookie would not be sent on that navigation.
    sameSite: "lax",
    path: "/",
    maxAge: FLOW_TTL_SECONDS,
  });

  const params = new URLSearchParams({
    client_id: credentials.clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: definition.scopes.join(" "),
    state,
  });

  if (definition.identity.kind === "oidc") {
    params.set("nonce", nonce);
    // Always ask, so switching accounts is possible and a stale provider session
    // cannot silently sign someone into the wrong workspace.
    params.set("prompt", "select_account");
  }
  if (definition.supportsPkce) {
    params.set("code_challenge", base64Url(createHash("sha256").update(verifier).digest()));
    params.set("code_challenge_method", "S256");
  }

  return `${definition.authorizeUrl}?${params.toString()}`;
}

export async function consumeFlow(providerId: string, state: string): Promise<FlowState> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(FLOW_COOKIE)?.value;
  // Single use: clear it before any validation so a replay cannot reuse it.
  cookieStore.set(FLOW_COOKIE, "", { path: "/", maxAge: 0 });

  if (!raw) {
    throw new OAuthFlowError(
      "OAUTH_FLOW_MISSING",
      "No pending OAuth flow cookie.",
      "That sign-in link has expired. Please try again."
    );
  }

  const separator = raw.lastIndexOf(".");
  if (separator < 0) {
    throw new OAuthFlowError("OAUTH_FLOW_MALFORMED", "Flow cookie malformed.", "Sign-in could not be verified. Please try again.");
  }

  const encoded = raw.slice(0, separator);
  const signature = raw.slice(separator + 1);
  const expected = sign(encoded);
  const received = Buffer.from(signature);
  const computed = Buffer.from(expected);
  if (received.length !== computed.length || !timingSafeEqual(received, computed)) {
    throw new OAuthFlowError("OAUTH_FLOW_TAMPERED", "Flow cookie signature mismatch.", "Sign-in could not be verified. Please try again.");
  }

  let flow: FlowState;
  try {
    flow = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as FlowState;
  } catch {
    throw new OAuthFlowError("OAUTH_FLOW_MALFORMED", "Flow cookie unreadable.", "Sign-in could not be verified. Please try again.");
  }

  if (Date.now() - flow.issuedAt > FLOW_TTL_SECONDS * 1000) {
    throw new OAuthFlowError("OAUTH_FLOW_EXPIRED", "Flow expired.", "That sign-in attempt timed out. Please try again.");
  }
  if (flow.provider !== providerId) {
    throw new OAuthFlowError("OAUTH_PROVIDER_MISMATCH", "Flow provider mismatch.", "Sign-in could not be verified. Please try again.");
  }

  // Constant-time compare, since `state` is the CSRF defence for this callback.
  const stateA = Buffer.from(flow.state);
  const stateB = Buffer.from(state);
  if (stateA.length !== stateB.length || !timingSafeEqual(stateA, stateB)) {
    throw new OAuthFlowError("OAUTH_STATE_MISMATCH", "State mismatch.", "Sign-in could not be verified. Please try again.");
  }

  return flow;
}

interface TokenResponse {
  access_token?: string;
  id_token?: string;
  token_type?: string;
  error?: string;
  error_description?: string;
}

export async function exchangeCode(
  definition: OAuthProviderDefinition,
  code: string,
  verifier: string
): Promise<TokenResponse> {
  const credentials = clientCredentials(definition);
  const redirectUri = redirectUriFor(definition.id);
  if (!credentials || !redirectUri) {
    throw new OAuthFlowError(
      "OAUTH_NOT_CONFIGURED",
      "Credentials disappeared mid-flow.",
      `${definition.label} sign-in is not configured for this deployment.`
    );
  }

  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
    client_id: credentials.clientId,
    client_secret: credentials.clientSecret,
  });
  if (definition.supportsPkce) body.set("code_verifier", verifier);

  const response = await fetch(definition.tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body,
    cache: "no-store",
  });

  const payload = (await response.json().catch(() => ({}))) as TokenResponse;
  if (!response.ok || payload.error) {
    throw new OAuthFlowError(
      "OAUTH_TOKEN_EXCHANGE_FAILED",
      `Token exchange failed (${response.status}): ${payload.error_description ?? payload.error ?? "unknown"}`,
      `${definition.label} rejected the sign-in attempt. Please try again.`
    );
  }
  return payload;
}

export interface ResolvedIdentity {
  /** The provider's immutable subject id. */
  subject: string;
  email: string | null;
  /** True only when the provider explicitly asserts the address is verified. */
  emailVerified: boolean;
  name: string | null;
}

const jwksCache = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

function jwks(uri: string) {
  const existing = jwksCache.get(uri);
  if (existing) return existing;
  const created = createRemoteJWKSet(new URL(uri));
  jwksCache.set(uri, created);
  return created;
}

/**
 * Resolves who signed in.
 *
 * For OIDC providers the id_token signature, issuer, audience, and nonce are all
 * verified before any claim is trusted. For Facebook the Graph profile is read
 * with an `appsecret_proof`, which binds the call to our app secret so a leaked
 * access token alone cannot be replayed against our client id.
 */
export async function resolveIdentity(
  definition: OAuthProviderDefinition,
  tokens: TokenResponse,
  nonce: string
): Promise<ResolvedIdentity> {
  const credentials = clientCredentials(definition);
  if (!credentials) {
    throw new OAuthFlowError("OAUTH_NOT_CONFIGURED", "Credentials missing.", "Sign-in is not configured.");
  }

  if (definition.identity.kind === "oidc") {
    if (!tokens.id_token) {
      throw new OAuthFlowError(
        "OAUTH_NO_ID_TOKEN",
        "Provider returned no id_token.",
        `${definition.label} did not return an identity token. Please try again.`
      );
    }

    const { payload } = await jwtVerify(tokens.id_token, jwks(definition.identity.jwksUri), {
      audience: credentials.clientId,
      // Microsoft's `common` endpoint issues a tenant-specific issuer, so the
      // exact string cannot be pinned; the prefix check below covers it.
      ...(definition.id === "microsoft" ? {} : { issuer: definition.identity.issuer }),
    }).catch((error: unknown) => {
      throw new OAuthFlowError(
        "OAUTH_ID_TOKEN_INVALID",
        `id_token verification failed: ${error instanceof Error ? error.message : "unknown"}`,
        `${definition.label} sign-in could not be verified. Please try again.`
      );
    });

    if (definition.id === "microsoft") {
      const issuer = typeof payload.iss === "string" ? payload.iss : "";
      if (!/^https:\/\/login\.microsoftonline\.com\/[^/]+\/v2\.0$/.test(issuer)) {
        throw new OAuthFlowError(
          "OAUTH_ISSUER_INVALID",
          `Unexpected Microsoft issuer: ${issuer}`,
          "Outlook sign-in could not be verified. Please try again."
        );
      }
    }

    if (payload.nonce !== nonce) {
      throw new OAuthFlowError(
        "OAUTH_NONCE_MISMATCH",
        "id_token nonce mismatch.",
        "Sign-in could not be verified. Please try again."
      );
    }

    const subject = typeof payload.sub === "string" ? payload.sub : null;
    if (!subject) {
      throw new OAuthFlowError("OAUTH_NO_SUBJECT", "id_token has no sub.", "Sign-in could not be verified.");
    }

    const email =
      (typeof payload.email === "string" && payload.email) ||
      (typeof payload.preferred_username === "string" && payload.preferred_username.includes("@")
        ? payload.preferred_username
        : null) ||
      null;

    // Google sets `email_verified`. Microsoft sets `xms_edov` when it has
    // actually proven ownership; absence of proof is treated as unverified
    // rather than assumed, because auto-linking on an unproven address is an
    // account-takeover path.
    const emailVerified =
      payload.email_verified === true ||
      payload.email_verified === "true" ||
      payload.xms_edov === true ||
      payload.xms_edov === "1";

    return {
      subject,
      email: email ? email.toLowerCase() : null,
      emailVerified: Boolean(email) && emailVerified,
      name: typeof payload.name === "string" ? payload.name : null,
    };
  }

  // --- Facebook Graph -------------------------------------------------------
  if (!tokens.access_token) {
    throw new OAuthFlowError(
      "OAUTH_NO_ACCESS_TOKEN",
      "Provider returned no access token.",
      `${definition.label} did not return an access token. Please try again.`
    );
  }

  const proof = createHmac("sha256", credentials.clientSecret).update(tokens.access_token).digest("hex");
  const url = new URL(definition.identity.url);
  url.searchParams.set("access_token", tokens.access_token);
  url.searchParams.set("appsecret_proof", proof);

  const response = await fetch(url, { cache: "no-store" });
  const profile = (await response.json().catch(() => ({}))) as {
    id?: string;
    name?: string;
    email?: string;
    error?: { message?: string };
  };

  if (!response.ok || !profile.id) {
    throw new OAuthFlowError(
      "OAUTH_PROFILE_FAILED",
      `Graph profile failed (${response.status}): ${profile.error?.message ?? "unknown"}`,
      "Facebook sign-in could not be completed. Please try again."
    );
  }

  return {
    subject: profile.id,
    email: profile.email ? profile.email.toLowerCase() : null,
    // Facebook only releases an address it has confirmed, and exposes no
    // per-address verification claim, so a returned email is treated as verified.
    emailVerified: Boolean(profile.email),
    name: profile.name ?? null,
  };
}

/** Only same-origin relative paths may be used as a post-login destination. */
export function safeNext(candidate: string | null): string {
  if (!candidate) return "/dashboard";
  if (!candidate.startsWith("/") || candidate.startsWith("//")) return "/dashboard";
  return candidate;
}
