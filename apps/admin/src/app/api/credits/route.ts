import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@socialapp/db";
import { adminAccessErrorResponse, adminAuditData, requireAdmin } from "@/lib/admin-auth";

/** Credit ledger across all workspaces, plus current balances. */
export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const workspaceId = req.nextUrl.searchParams.get("workspaceId")?.trim() || undefined;

    const [transactions, workspaces, totals] = await Promise.all([
      prisma.creditTransaction.findMany({
        where: workspaceId ? { workspaceId } : undefined,
        orderBy: { createdAt: "desc" },
        take: 100,
        select: {
          id: true, workspaceId: true, amount: true, reason: true, balanceAfter: true, createdAt: true,
          workspace: { select: { name: true } },
        },
      }),
      prisma.workspace.findMany({
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          isSuspended: true,
          subscription: { select: { plan: { select: { name: true, credits: true } } } },
        },
      }),
      prisma.creditTransaction.groupBy({
        by: ["workspaceId"],
        _sum: { amount: true },
      }),
    ]);

    const balances = new Map(totals.map((row) => [row.workspaceId, row._sum.amount ?? 0]));

    return NextResponse.json({
      transactions: transactions.map((transaction) => ({
        id: transaction.id,
        workspaceId: transaction.workspaceId,
        workspaceName: transaction.workspace.name,
        amount: transaction.amount,
        reason: transaction.reason,
        balanceAfter: transaction.balanceAfter,
        createdAt: transaction.createdAt,
      })),
      workspaces: workspaces.map((workspace) => ({
        id: workspace.id,
        name: workspace.name,
        isSuspended: workspace.isSuspended,
        plan: workspace.subscription?.plan.name ?? null,
        planCredits: workspace.subscription?.plan.credits ?? null,
        balance: balances.get(workspace.id) ?? 0,
      })),
    });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "Credit data could not be loaded." }, { status: 500 });
  }
}

const GrantSchema = z
  .object({
    workspaceId: z.string().min(1),
    amount: z.number().int().refine((value) => value !== 0, "Enter a non-zero amount."),
    reason: z.string().trim().min(3).max(200),
  })
  .strict();

/**
 * Applies a manual credit adjustment.
 *
 * The write is serializable and recomputes the balance inside the transaction so
 * a concurrent spend cannot produce a wrong `balanceAfter`.
 */
export async function POST(req: NextRequest) {
  const parsed = GrantSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Check the adjustment details and try again.", fields: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  try {
    const admin = await requireAdmin("SUPER_ADMIN");
    const { workspaceId, amount, reason } = parsed.data;

    const workspace = await prisma.workspace.findUnique({ where: { id: workspaceId }, select: { id: true, name: true } });
    if (!workspace) return NextResponse.json({ error: "That workspace does not exist." }, { status: 404 });

    const result = await prisma.$transaction(
      async (tx) => {
        const aggregate = await tx.creditTransaction.aggregate({ where: { workspaceId }, _sum: { amount: true } });
        const current = aggregate._sum.amount ?? 0;
        const next = current + amount;
        if (next < 0) {
          throw new Error(`This adjustment would drop the balance below zero (current ${current}).`);
        }
        return tx.creditTransaction.create({
          data: { workspaceId, amount, reason: `admin: ${reason}`, balanceAfter: next },
          select: { id: true, balanceAfter: true },
        });
      },
      { isolationLevel: "Serializable" }
    );

    await prisma.auditLog.create({
      data: adminAuditData(admin, "admin.credits_adjusted", {
        workspaceId,
        workspaceName: workspace.name,
        amount,
        balanceAfter: result.balanceAfter,
      }),
    });

    return NextResponse.json({ transaction: result }, { status: 201 });
  } catch (error) {
    const access = adminAccessErrorResponse(error);
    if (access) return access;
    if (error instanceof Error && error.message.includes("below zero")) {
      return NextResponse.json({ error: error.message, code: "BALANCE_WOULD_GO_NEGATIVE" }, { status: 409 });
    }
    return NextResponse.json({ error: "The adjustment could not be applied." }, { status: 500 });
  }
}
