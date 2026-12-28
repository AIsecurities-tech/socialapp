import { NextRequest, NextResponse } from "next/server";
import { describeProvider, findProvider } from "@/lib/oauth-providers";
import { OAuthFlowError, beginFlow, safeNext } from "@/lib/oauth-flow";
import { normalizePlanName } from "@/lib/plan-reservation";

/** Reads process.env and sets a cookie per request; must never be prerendered. */
export const dynamic = "force-dynamic";

/**
 * Begins a social sign-in: mints `state`, `nonce`, and a PKCE verifier, stores
 * them in a short-lived signed HttpOnly cookie, then redirects to the provider.
 *
 * On any failure the user is sent back to /login with a readable message rather
 * than shown a JSON error, because this endpoint is reached by navigation.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ provider: string }> }) {
  const { provider: providerId } = await params;
  const definition = findProvider(providerId);

  if (!definition) {
    return NextResponse.redirect(new URL("/login?error=Unknown+sign-in+provider.", req.url));
  }

  const status = describeProvider(definition);
  if (!status.available) {
    return NextResponse.redirect(
      new URL(`/login?error=${encodeURIComponent(status.reason ?? "Sign-in unavailable.")}`, req.url)
    );
  }

  try {
    const next = safeNext(req.nextUrl.searchParams.get("next"));
    const plan = normalizePlanName(req.nextUrl.searchParams.get("plan")) ?? undefined;
    const authorizeUrl = await beginFlow(definition, next, plan);
    return NextResponse.redirect(authorizeUrl);
  } catch (error) {
    const message =
      error instanceof OAuthFlowError
        ? error.userMessage
        : `${definition.label} sign-in could not be started. Please try again.`;
    if (!(error instanceof OAuthFlowError)) {
      console.error(`[oauth:${providerId}] start failed`, error);
    }
    return NextResponse.redirect(new URL(`/login?error=${encodeURIComponent(message)}`, req.url));
  }
}
