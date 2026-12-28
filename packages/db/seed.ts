import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? "admin@socialapp.app";
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD;
const DEMO_EMAIL = process.env.SEED_DEMO_EMAIL ?? "owner@bellavista.test";
const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD;

function assertStrong(label: string, value: string | undefined): string {
  if (!value || value.length < 12 || /change.?me|replace-with|password123/i.test(value)) {
    throw new Error(`${label} must be explicitly set to a strong value of at least 12 characters.`);
  }
  return value;
}

async function main() {
  const adminPassword = assertStrong("SEED_ADMIN_PASSWORD", ADMIN_PASSWORD);
  const demoPassword = assertStrong("SEED_DEMO_PASSWORD", DEMO_PASSWORD);

  // ---------------------------------------------------------------- plans ----
  const [free, starter, pro, premium] = await Promise.all([
    prisma.plan.upsert({
      where: { name: "FREE" },
      update: { priceMonthlyCents: 0, isActive: false },
      create: { name: "FREE", isActive: false, priceMonthlyCents: 0, credits: 50, textGenLimit: 20, imageGenLimit: 5, videoGenLimit: 0, voiceGenLimit: 0, maxPlatforms: 1, maxBrands: 1, maxUsers: 1, storageMb: 100 },
    }),
    prisma.plan.upsert({
      where: { name: "STARTER" },
      update: { priceMonthlyCents: 199900, priceMonthlyUsdCents: 2900 },
      create: { name: "STARTER", priceMonthlyCents: 199900, priceMonthlyUsdCents: 2900, credits: 200, textGenLimit: 60, imageGenLimit: 20, videoGenLimit: 0, voiceGenLimit: 0, maxPlatforms: 3, maxBrands: 1, maxUsers: 2, storageMb: 1024 },
    }),
    prisma.plan.upsert({
      where: { name: "PRO" },
      update: { priceMonthlyCents: 399900, priceMonthlyUsdCents: 5900 },
      create: { name: "PRO", priceMonthlyCents: 399900, priceMonthlyUsdCents: 5900, credits: 800, textGenLimit: 300, imageGenLimit: 100, videoGenLimit: 20, voiceGenLimit: 20, maxPlatforms: 7, maxBrands: 3, maxUsers: 5, storageMb: 5120, automationEnabled: true },
    }),
    prisma.plan.upsert({
      where: { name: "PREMIUM" },
      update: { priceMonthlyCents: 599900, priceMonthlyUsdCents: 8900 },
      create: { name: "PREMIUM", priceMonthlyCents: 599900, priceMonthlyUsdCents: 8900, credits: 3000, textGenLimit: 1000, imageGenLimit: 400, videoGenLimit: 100, voiceGenLimit: 100, maxPlatforms: 7, maxBrands: 10, maxUsers: 20, storageMb: 20480, automationEnabled: true, advancedAiEnabled: true },
    }),
  ]);

  // ------------------------------------------------------------ providers ----
  // Mock exists as a record but is inactive: it must never serve a real request.
  await prisma.aIProvider.upsert({
    where: { name: "Mock" },
    update: { isActive: false },
    create: { name: "Mock", capabilities: ["TEXT", "VISION", "IMAGE", "VIDEO", "VOICE"], priority: 999, costPerUnit: 0, isActive: false },
  });
  const openai = await prisma.aIProvider.upsert({
    where: { name: "OpenAI" },
    update: { apiKeyEnvVar: "OPENAI_API_KEY", capabilities: ["TEXT", "VISION", "IMAGE"], isActive: true },
    create: { name: "OpenAI", apiKeyEnvVar: "OPENAI_API_KEY", capabilities: ["TEXT", "VISION", "IMAGE"], priority: 10, costPerUnit: 0.000005 },
  });
  const anthropic = await prisma.aIProvider.upsert({
    where: { name: "Anthropic" },
    update: { apiKeyEnvVar: "ANTHROPIC_API_KEY", capabilities: ["TEXT", "VISION"], isActive: true },
    create: { name: "Anthropic", apiKeyEnvVar: "ANTHROPIC_API_KEY", capabilities: ["TEXT", "VISION"], priority: 20, costPerUnit: 0.000006 },
  });
  const replicate = await prisma.aIProvider.upsert({
    where: { name: "Replicate" },
    update: { apiKeyEnvVar: "REPLICATE_API_TOKEN", capabilities: ["IMAGE", "VIDEO"], isActive: true },
    create: { name: "Replicate", apiKeyEnvVar: "REPLICATE_API_TOKEN", capabilities: ["IMAGE", "VIDEO"], priority: 10, costPerUnit: 0.04 },
  });
  const groq = await prisma.aIProvider.upsert({
    where: { name: "Groq" },
    update: { apiKeyEnvVar: "GROQ_API_KEY", capabilities: ["TEXT"], isActive: true },
    create: { name: "Groq", apiKeyEnvVar: "GROQ_API_KEY", capabilities: ["TEXT"], priority: 5, costPerUnit: 0.000001 },
  });
  const pexels = await prisma.aIProvider.upsert({
    where: { name: "Pexels" },
    update: { apiKeyEnvVar: "PEXELS_API_KEY", capabilities: ["IMAGE"], isActive: true },
    create: { name: "Pexels", apiKeyEnvVar: "PEXELS_API_KEY", capabilities: ["IMAGE"], priority: 5, costPerUnit: 0.000001 },
  });
  const azure = await prisma.aIProvider.upsert({
    where: { name: "AzureOpenAI" },
    update: { apiKeyEnvVar: "AZURE_OPENAI_API_KEY", capabilities: ["TEXT", "VISION", "IMAGE"], isActive: true },
    create: { name: "AzureOpenAI", apiKeyEnvVar: "AZURE_OPENAI_API_KEY", capabilities: ["TEXT", "VISION", "IMAGE"], priority: 15, costPerUnit: 0.000005 },
  });
  const blackForestLabs = await prisma.aIProvider.upsert({
    where: { name: "BlackForestLabs" },
    update: { apiKeyEnvVar: "AZURE_OPENAI_API_KEY", capabilities: ["IMAGE"], isActive: true },
    create: { name: "BlackForestLabs", apiKeyEnvVar: "AZURE_OPENAI_API_KEY", capabilities: ["IMAGE"], priority: 20, costPerUnit: 0.03 },
  });

  for (const plan of [free, starter, pro, premium]) {
    await prisma.aIRoutingRule.upsert({
      where: { planId_operation: { planId: plan.id, operation: "TEXT_GENERATION" } },
      update: { primaryId: groq.id, fallback1Id: azure.id, fallback2Id: openai.id },
      create: { planId: plan.id, operation: "TEXT_GENERATION", primaryId: groq.id, fallback1Id: azure.id },
    });
    await prisma.aIRoutingRule.upsert({
      where: { planId_operation: { planId: plan.id, operation: "IMAGE_GENERATION" } },
      update: { primaryId: azure.id, fallback1Id: openai.id, fallback2Id: null },
      create: { planId: plan.id, operation: "IMAGE_GENERATION", primaryId: azure.id, fallback1Id: openai.id },
    });
  }

  // ---------------------------------------- integration credentials (seed from env) ----
  const ALL_KEYS = [
    "OPENAI_API_KEY", "ANTHROPIC_API_KEY", "REPLICATE_API_TOKEN", "GROQ_API_KEY",
    "PEXELS_API_KEY", "AZURE_OPENAI_API_KEY", "AZURE_OPENAI_ENDPOINT",
    "GCP_VERTEX_AI_PROJECT_ID", "GCP_VERTEX_AI_LOCATION"
  ];
  for (const envKey of ALL_KEYS) {
    const envVal = process.env[envKey];
    if (envVal) {
      await prisma.integrationCredential.upsert({
        where: { key: envKey },
        update: { value: envVal, label: envKey.replace(/_/g, " "), category: "AI_PROVIDER" },
        create: { key: envKey, value: envVal, label: envKey.replace(/_/g, " "), category: "AI_PROVIDER" },
      });
    }
  }

  // ------------------------------------------------- demo client accounts ----
  // Every demo user has a real password hash so the client app is signable-in.
  const demoBusinesses = [
    { email: DEMO_EMAIL, name: "Bellavista Trattoria", industry: "Restaurant", location: "Austin, TX", description: "Family-run Italian trattoria known for wood-fired pizza and weekend specials.", tone: "warm", plan: starter },
    { email: "owner@ironcore.test", name: "IronCore Fitness", industry: "Gym", location: "Denver, CO", description: "Strength-training gym for busy professionals, small group classes.", tone: "bold", plan: starter },
    { email: "owner@luxeandco.test", name: "Luxe & Co Salon", industry: "Salon", location: "Miami, FL", description: "Boutique hair and beauty salon specializing in color correction.", tone: "playful", plan: pro },
    { email: "owner@harborview.test", name: "Harborview Realty", industry: "Real Estate", location: "Seattle, WA", description: "Boutique real estate agency focused on first-time buyers.", tone: "professional", plan: starter },
    { email: "owner@northside.test", name: "Northside Mercantile", industry: "Retail", location: "Chicago, IL", description: "Independent home goods and gift shop.", tone: "friendly", plan: starter },
  ];

  const passwordHash = await bcrypt.hash(demoPassword, 12);

  for (const business of demoBusinesses) {
    const user = await prisma.user.upsert({
      where: { email: business.email },
      update: { passwordHash, name: business.name, isDisabled: false, mustResetPassword: false },
      create: { email: business.email, passwordHash, name: business.name },
    });

    // Idempotent: reuse this owner's existing workspace instead of creating a
    // duplicate on every seed run.
    const existingMembership = await prisma.membership.findFirst({
      where: { userId: user.id },
      include: { workspace: { include: { brands: true, subscription: true } } },
    });

    const workspace = existingMembership?.workspace
      ?? (await prisma.workspace.create({
        data: { name: business.name, memberships: { create: { userId: user.id, role: "OWNER" } } },
        include: { brands: true, subscription: true },
      }));

    await prisma.subscription.upsert({
      where: { workspaceId: workspace.id },
      update: { planId: business.plan.id, status: "ACTIVE" },
      create: { workspaceId: workspace.id, planId: business.plan.id, status: "ACTIVE" },
    });

    const grantReason = "Seed grant";
    const alreadyGranted = await prisma.creditTransaction.findFirst({
      where: { workspaceId: workspace.id, reason: grantReason },
    });
    if (!alreadyGranted) {
      await prisma.creditTransaction.create({
        data: { workspaceId: workspace.id, amount: business.plan.credits, reason: grantReason, balanceAfter: business.plan.credits },
      });
    }

    const brand = workspace.brands?.[0]
      ?? (await prisma.brand.create({
        data: {
          workspaceId: workspace.id,
          name: business.name,
          industry: business.industry,
          location: business.location,
          description: business.description,
          tone: business.tone,
          targetAudience: "Local customers within a short drive",
          ctaStyle: "Clear and inviting",
          language: "en",
          knowledge: { create: { wordsToUse: ["local", "family"], wordsToAvoid: ["cheap"] } },
          socialAccounts: {
            create: [
              { platform: "INSTAGRAM", status: "DISCONNECTED" },
              { platform: "FACEBOOK", status: "DISCONNECTED" },
            ],
          },
        },
      }));

    // Seed a small, honest content set: drafts and review items only. Nothing
    // is marked PUBLISHED, because no real platform publish has occurred.
    const existingPosts = await prisma.post.count({ where: { brandId: brand.id } });
    if (existingPosts === 0) {
      await prisma.post.create({
        data: {
          brandId: brand.id,
          contentType: "PROMOTIONAL",
          status: "REVIEW",
          variants: { create: [{ platform: "INSTAGRAM", caption: `Come visit ${business.name} this week.`, hashtags: ["#local", "#shopsmall"], language: "en", isSelected: true }] },
        },
      });
      await prisma.post.create({
        data: {
          brandId: brand.id,
          contentType: "EDUCATIONAL",
          status: "DRAFT",
          variants: { create: [{ platform: "FACEBOOK", caption: `Here is what makes ${business.name} different.`, hashtags: ["#didyouknow"], language: "en" }] },
        },
      });
      await prisma.post.create({
        data: {
          brandId: brand.id,
          contentType: "ANNOUNCEMENT",
          status: "APPROVED",
          variants: { create: [{ platform: "INSTAGRAM", caption: `New hours at ${business.name} starting Monday.`, hashtags: ["#announcement"], language: "en", isSelected: true }] },
        },
      });
    }
  }

  // ------------------------------------------------- content templates ------
  if ((await prisma.contentTemplate.count()) === 0) {
    await prisma.contentTemplate.createMany({
      data: [
        { category: "Restaurant", name: "Weekend Special", contentType: "PROMOTIONAL", promptBody: "Announce this weekend's special dish.", hashtags: ["#weekendspecial"], platform: "INSTAGRAM" },
        { category: "Gym", name: "Class Reminder", contentType: "ANNOUNCEMENT", promptBody: "Remind members about tomorrow's group class.", hashtags: ["#fitfam"], platform: "INSTAGRAM" },
        { category: "Salon", name: "Before/After", contentType: "PRODUCT", promptBody: "Highlight a recent colour transformation.", hashtags: ["#transformation"], platform: "INSTAGRAM" },
        { category: "Real Estate", name: "New Listing", contentType: "PRODUCT", promptBody: "Introduce a new property listing.", hashtags: ["#newlisting"], platform: "FACEBOOK" },
        { category: "Retail", name: "New Arrival", contentType: "PRODUCT", promptBody: "Showcase a new product arrival.", hashtags: ["#newarrival"], platform: "INSTAGRAM" },
      ],
    });
  }

  // ------------------------------------------------------- super admin ------
  const adminPasswordHash = await bcrypt.hash(adminPassword, 12);
  await prisma.adminUser.upsert({
    where: { email: ADMIN_EMAIL },
    update: { passwordHash: adminPasswordHash, role: "SUPER_ADMIN", isDisabled: false },
    create: { email: ADMIN_EMAIL, passwordHash: adminPasswordHash, name: "Super Admin", role: "SUPER_ADMIN" },
  });

  // --------------------------------------------------- feature flag rows ----
  // Flags that gate *customer* capabilities must exist before an administrator
  // ever opens the admin panel. apps/admin/src/lib/platform-registry.ts creates
  // the full catalogue lazily on first read, which left a fresh deployment in a
  // state where image generation, bulk generation and automation were rejected
  // with FEATURE_DISABLED: isFeatureEnabled() correctly falls back to `false`
  // for a row that does not exist, so the capability was silently unavailable
  // until someone visited the flags screen.
  //
  // The registry remains the catalogue source of truth; this only pre-creates
  // the customer-facing subset at its documented default. skipDuplicates keeps
  // any operator change already in the database untouched.
  await prisma.featureFlag.createMany({
    data: [
      {
        key: "client.automation",
        description: "Lets client workspaces create scheduled automations, subject to their plan.",
        isEnabled: true,
        workspaceIds: [],
      },
      {
        key: "client.bulk_generation",
        description: "Enables the Create My Month autopilot that queues a batch of posts.",
        isEnabled: true,
        workspaceIds: [],
      },
      {
        key: "client.image_generation",
        description: "Enables the Visual Content module.",
        isEnabled: true,
        workspaceIds: [],
      },
      {
        key: "client.self_serve_signup",
        description: "Allows new workspaces to be created from the public signup form.",
        isEnabled: true,
        workspaceIds: [],
      },
      {
        key: "client.direct_publishing",
        description: "Master switch for publishing straight to a connected social account.",
        isEnabled: false,
        workspaceIds: [],
      },
    ],
    skipDuplicates: true,
  });

  // ------------------------------------------------------- active theme -----
  await prisma.themeSetting.upsert({
    where: { id: "active" },
    update: {},
    create: {
      id: "active",
      colorPrimary: "#2D3079",
      colorAccent: "#D97706",
      colorSurface: "#F8FAFC",
      colorSurfaceDk: "#11132F",
      colorInk: "#17182E",
      colorInkDk: "#F8FAFC",
      fontDisplay: "Sora",
      fontBody: "Inter",
      radiusPx: 12,
      siteName: "SocialApp",
      tagline: "Brand-aware content, reviewed by you.",
    },
  });

  console.log("Seed complete.");
  console.log(`  Admin  → ${ADMIN_EMAIL}`);
  console.log(`  Client → ${DEMO_EMAIL}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
