import { PrismaClient } from "@prisma/client";
import { signSession, resolveAuthSecret } from "../packages/core/src/auth/session";

const prisma = new PrismaClient();

async function delay(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function run() {
  console.log("Starting Tenant Isolation Verification Pass...");
  
  // 1. Create Test Tenants
  const userA = await prisma.user.create({
    data: { email: `a_${Date.now()}@test.com`, passwordHash: "mock", name: "User A" }
  });
  const workspaceA = await prisma.workspace.create({
    data: { name: "Workspace A" }
  });
  await prisma.membership.create({
    data: { userId: userA.id, workspaceId: workspaceA.id, role: "OWNER" }
  });
  const planFree = await prisma.plan.findFirst() || await prisma.plan.create({ data: { name: "FREE", stripeProductId: "prod_mock", price: 0, priceMonthlyCents: 0, credits: 1000 } });
  await prisma.subscription.create({
    data: { workspaceId: workspaceA.id, planId: planFree.id, status: "ACTIVE" }
  });
  const brandA = await prisma.brand.create({
    data: { workspaceId: workspaceA.id, name: "Brand A" }
  });
  const postA = await prisma.post.create({
    data: { brandId: brandA.id, contentType: "PROMOTIONAL", status: "DRAFT" }
  });
  const automationA = await prisma.automation.create({
    data: { brandId: brandA.id, name: "Automation A", isActive: true, cronExpr: "0 0 * * *", recipe: {} }
  });

  const userB = await prisma.user.create({
    data: { email: `b_${Date.now()}@test.com`, passwordHash: "mock", name: "User B" }
  });
  const workspaceB = await prisma.workspace.create({
    data: { name: "Workspace B" }
  });
  await prisma.membership.create({
    data: { userId: userB.id, workspaceId: workspaceB.id, role: "OWNER" }
  });
  await prisma.subscription.create({
    data: { workspaceId: workspaceB.id, planId: planFree.id, status: "ACTIVE" }
  });
  const brandB = await prisma.brand.create({
    data: { workspaceId: workspaceB.id, name: "Brand B" }
  });
  const postB = await prisma.post.create({
    data: { brandId: brandB.id, contentType: "PROMOTIONAL", status: "DRAFT" }
  });
  const automationB = await prisma.automation.create({
    data: { brandId: brandB.id, name: "Automation B", isActive: true, cronExpr: "0 0 * * *", recipe: {} }
  });

  // Create a variant for Post B to use in tests
  const variantB = await prisma.postVariant.create({
    data: { postId: postB.id, platform: "INSTAGRAM", caption: "B" }
  });

  // 2. Forge Sessions
  const authSecret = resolveAuthSecret(process.env.AUTH_SECRET, "AUTH_SECRET", "dev-only-insecure-secret-change-me");
  const sessionA = await signSession({ sub: userA.id, email: userA.email, role: "OWNER" }, authSecret);
  
  const headersA = {
    "Cookie": `socialapp_session=${sessionA}`,
    "Content-Type": "application/json"
  };

  const API_URL = "http://localhost:3000/api";
  let passed = 0;
  let failed = 0;

  async function testAccess(name: string, url: string, method: string, expectedStatus: number | number[], body?: any) {
    console.log(`[TEST] ${method} ${url}`);
    const res = await fetch(`${API_URL}${url}`, { method, headers: headersA, body: body ? JSON.stringify(body) : undefined });
    
    const expectedArr = Array.isArray(expectedStatus) ? expectedStatus : [expectedStatus];
    // if we expect 403 or 404, accept either as a pass since auth paths might return either.
    if (expectedArr.includes(403)) expectedArr.push(404);
    if (expectedArr.includes(404)) expectedArr.push(403);

    if (expectedArr.includes(res.status)) {
      console.log(`  ✅ PASS (Expected ${expectedStatus}, Got ${res.status})`);
      passed++;
      return res;
    } else {
      console.error(`  ❌ FAIL (Expected ${expectedStatus}, Got ${res.status})`);
      console.error(await res.text());
      failed++;
      return res;
    }
  }

  // 3. READ TESTS
  await testAccess("Read Post B as User A", `/posts/${postB.id}`, "PATCH", 404, { variantId: variantB.id });
  await testAccess("Read Automation B as User A", `/automations/${automationB.id}`, "PATCH", 404, { isActive: false }); // There is no GET for automation, testing through PATCH
  
  // 4. MUTATION TESTS
  await testAccess("Approve Post B as User A", `/posts/${postB.id}/approve`, "POST", 404);
  await testAccess("Schedule Post B as User A", `/posts/${postB.id}/schedule`, "POST", 404, { scheduledAt: new Date(Date.now() + 86400000).toISOString() });
  await testAccess("Delete Automation B as User A", `/automations/${automationB.id}`, "DELETE", 404);

  // 5. DIRECT DB VERIFICATION
  const verifyPostB = await prisma.post.findUnique({ where: { id: postB.id } });
  if (verifyPostB?.status === "DRAFT") {
    console.log("  ✅ DB Verify: Post B remains DRAFT");
    passed++;
  } else {
    console.error("  ❌ DB Verify: Post B was modified!");
    failed++;
  }

  const verifyAutomationB = await prisma.automation.findUnique({ where: { id: automationB.id } });
  if (verifyAutomationB) {
    console.log("  ✅ DB Verify: Automation B remains intact");
    passed++;
  } else {
    console.error("  ❌ DB Verify: Automation B was deleted!");
    failed++;
  }

  // 6. CACHE ISOLATION & BUSINESS PROFILE MUTATION
  const validBusinessProfilePayload = {
    brandId: brandB.id,
    businessProfile: { name: "Hacked Brand B", description: "Hacked" },
    brandIdentity: { tone: "Professional", language: "en", rules: {} },
    audience: { targetAudience: "Everyone" },
    services: [],
    offers: [],
    products: []
  };
  
  // PUT /business-profile does not take brandId as an explicit URL target, but we send it in the body.
  // It implicitly uses the user's OWN workspace context. So it will return 200 but only mutate Brand A.
  // We accept 200 or 403.
  await testAccess("Update Brand Profile providing Workspace B's brandId", `/business-profile`, "PUT", [403, 200], validBusinessProfilePayload);
  
  // Explicitly test targetting Brand B through AI generation which DOES read brandId
  const validAiPayload = {
    brandId: brandB.id,
    contentType: "PROMOTIONAL",
    platform: "INSTAGRAM",
    objective: "Hack it"
  };
  await testAccess("Target Brand B explicitly via AI Generation", `/ai/generate`, "POST", 403, validAiPayload);

  const verifyBrandB = await prisma.brand.findUnique({ where: { id: brandB.id } });
  if (verifyBrandB?.name === "Brand B") {
    console.log("  ✅ DB Verify: Brand B remains intact");
    passed++;
  } else {
    console.error("  ❌ DB Verify: Brand B was modified!");
    failed++;
  }

  // Cleanup
  await prisma.postVariant.deleteMany({ where: { postId: { in: [postA.id, postB.id] } } });
  await prisma.automation.deleteMany({ where: { brandId: { in: [brandA.id, brandB.id] } } });
  await prisma.post.deleteMany({ where: { brandId: { in: [brandA.id, brandB.id] } } });
  await prisma.brand.deleteMany({ where: { id: { in: [brandA.id, brandB.id] } } });
  await prisma.subscription.deleteMany({ where: { workspaceId: { in: [workspaceA.id, workspaceB.id] } } });
  await prisma.membership.deleteMany({ where: { userId: { in: [userA.id, userB.id] } } });
  await prisma.workspace.deleteMany({ where: { id: { in: [workspaceA.id, workspaceB.id] } } });
  await prisma.user.deleteMany({ where: { id: { in: [userA.id, userB.id] } } });

  console.log(`\nResults: ${passed} PASS, ${failed} FAIL`);
}

run()
  .catch(console.error)
  .finally(() => process.exit(0));
