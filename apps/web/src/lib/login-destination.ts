/**
 * Returns the internal dashboard path (with query and hash) named by `next`,
 * or null when `next` is missing or is not a safe dashboard path.
 */
export function safeDashboardDestination(next: string | null | undefined): string | null {
  if (!next?.startsWith("/dashboard")) return null;

  // Accept only dashboard paths, before and after URL dot-segment normalization.
  // Backslashes, whitespace and encoded slashes, backslashes, dots or percent signs are rejected outright.
  const path = next.split(/[?#]/, 1)[0];
  if (!/^\/dashboard(?:\/|$)/.test(path) || /[\\\s]|%(?:2e|2f|5c|25)/i.test(path)) return null;
  const url = new URL(next, "https://internal.invalid");
  if (url.origin !== "https://internal.invalid" || !/^\/dashboard(?:\/|$)/.test(url.pathname)) return null;
  return url.pathname + url.search + url.hash;
}

/**
 * Login URL for a signed-out request to a protected page. `next` carries the
 * requested path with its query, so sign-in can return to the exact view.
 */
export function loginRedirectUrl(requestUrl: string | URL): URL {
  const requested = new URL(requestUrl);
  const loginUrl = new URL("/login", requested);
  loginUrl.searchParams.set("next", requested.pathname + requested.search);
  return loginUrl;
}

/**
 * Where to send an account after a successful sign-in. A forced password
 * reset wins, then onboarding for accounts without a workspace, then the
 * requested dashboard path, else Overview.
 */
export function resolveLoginDestination(
  account: { mustResetPassword?: boolean; workspaceId?: string | null },
  next: string | null,
): string {
  if (account.mustResetPassword) return "/reset-password?forced=1";
  if (!account.workspaceId) return "/onboarding";
  return safeDashboardDestination(next) ?? "/dashboard";
}
