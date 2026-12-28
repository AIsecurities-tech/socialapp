import { prisma, type Plan, type Prisma } from "@socialapp/db";

/** Normalises a requested plan name ("pro", " Pro ") to the stored form, or null when unusable. */
export function normalizePlanName(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const name = input.trim().toUpperCase();
  if (!/^[A-Z][A-Z0-9_-]{1,39}$/.test(name) || name === "FREE") return null;
  return name;
}

/** Loads an active, paid plan by requested name. Null for missing, unknown, FREE or unpriced plans. */
export async function findReservablePlan(input: unknown): Promise<Plan | null> {
  const name = normalizePlanName(input);
  if (!name) return null;
  const plan = await prisma.plan.findUnique({ where: { name } });
  return plan && plan.isActive && plan.priceMonthlyCents > 0 ? plan : null;
}

export const PLAN_REQUIRED_RESPONSE = {
  error: "Choose a paid plan to continue.",
  code: "PLAN_REQUIRED",
} as const;

/**
 * Inside the signup transaction: reserves the plan without granting credits and
 * records a request so the team can activate the workspace.
 */
export async function reservePlan(
  tx: Prisma.TransactionClient,
  args: { workspaceId: string; plan: Plan; email: string; name: string; source: string }
) {
  await tx.subscription.create({
    data: { workspaceId: args.workspaceId, planId: args.plan.id, status: "PENDING_ACTIVATION" },
  });
  await tx.contactRequest.create({
    data: {
      type: "DEMO",
      name: args.name,
      email: args.email,
      message: `Plan reservation: ${args.plan.name} (workspace ${args.workspaceId}, via ${args.source}). Activate the plan and grant credits after payment.`,
    },
  });
}
