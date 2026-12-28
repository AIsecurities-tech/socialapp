import { prisma } from "../"; // exports prisma instance from index.ts

async function migrate() {
  console.log("Starting Phase 2A Data Migration...");

  // 1. Create Base Entitlements
  const entitlementsToCreate = [
    { key: "ai.text", description: "Standard Text Generation" },
    { key: "ai.image", description: "Standard Image Generation" },
    { key: "ai.video", description: "Standard Video Generation" },
    { key: "ai.voice", description: "Standard Voice Generation" },
    { key: "marketing.festival", description: "Festival Campaign Generation" },
    { key: "marketing.showcase", description: "Product Showcase Generation" }
  ];

  for (const ent of entitlementsToCreate) {
    await prisma.entitlement.upsert({
      where: { key: ent.key },
      update: {},
      create: ent
    });
  }
  console.log("✅ Entitlements ensured");

  // 2. Map existing Plans to PlanEntitlements
  const plans = await prisma.plan.findMany();
  for (const plan of plans) {
    const limits = [
      { key: "ai.text", limit: plan.textGenLimit },
      { key: "ai.image", limit: plan.imageGenLimit },
      { key: "ai.video", limit: plan.videoGenLimit },
      { key: "ai.voice", limit: plan.voiceGenLimit },
      // Give them generous limits for the new features by default during migration
      { key: "marketing.festival", limit: plan.imageGenLimit },
      { key: "marketing.showcase", limit: plan.textGenLimit },
    ];

    for (const mapping of limits) {
      const ent = await prisma.entitlement.findUnique({ where: { key: mapping.key } });
      if (ent) {
        await prisma.planEntitlement.upsert({
          where: { planId_entitlementId: { planId: plan.id, entitlementId: ent.id } },
          update: { limit: mapping.limit },
          create: { planId: plan.id, entitlementId: ent.id, limit: mapping.limit }
        });
      }
    }
  }
  console.log("✅ Plan Entitlements mapped from legacy limits");

  // 3. Create Quality Tiers
  const tiers = ["ECONOMY", "STANDARD", "PREMIUM"];
  for (const tierName of tiers) {
    await prisma.qualityTier.upsert({
      where: { name: tierName },
      update: {},
      create: { name: tierName, description: `${tierName} AI capability tier` }
    });
  }
  console.log("✅ Quality Tiers ensured");

  // 4. Map existing legacy AIRoutingRules to new RoutingPolicy
  // For safety, we'll map TEXT_GENERATION -> "ai.text" and assign to STANDARD tier.
  const legacyRules = await prisma.aIRoutingRule.findMany({ include: { primary: true }});
  
  const standardTier = await prisma.qualityTier.findUnique({ where: { name: "STANDARD" } });
  
  if (standardTier && legacyRules.length > 0) {
    for (const rule of legacyRules) {
      // Create an AIModel for the primary provider if we haven't already. 
      // V1 routing rules just specified the provider. We have to create a logical model for it.
      let primaryModel = await prisma.aIModel.findFirst({
        where: { providerId: rule.primaryId, capability: rule.operation === "IMAGE_GENERATION" ? "IMAGE" : "TEXT" }
      });
      if (!primaryModel) {
        primaryModel = await prisma.aIModel.create({
          data: {
            providerId: rule.primaryId,
            name: `${rule.primary.name}-default-model`,
            capability: rule.operation === "IMAGE_GENERATION" ? "IMAGE" : "TEXT",
          }
        });
      }

      // featureKey translation
      let featureKey = "ai.text";
      if (rule.operation === "IMAGE_GENERATION") featureKey = "ai.image";
      if (rule.operation === "VIDEO_GENERATION") featureKey = "ai.video";

      // Insert RoutingPolicy
      await prisma.routingPolicy.upsert({
        where: { qualityTierId_featureKey: { qualityTierId: standardTier.id, featureKey } },
        update: { primaryModelId: primaryModel.id },
        create: {
          qualityTierId: standardTier.id,
          featureKey,
          primaryModelId: primaryModel.id,
        }
      });
    }
    console.log("✅ Legacy AIRoutingRules mapped to new RoutingPolicy");
  }

  console.log("Phase 2A Data Migration Complete! 🎉");
}

migrate()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
