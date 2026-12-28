import { test, expect } from "@playwright/test";

test.describe("Calendar tenant boundary", () => {
  test("does not return posts without an authenticated membership", async ({ request }) => {
    const response = await request.get("/api/posts?brandId=forged-brand");
    expect(response.status()).toBe(401);
    await expect(response.json()).resolves.toMatchObject({ code: "AUTH_REQUIRED" });
  });

  test("protects every post state transition at route level", async ({ request }) => {
    for (const action of ["approve", "reject", "schedule", "publish"]) {
      const response = await request.post(`/api/posts/forged-post/${action}`, {
        data: action === "schedule" ? { scheduledAt: new Date(Date.now() + 86_400_000).toISOString() } : {},
      });
      expect(response.status(), action).toBe(401);
    }
  });

  test("redirects anonymous users before rendering calendar data", async ({ page }) => {
    await page.goto("/dashboard/calendar");
    await expect(page).toHaveURL(/\/login\?next=%2Fdashboard%2Fcalendar/);
    await expect(page.getByText(/Summer Collection|Founders Story|Promo Code Splash/i)).toHaveCount(0);
  });
});
