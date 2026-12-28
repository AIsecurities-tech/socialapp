import { test, expect } from "@playwright/test";

const validRequest = {
  contentType: "PROMOTIONAL",
  platform: "INSTAGRAM",
  objective: "Announce a new product",
  tone: "friendly",
  language: "en",
};

test.describe("Caption generation integrity", () => {
  test("requires a real client session before queueing work", async ({ request }) => {
    const response = await request.post("/api/ai/generate", { data: validRequest });
    expect(response.status()).toBe(401);
    await expect(response.json()).resolves.toMatchObject({ code: "AUTH_REQUIRED" });
  });

  test("rejects caller-controlled workspace and plan identifiers", async ({ request }) => {
    const response = await request.post("/api/ai/generate", {
      data: { ...validRequest, workspaceId: "forged-workspace", planId: "forged-plan" },
    });
    expect(response.status()).toBe(400);
  });

  test("redirects anonymous users away from the creation workflow", async ({ page }) => {
    await page.goto("/dashboard/content/create");
    await expect(page).toHaveURL(/\/login\?next=%2Fdashboard%2Fcontent%2Fcreate/);
  });
});
