import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export interface CostProtectionResult {
  action: "ALLOW" | "WARN" | "BLOCK" | "DOWNGRADE_TIER";
  fallbackTierId?: string;
  reason?: string;
}

export class CostProtectionService {
  /**
   * Evaluates cost protection rules before attempting an AI generation.
   * If a limit is breached, it enforces explicit rules like BLOCK or DOWNGRADE_TIER.
   */
  static async evaluateCostProtection(
    workspaceId: string,
    planId: string,
    estimatedCost: number
  ): Promise<CostProtectionResult> {
    
    // Fetch active rules that apply to this execution context.
    const activeRules = await prisma.costProtectionRule.findMany({
      where: {
        isActive: true,
        OR: [
          { targetType: "GLOBAL" },
          { targetType: "PLAN", targetId: planId },
          { targetType: "WORKSPACE", targetId: workspaceId }
        ]
      }
    });

    if (activeRules.length === 0) {
      return { action: "ALLOW" };
    }

    // For Phase 2D MVP, we simulate the aggregation logic based on existing AIGenerationRecords.
    // We calculate the current month's cost.
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    // Summing actual cost from existing records for this workspace
    const aggregate = await prisma.aIGenerationRecord.aggregate({
      where: {
        workspaceId,
        createdAt: { gte: startOfMonth }
      },
      _sum: { actualProviderCost: true }
    });

    const currentMonthlyCost = Number(aggregate._sum.actualProviderCost || 0) + estimatedCost;

    let finalAction: CostProtectionResult = { action: "ALLOW" };
    // Process rules strictly (BLOCK overrides DOWNGRADE, DOWNGRADE overrides WARN/ALLOW)
    
    for (const rule of activeRules) {
      let limitExceeded = false;
      
      // In a real system, we'd also aggregate Daily or Margin. For MVP we check COST vs Monthly.
      if (rule.metric === "COST" && rule.period === "MONTHLY") {
         if (currentMonthlyCost > rule.threshold.toNumber()) {
            limitExceeded = true;
         }
      }

      if (limitExceeded) {
        if (rule.action === "BLOCK") {
          return { action: "BLOCK", reason: `Cost limit exceeded rule: ${rule.name}` };
        } else if (rule.action === "DOWNGRADE_TIER" && finalAction.action !== "BLOCK") {
          finalAction = { action: "DOWNGRADE_TIER", fallbackTierId: rule.fallbackTierId || undefined, reason: `Downgrade triggered by rule: ${rule.name}` };
        } else if (rule.action === "WARN" && finalAction.action === "ALLOW") {
          finalAction = { action: "WARN", reason: `Cost warning: ${rule.name}` };
        } else if (rule.action === "ALERT" && finalAction.action === "ALLOW") { // Keep legacy ALERT mapping to WARN
          finalAction = { action: "WARN", reason: `Cost alert: ${rule.name}` };
        }
      }
    }

    return finalAction;
  }
}
