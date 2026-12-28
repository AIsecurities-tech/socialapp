import { NextRequest, NextResponse } from "next/server";
import { describeProvider, findProvider } from "@/lib/oauth-providers";
import { OAuthFlowError, consumeFlow, exchangeCode, resolveIdentity, safeNext } from "@/lib/oauth-flow";
import { resolveOAuthUser } from "@/lib/oauth-account";
import { createClientSession } from "@/lib/session";

/** Consumes a one-time cookie and issues a session; must never be prerendered. */
export const dynamic = "force-dynamic";

/**
 * Completes a social sign-in.
 *
 * Order matters: the flow cookie is consumed and `state` checked before the code
 * is exchanged, the id_token is verified against the issuer's JWKS before any
 * claim is read, and the account is only linked when the provider asserts a
 * verified email.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ provider: string }> }) {
  const { provider: providerId } = await params;
  const definition = findProvider(providerId);

  if (!definition) {
    return redirectWithError(req, "Unknown sign-in provider.");
  }

  const status = describeProvider(definition);
  if (!status.available) {
    return redirectWithError(req, status.reason ?? "Sign-in unavailable.");
  }

  // The provider reports user-side refusals here, e.g. closing the consent screen.
  const providerError = req.nextUrl.searchParams.get("error");
  if (providerError) {
    const description = req.nextUrl.searchParams.get("error_description");
    if (providerError === "access_denied") {
      return redirectWithError(req, `${definition.label} sign-in was cancelled.`);
    }
    console.error(`[oauth:${providerId}] provider error`, providerError, description);
    return redirectWithError(req, `${definition.label} refused the sign-in. Please try again.`);
  }

  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  if (!code || !state) {
    return redirectWithError(req, "That sign-in response was incomplete. Please try again.");
  }

  try {
    const flow = await consumeFlow(providerId, state);
    const tokens = await exchangeCode(definition, code, flow.verifier);
    const identity = await resolveIdentity(definition, tokens, flow.nonce);
    const user = await resolveOAuthUser(definition.identityProvider, definition.label, identity, flow.plan);

    await createClientSession({ sub: user.id, email: user.email, role: "OWNER" });

    // A brand-new tenant goes to onboarding; an existing one resumes where it left off.
    const destination = user.created ? "/activation-pending" : !user.workspaceId ? "/onboarding" : safeNext(flow.next);
    return NextResponse.redirect(new URL(destination, req.url));
  } catch (error) {
    if (error instanceof OAuthFlowError) {
      // Expected, already phrased for a signed-out visitor.
      return redirectWithError(req, error.userMessage);
    }
    console.error(`[oauth:${providerId}] callback failed`, error);
    return redirectWithError(req, `${definition.label} sign-in could not be completed. Please try again.`);
  }
}

function redirectWithError(req: NextRequest, message: string) {
  return NextResponse.redirect(new URL(`/login?error=${encodeURIComponent(message)}`, req.url));
}
