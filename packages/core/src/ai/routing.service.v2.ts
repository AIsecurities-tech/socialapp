import { PrismaClient } from "@prisma/client";
import { EntitlementService } from "../entitlements/entitlement.service";

const prisma = new PrismaClient();

export class RoutingServiceV2 {
  
  /**
   * Resolves the strict 11-step routing algorithm.
   */
  static async resolveRoute(workspaceId: string, featureKey: string): Promise<{
    primaryModelId: string | null;
    fallbackModelId: string | null;
    tierId: string | null;
    reason?: string;
  }> {
    
    // Step 1 & 2 & 3: Workspace isolation, Feature validation, Entitlement validation
    const entitlementResult = await EntitlementService.validateAccess(workspaceId, featureKey);
    if (!entitlementResult.allowed) {
      throw new Error(`Entitlement blocked: ${entitlementResult.reason}`);
    }

    // Step 4: Required Capability Validation
    const feature = await prisma.feature.findUniqueOrThrow({
      where: { key: featureKey },
      include: { capabilities: { include: { capability: true } } }
    });

    const requiredCaps = feature.capabilities.map(c => c.capability.id);

    // Step 5: Workspace AI Override
    const override = await prisma.workspaceAIOverride.findUnique({
      where: { workspaceId_featureKey: { workspaceId, featureKey } },
    });

    let targetModelId: string | null = null;
    let fallbackModelId: string | null = null;
    let tierId: string | null = null;

    if (override && override.modelId) {
      targetModelId = override.modelId;
    } else {
      // Step 6 & 7: Routing Policy & Quality Tier Lookup
      // Assuming STANDARD tier by default for MVP if not specified in request Context
      const standardTier = await prisma.qualityTier.findFirst({ where: { name: "STANDARD" }});
      if (standardTier) {
        tierId = standardTier.id;
        const policy = await prisma.routingPolicy.findUnique({
          where: { qualityTierId_featureKey: { qualityTierId: standardTier.id, featureKey } }
        });
        
        if (policy) {
           targetModelId = policy.primaryModelId;
           fallbackModelId = policy.fallbackModelId;
        }
      }
    }

    if (!targetModelId) {
       throw new Error(`Routing failed: No mapped model found for feature ${featureKey}`);
    }

    // Step 8: Capability Matrix Validation
    const modelCaps = await prisma.modelCapability.findMany({
      where: { modelId: targetModelId },
      include: { capability: true }
    });
    
    const modelCapIds = modelCaps.map(c => c.capability.id);
    const missingCaps = requiredCaps.filter(reqId => !modelCapIds.includes(reqId));

    if (missingCaps.length > 0) {
      throw new Error(`Capability mismatch: Model ${targetModelId} is missing capabilities [${missingCaps.join(",")}] required for feature ${featureKey}`);
    }

    // Step 9 & 10: Primary and Fallback resolved. (Step 11 Provider execution happens in Worker)
    return {
      primaryModelId: targetModelId,
      fallbackModelId: fallbackModelId,
      tierId
    };
  }
}
