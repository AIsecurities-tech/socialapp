import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@socialapp/db";
import { adminAccessErrorResponse, adminAuditData, requireAdmin } from "@/lib/admin-auth";

export async function GET() {
  try {
    await requireAdmin();
    const rules = await prisma.costProtectionRule.findMany({
      orderBy: { createdAt: "desc" }
    });
    return NextResponse.json({ rules });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "Cost protection rules could not be loaded." }, { status: 500 });
  }
}

const CreateRuleSchema = z.object({
  name: z.string().min(1).max(120),
  targetType: z.enum(["WORKSPACE", "PLAN", "GLOBAL"]),
  targetId: z.string().optional().nullable(),
  period: z.enum(["DAILY", "MONTHLY"]),
  metric: z.enum(["COST", "MARGIN", "GENERATIONS"]),
  threshold: z.number().min(0),
  action: z.enum(["ALLOW", "WARN", "BLOCK", "DOWNGRADE_TIER"]),
  fallbackTierId: z.string().optional().nullable(),
  isActive: z.boolean().default(true),
}).strict().refine(data => {
  if (data.action === "DOWNGRADE_TIER" && !data.fallbackTierId) return false;
  return true;
}, {
  message: "Fallback Tier must be specified if action is DOWNGRADE_TIER",
  path: ["fallbackTierId"]
}).refine(data => {
  if (data.targetType !== "GLOBAL" && !data.targetId) return false;
  return true;
}, {
  message: "Target ID must be specified if target type is not GLOBAL",
  path: ["targetId"]
});

export async function POST(req: NextRequest) {
  const parsed = CreateRuleSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Check the rule details and try again.", fields: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  try {
    const admin = await requireAdmin("SUPER_ADMIN");
    const { name, targetType, targetId, period, metric, threshold, action, fallbackTierId, isActive } = parsed.data;

    // Validate relations
    if (targetType === "WORKSPACE" && targetId) {
      const workspace = await prisma.workspace.findUnique({ where: { id: targetId } });
      if (!workspace) return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
    }
    
    if (targetType === "PLAN" && targetId) {
      const plan = await prisma.plan.findUnique({ where: { id: targetId } });
      if (!plan) return NextResponse.json({ error: "Plan not found" }, { status: 404 });
    }

    if (action === "DOWNGRADE_TIER" && fallbackTierId) {
      const tier = await prisma.qualityTier.findUnique({ where: { id: fallbackTierId } });
      if (!tier) return NextResponse.json({ error: "Fallback Quality Tier not found" }, { status: 404 });
    }

    const rule = await prisma.$transaction(async (tx) => {
      const created = await tx.costProtectionRule.create({
        data: {
          name, targetType, targetId: targetId || null, period, metric, threshold, action, fallbackTierId: fallbackTierId || null, isActive
        }
      });

      await tx.auditLog.create({
        data: adminAuditData(admin, "admin.cost_protection_rule_created", { ruleId: created.id, name })
      });

      return created;
    });

    return NextResponse.json({ rule }, { status: 201 });
  } catch (error: any) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "The cost protection rule could not be saved." }, { status: 500 });
  }
}
