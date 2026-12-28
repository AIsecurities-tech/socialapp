import { NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { adminAccessErrorResponse, requireAdmin } from "@/lib/admin-auth";

interface Posture {
  control: string;
  status: "ENFORCED" | "PARTIAL" | "NOT_ENFORCED";
  detail: string;
}

/**
 * Security posture.
 *
 * Each row states what the running code actually does. Controls that are not
 * implemented are listed as NOT_ENFORCED rather than omitted, so the gap is
 * visible instead of implied to be covered.
 */
export async function GET() {
  try {
    await requireAdmin();

    const secureCookies = process.env.NODE_ENV === "production";
    const sessionSecretLength = (process.env.SESSION_SECRET ?? "").length;
    const adminSecretLength = (process.env.ADMIN_SESSION_SECRET ?? "").length;
    const stripeWebhookSecret = Boolean(process.env.STRIPE_WEBHOOK_SECRET);
    const encryptionKey = Boolean(process.env.TOKEN_ENCRYPTION_KEY);

    const posture: Posture[] = [
      {
        control: "Session signing",
        status: sessionSecretLength >= 32 ? "ENFORCED" : "NOT_ENFORCED",
        detail:
          sessionSecretLength >= 32
            ? "SESSION_SECRET is set and at least 32 characters. Sessions are signed JWTs validated on every request."
            : "SESSION_SECRET is missing or shorter than 32 characters. Set a long random value.",
      },
      {
        control: "Admin session isolation",
        status: adminSecretLength >= 32 && process.env.ADMIN_SESSION_SECRET !== process.env.SESSION_SECRET ? "ENFORCED" : "NOT_ENFORCED",
        detail:
          adminSecretLength >= 32 && process.env.ADMIN_SESSION_SECRET !== process.env.SESSION_SECRET
            ? "The admin panel uses its own signing secret, so a client session can never be replayed as an admin session."
            : "ADMIN_SESSION_SECRET is missing, short, or identical to SESSION_SECRET. Use a separate long value.",
      },
      {
        control: "Secure cookie flags",
        status: secureCookies ? "ENFORCED" : "PARTIAL",
        detail: secureCookies
          ? "Cookies are HttpOnly, SameSite=Lax, and Secure."
          : "Cookies are HttpOnly and SameSite=Lax. The Secure flag is off because this process is not running in production mode.",
      },
      {
        control: "Password hashing",
        status: "ENFORCED",
        detail: "Passwords are hashed with bcrypt at cost 12. Plaintext is never stored or logged.",
      },
      {
        control: "Privileged handler authorization",
        status: "ENFORCED",
        detail:
          "Every admin API handler calls requireAdmin(), which reloads the account from the database and re-checks role. Middleware alone is never relied on.",
      },
      {
        control: "Tenant isolation",
        status: "ENFORCED",
        detail:
          "Client APIs derive workspace and brand from the session membership. Workspace and brand identifiers sent by a caller are validated against that membership before use.",
      },
      {
        control: "Stripe webhook verification",
        status: stripeWebhookSecret ? "ENFORCED" : "NOT_ENFORCED",
        detail: stripeWebhookSecret
          ? "STRIPE_WEBHOOK_SECRET is set; unsigned webhook payloads are rejected."
          : "STRIPE_WEBHOOK_SECRET is not set, so the webhook endpoint rejects all traffic rather than trusting it.",
      },
      {
        control: "Social token encryption",
        status: encryptionKey ? "ENFORCED" : "NOT_ENFORCED",
        detail: encryptionKey
          ? "TOKEN_ENCRYPTION_KEY is present, so stored OAuth tokens are encrypted at rest by the app layer."
          : "TOKEN_ENCRYPTION_KEY is not set. Account connection is unavailable rather than storing tokens unprotected.",
      },
      {
        control: "Audit logging",
        status: "ENFORCED",
        detail: "Privileged admin mutations and client content transitions write an AuditLog row with the acting identity.",
      },
      {
        control: "Two-factor authentication",
        status: "NOT_ENFORCED",
        detail: "Not implemented. There is no authenticator enrolment or recovery-code store in this deployment.",
      },
      {
        control: "Rate limiting",
        status: "NOT_ENFORCED",
        detail: "Not implemented in application code. Apply it at your proxy, load balancer, or WAF.",
      },
      {
        control: "IP allowlisting",
        status: "NOT_ENFORCED",
        detail: "Not implemented in application code. The related system setting is advisory only.",
      },
    ];

    const since = new Date(Date.now() - 7 * 86400000);
    const [disabledUsers, suspendedWorkspaces, disabledAdmins, superAdmins, recentAdminActions, outstandingResetTokens] =
      await Promise.all([
        prisma.user.count({ where: { isDisabled: true } }),
        prisma.workspace.count({ where: { isSuspended: true } }),
        prisma.adminUser.count({ where: { isDisabled: true } }),
        prisma.adminUser.count({ where: { role: "SUPER_ADMIN", isDisabled: false } }),
        prisma.auditLog.count({ where: { action: { startsWith: "admin." }, createdAt: { gte: since } } }),
        prisma.passwordResetToken.count({ where: { usedAt: null, expiresAt: { gt: new Date() } } }),
      ]);

    return NextResponse.json({
      checkedAt: new Date().toISOString(),
      environment: process.env.NODE_ENV ?? "unknown",
      posture,
      summary: {
        enforced: posture.filter((row) => row.status === "ENFORCED").length,
        partial: posture.filter((row) => row.status === "PARTIAL").length,
        notEnforced: posture.filter((row) => row.status === "NOT_ENFORCED").length,
      },
      accounts: {
        disabledUsers,
        suspendedWorkspaces,
        disabledAdmins,
        superAdmins,
        outstandingResetTokens,
        recentAdminActions,
      },
    });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "Security posture could not be loaded." }, { status: 500 });
  }
}
