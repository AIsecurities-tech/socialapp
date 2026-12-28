import type { IdentityProvider } from "@socialapp/db";

/**
 * Identity providers for "sign in with…".
 *
 * Deliberately separate from the `META_*` / `GOOGLE_*` / `LINKEDIN_*` variables
 * used for *publishing*: signing a user in with Google and posting to a Google
 * Business Profile are different OAuth apps, scopes, and review processes, so
 * sharing one client id between them would be wrong.
 */

export type OAuthProviderId = "google" | "facebook" | "microsoft";

/** How the provider tells us who the user is. */
export type IdentitySource =
  /** An OIDC id_token, verified against the issuer's JWKS. */
  | { kind: "oidc"; issuer: string; jwksUri: string }
  /** A REST profile endpoint called with the access token. */
  | { kind: "profile"; url: string };

export interface OAuthProviderDefinition {
  id: OAuthProviderId;
  label: string;
  /** Maps to the Prisma enum used by UserIdentity. */
  identityProvider: IdentityProvider;
  clientIdEnv: string;
  clientSecretEnv: string;
  authorizeUrl: string;
  tokenUrl: string;
  scopes: string[];
  identity: IdentitySource;
  /** True when the provider supports PKCE (all except classic Facebook). */
  supportsPkce: boolean;
}

const microsoftTenant = () => process.env.AUTH_MICROSOFT_TENANT ?? "common";

export function getProviderDefinitions(): OAuthProviderDefinition[] {
  return [
    {
      id: "google",
      label: "Google",
      identityProvider: "GOOGLE",
      clientIdEnv: "AUTH_GOOGLE_CLIENT_ID",
      clientSecretEnv: "AUTH_GOOGLE_CLIENT_SECRET",
      authorizeUrl: "https://accounts.google.com/o/oauth2/v2/auth",
      tokenUrl: "https://oauth2.googleapis.com/token",
      scopes: ["openid", "email", "profile"],
      identity: {
        kind: "oidc",
        issuer: "https://accounts.google.com",
        jwksUri: "https://www.googleapis.com/oauth2/v3/certs",
      },
      supportsPkce: true,
    },
    {
      id: "microsoft",
      label: "Outlook",
      identityProvider: "MICROSOFT",
      clientIdEnv: "AUTH_MICROSOFT_CLIENT_ID",
      clientSecretEnv: "AUTH_MICROSOFT_CLIENT_SECRET",
      authorizeUrl: `https://login.microsoftonline.com/${microsoftTenant()}/oauth2/v2.0/authorize`,
      tokenUrl: `https://login.microsoftonline.com/${microsoftTenant()}/oauth2/v2.0/token`,
      scopes: ["openid", "email", "profile"],
      identity: {
        kind: "oidc",
        // `common` issues tenant-specific `iss` values, so the issuer is checked
        // by pattern in verifyOidcToken rather than by exact string here.
        issuer: `https://login.microsoftonline.com/${microsoftTenant()}/v2.0`,
        jwksUri: `https://login.microsoftonline.com/${microsoftTenant()}/discovery/v2.0/keys`,
      },
      supportsPkce: true,
    },
    {
      id: "facebook",
      label: "Facebook",
      identityProvider: "FACEBOOK",
      clientIdEnv: "AUTH_FACEBOOK_CLIENT_ID",
      clientSecretEnv: "AUTH_FACEBOOK_CLIENT_SECRET",
      authorizeUrl: "https://www.facebook.com/v21.0/dialog/oauth",
      tokenUrl: "https://graph.facebook.com/v21.0/oauth/access_token",
      scopes: ["email", "public_profile"],
      identity: { kind: "profile", url: "https://graph.facebook.com/v21.0/me?fields=id,name,email" },
      supportsPkce: true,
    },
  ];
}

export interface ProviderStatus {
  id: OAuthProviderId;
  label: string;
  available: boolean;
  reason: string | null;
  /** Names of missing environment variables. Never values. */
  missing: string[];
}

