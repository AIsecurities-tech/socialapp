import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

async function migrate() {
  console.log("Starting Phase 2A Data Migration (Backfill)...")

  // 1. Seed Capabilities
  console.log("Seeding Capabilities...")
  const capabilities = [
    { key: "text_generation", description: "Generates text content" },
    { key: "image_generation", description: "Generates images" },
    { key: "hashtag_generation", description: "Generates hashtags" }
  ]
  for (const cap of capabilities) {
    await prisma.capability.upsert({
      where: { key: cap.key },
      update: {},
      create: cap
    })
  }
  const textCap = await prisma.capability.findUniqueOrThrow({ where: { key: "text_generation" } })
  const imageCap = await prisma.capability.findUniqueOrThrow({ where: { key: "image_generation" } })
  const tagCap = await prisma.capability.findUniqueOrThrow({ where: { key: "hashtag_generation" } })

  // 2. Seed Features
  console.log("Seeding Features...")
  const features = [
    { key: "marketing.post.create", desc: "Create generic social post" },
    { key: "marketing.festival.create", desc: "Create festival post" },
    { key: "marketing.product_showcase.create", desc: "Create product showcase" }
  ]
  
  for (const f of features) {
    const feature = await prisma.feature.upsert({
      where: { key: f.key },
      update: {},
      create: { key: f.key, description: f.desc }
    })
    
    // Link capabilities
    const needed = [textCap.id, tagCap.id]
    if (f.key !== "marketing.post.create") needed.push(imageCap.id) // Festivals/Products need images

    for (const capId of needed) {
      await prisma.featureCapability.upsert({
        where: { featureId_capabilityId: { featureId: feature.id, capabilityId: capId } },
        update: {},
        create: { featureId: feature.id, capabilityId: capId }
      })
    }
  }

  // 3. Seed Entitlements
  console.log("Seeding Entitlements...")
  const textEnt = await prisma.entitlement.upsert({
    where: { key: "ai.text" },
    update: {},
    create: { key: "ai.text", description: "Text Generation Quota" }
  })
  const imageEnt = await prisma.entitlement.upsert({
    where: { key: "ai.image" },
    update: {},
    create: { key: "ai.image", description: "Image Generation Quota" }
  })

  // 4. Map Legacy Plan Limits to PlanEntitlement
  console.log("Mapping Plan limits...")
  const plans = await prisma.plan.findMany()
  for (const plan of plans) {
    // textGenLimit
    await prisma.planEntitlement.upsert({
      where: { planId_entitlementId: { planId: plan.id, entitlementId: textEnt.id } },
      update: { limit: plan.textGenLimit },
      create: { planId: plan.id, entitlementId: textEnt.id, limit: plan.textGenLimit }
    })
    // imageGenLimit
    await prisma.planEntitlement.upsert({
      where: { planId_entitlementId: { planId: plan.id, entitlementId: imageEnt.id } },
      update: { limit: plan.imageGenLimit },
      create: { planId: plan.id, entitlementId: imageEnt.id, limit: plan.imageGenLimit }
    })
  }

  // 5. Map Legacy AIRoutingRules -> QualityTiers -> RoutingPolicies
  console.log("Mapping legacy routing rules...")
  const economy = await prisma.qualityTier.upsert({
    where: { name: "ECONOMY" }, update: {}, create: { name: "ECONOMY" }
  })
  const standard = await prisma.qualityTier.upsert({
    where: { name: "STANDARD" }, update: {}, create: { name: "STANDARD" }
  })
  const premium = await prisma.qualityTier.upsert({
    where: { name: "PREMIUM" }, update: {}, create: { name: "PREMIUM" }
  })

  const legacyRules = await prisma.aIRoutingRule.findMany({ include: { primary: true }})
  
  for (const rule of legacyRules) {
    let tierId = standard.id
    if (rule.planId) {
      const p = plans.find(p => p.id === rule.planId)
      if (p?.name.toLowerCase().includes("pro") || p?.name.toLowerCase().includes("premium")) tierId = premium.id
      if (p?.name.toLowerCase().includes("free")) tierId = economy.id
    }

    const featureKey = rule.operation === "TEXT_GENERATION" ? "marketing.post.create" : "marketing.festival.create"

    if (!rule.primaryId) {
      console.warn(`Skipping legacy rule ${rule.id} (no primaryId)`)
      continue
    }

    // Verify model exists
    const modelExists = await prisma.aIModel.findUnique({ where: { id: rule.primaryId } })
    if (!modelExists) {
      console.warn(`Skipping legacy rule ${rule.id} (primary model ${rule.primaryId} missing)`)
      continue
    }

    let fallbackId = rule.fallback1Id
    if (fallbackId) {
       const fallbackExists = await prisma.aIModel.findUnique({ where: { id: fallbackId } })
       if (!fallbackExists) fallbackId = null
    }

    await prisma.routingPolicy.upsert({
      where: { qualityTierId_featureKey: { qualityTierId: tierId, featureKey } },
      update: { primaryModelId: rule.primaryId, fallbackModelId: fallbackId },
      create: {
        qualityTierId: tierId,
        featureKey: featureKey,
        primaryModelId: rule.primaryId,
        fallbackModelId: fallbackId
      }
    })
  }

  console.log("✅ Phase 2A Backfill Complete")
}

migrate()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
