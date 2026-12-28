import { Prisma, prisma, type IdentityProvider } from "@socialapp/db";
import { isFeatureEnabled } from "./feature-flags";
import { OAuthFlowError, type ResolvedIdentity } from "./oauth-flow";
import { findReservablePlan, reservePlan } from "./plan-reservation";

export interface SignedInUser {
  id: string;
  email: string;
  workspaceId: string | null;
  /** True when this sign-in created the account. */
  created: boolean;
}

/**
 * Turns a verified provider identity into a signed-in local user.
 *
 * Three cases, in this order:
 *
 *  1. The provider subject is already linked — sign that user in. Always safe,
 *     and unaffected by the email having changed at the provider since.
 *  2. No link, but the provider asserts a *verified* email matching a local
 *     account — link and sign in.
 *  3. No link and no local account — provision a full tenant, the same way
 *     password signup does.
 *
 * An unverified or absent email never links and never creates. Linking on an
 * unproven address is a standard account-takeover route: anyone able to register
 * `you@example.com` at a provider would inherit the matching local account.
 */
export async function resolveOAuthUser(
  provider: IdentityProvider,
  providerLabel: string,
  identity: ResolvedIdentity,
  requestedPlan?: string
): Promise<SignedInUser> {
  // --- 1. existing link -----------------------------------------------------
  const existingLink = await prisma.userIdentity.findUnique({
    where: { provider_providerAccountId: { provider, providerAccountId: identity.subject } },
    select: {
      id: true,
      user: {
        select: {
          id: true,
          email: true,
          isDisabled: true,
          memberships: { orderBy: { createdAt: "asc" }, take: 1, select: { workspaceId: true } },
        },
      },
    },
  });

  if (existingLink) {
    if (existingLink.user.isDisabled) {
      throw new OAuthFlowError("ACCOUNT_DISABLED", "Linked account is disabled.", "This account has been disabled.");
    }

    await prisma.userIdentity.update({
      where: { id: existingLink.id },
      data: { lastLoginAt: new Date(), email: identity.email ?? undefined },
    });
    await writeAudit(existingLink.user.id, "auth.oauth_signin", provider);

    return {
      id: existingLink.user.id,
      email: existingLink.user.email,
      workspaceId: existingLink.user.memberships[0]?.workspaceId ?? null,
      created: false,
    };
  }

  // Everything past here needs a proven email address.
  if (!identity.email || !identity.emailVerified) {
    throw new OAuthFlowError(
      "OAUTH_EMAIL_UNVERIFIED",
      `${provider} returned no verified email.`,
      `${providerLabel} did not confirm a verified email address, so it cannot be used to sign in. Sign in with your email and password instead.`
    );
  }

  // --- 2. link to an existing local account ---------------------------------
  const existingUser = await prisma.user.findUnique({
    where: { email: identity.email },
    select: {
      id: true,
      email: true,
      isDisabled: true,
      memberships: { orderBy: { createdAt: "asc" }, take: 1, select: { workspaceId: true } },
    },
  });

  if (existingUser) {
    if (existingUser.isDisabled) {
      throw new OAuthFlowError("ACCOUNT_DISABLED", "Account is disabled.", "This account has been disabled.");
    }

    await prisma.userIdentity.create({
      data: {
        userId: existingUser.id,
        provider,
        providerAccountId: identity.subject,
        email: identity.email,
        lastLoginAt: new Date(),
      },
    });
    await writeAudit(existingUser.id, "auth.oauth_linked", provider);

    return {
      id: existingUser.id,
      email: existingUser.email,
      workspaceId: existingUser.memberships[0]?.workspaceId ?? null,
      created: false,
    };
  }

  // --- 3. provision a new tenant -------------------------------------------
  const signupOpen = await isFeatureEnabled("client.self_serve_signup", { fallback: true });
  if (!signupOpen) {
    throw new OAuthFlowError(
      "SIGNUP_CLOSED",
      "Self-serve signup is disabled.",
      "Registration is currently closed. Contact us to have an account created."
    );
  }

  const plan = await findReservablePlan(requestedPlan);
  if (!plan) {
    throw new OAuthFlowError(
      "PLAN_REQUIRED",
      "Social signup without a paid plan.",
      "Choose a plan on the sign-up page first, then continue with your social account."
    );
  }

  const workspaceName = identity.name?.trim() || identity.email.split("@")[0];

  try {
    // One transaction, mirroring password signup: a social sign-in must not be
    // able to leave a user with no workspace, plan, brand, or credit grant.
    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: { email: identity.email as string, name: identity.name ?? null, passwordHash: null },
      });
      const workspace = await tx.workspace.create({
        data: { name: workspaceName, memberships: { create: { userId: user.id, role: "OWNER" } } },
      });
      await reservePlan(tx, {
        workspaceId: workspace.id,
        plan,
        email: identity.email as string,
        name: workspaceName,
        source: `${provider} sign-in`,
      });
      await tx.brand.create({
        data: { workspaceId: workspace.id, name: workspaceName, language: "en", knowledge: { create: {} } },
      });
      await tx.userIdentity.create({
        data: {
          userId: user.id,
          provider,
          providerAccountId: identity.subject,
          email: identity.email,
          lastLoginAt: new Date(),
        },
      });
      return { userId: user.id, email: user.email, workspaceId: workspace.id };
    });

    await writeAudit(result.userId, "auth.oauth_signup", provider);
    return { id: result.userId, email: result.email, workspaceId: result.workspaceId, created: true };
  } catch (error) {
    // A concurrent sign-in for the same address can lose this race.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new OAuthFlowError(
        "OAUTH_RACE",
        "Concurrent account creation.",
        "That account was just created. Please try signing in again."
      );
    }
    throw error;
  }
}

async function writeAudit(userId: string, action: string, provider: IdentityProvider) {
  await prisma.auditLog
    .create({ data: { userId, action, metadata: { provider } } })
    .catch(() => undefined);
}