/** The public origin used to build the redirect URI. */
export function redirectBaseUrl(): string | null {
  const base = process.env.OAUTH_REDIRECT_BASE_URL ?? process.env.NEXT_PUBLIC_APP_URL;
  return base ? base.replace(/\/$/, "") : null;
}

export function redirectUriFor(providerId: OAuthProviderId): string | null {
  const base = redirectBaseUrl();
  return base ? `${base}/api/auth/oauth/${providerId}/callback` : null;
}

/**
 * Shape check for a client id, per each provider's documented format.
 *
 * This exists because a wrong-but-present value is worse than an absent one: the
 * button looks enabled, the user is redirected, and the provider answers with its
 * own error page (Google returns `401 invalid_client`). Catching the format here
 * turns that into a message naming the variable to fix.
 */
function clientIdProblem(definition: OAuthProviderDefinition, clientId: string): string | null {
  if (/\s/.test(clientId)) return `${definition.clientIdEnv} contains whitespace.`;

  switch (definition.id) {
    case "google":
      // Google client ids are always "<digits>-<hash>.apps.googleusercontent.com".
      return clientId.endsWith(".apps.googleusercontent.com")
        ? null
        : `${definition.clientIdEnv} does not look like a Google client id (it should end in .apps.googleusercontent.com).`;
    case "facebook":
      // Meta App IDs are numeric.
      return /^\d{8,}$/.test(clientId)
        ? null
        : `${definition.clientIdEnv} does not look like a Meta App ID (it should be a long number).`;
    case "microsoft":
      // Entra application ids are GUIDs.
      return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(clientId)
        ? null
        : `${definition.clientIdEnv} does not look like an Entra application id (it should be a GUID).`;
    default:
      return null;
  }
}

export function describeProvider(definition: OAuthProviderDefinition): ProviderStatus {
  // Trimmed, because a stray space in a .env value is otherwise "present".
  const clientId = process.env[definition.clientIdEnv]?.trim() ?? "";
  const clientSecret = process.env[definition.clientSecretEnv]?.trim() ?? "";

  const missing: string[] = [];
  if (!clientId) missing.push(definition.clientIdEnv);
  if (!clientSecret) missing.push(definition.clientSecretEnv);
  if (!redirectBaseUrl()) missing.push("OAUTH_REDIRECT_BASE_URL");

  if (missing.length > 0) {
    return {
      id: definition.id,
      label: definition.label,
      available: false,
      reason: `${definition.label} sign-in is not configured for this deployment.`,
      missing,
    };
  }

  const problem = clientIdProblem(definition, clientId);
  if (problem) {
    return {
      id: definition.id,
      label: definition.label,
      available: false,
      reason: `${definition.label} sign-in is misconfigured: ${problem}`,
      missing: [definition.clientIdEnv],
    };
  }

  if (clientSecret.length < 10) {
    return {
      id: definition.id,
      label: definition.label,
      available: false,
      reason: `${definition.label} sign-in is misconfigured: ${definition.clientSecretEnv} is too short to be a real secret.`,
      missing: [definition.clientSecretEnv],
    };
  }

  return { id: definition.id, label: definition.label, available: true, reason: null, missing: [] };
}

export function listProviderStatuses(): ProviderStatus[] {
  return getProviderDefinitions().map(describeProvider);
}

export function findProvider(id: string): OAuthProviderDefinition | undefined {
  return getProviderDefinitions().find((provider) => provider.id === id);
}

/**
 * Credentials for a request, or null when unusable.
 *
 * Gated on the same `describeProvider` result the UI uses, so a provider that
 * renders as unavailable can never be driven by hitting its URL directly.
 */
export function clientCredentials(definition: OAuthProviderDefinition) {
  if (!describeProvider(definition).available) return null;
  const clientId = process.env[definition.clientIdEnv]?.trim();
  const clientSecret = process.env[definition.clientSecretEnv]?.trim();
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret };
}
