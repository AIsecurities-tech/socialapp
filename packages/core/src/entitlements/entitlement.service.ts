import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export class EntitlementService {
  /**
   * Checks if a workspace has access to a specific feature, considering overrides and plan limits.
   */
  static async validateAccess(workspaceId: string, featureKey: string): Promise<{
    allowed: boolean;
    reason?: string;
  }> {
    // 1. Fetch workspace and its plan
    const workspace = await prisma.workspace.findUnique({
      where: { id: workspaceId },
      include: { subscription: true }
    });

    if (!workspace) {
      return { allowed: false, reason: "Workspace not found" };
    }

    if (!workspace.subscription || !workspace.subscription.planId) {
      return { allowed: false, reason: "Workspace has no active plan" };
    }

    // 2. Fetch the requested Feature
    const feature = await prisma.feature.findUnique({
      where: { key: featureKey }
    });

    if (!feature || !feature.isActive) {
      return { allowed: false, reason: `Feature ${featureKey} does not exist or is inactive` };
    }

    // 3. Find if the plan entitles this feature
    const requiredCapabilities = await prisma.featureCapability.findMany({
      where: { featureId: feature.id },
      include: { capability: true }
    });

    if (requiredCapabilities.length === 0) {
      return { allowed: true };
    }

    for (const reqCap of requiredCapabilities) {
      let entKey = null;
      if (reqCap.capability.key === "text_generation") entKey = "ai.text";
      if (reqCap.capability.key === "image_generation") entKey = "ai.image";
      
      if (entKey) {
        const entitlement = await prisma.entitlement.findUnique({ where: { key: entKey } });
        if (entitlement) {
          const planEnt = await prisma.planEntitlement.findUnique({
            where: { planId_entitlementId: { planId: workspace.subscription.planId, entitlementId: entitlement.id } }
          });
          
          // Simplified boolean entitlement logic for Phase 2A MVP
          // In actual system, limit would be checked against actual usage sum in CreditTransaction
          if (!planEnt || (planEnt.limit !== null && planEnt.limit <= 0)) {
             return { allowed: false, reason: `Insufficient quota for ${reqCap.capability.key}` };
          }
        }
      }
    }

    return { allowed: true };
  }
}
