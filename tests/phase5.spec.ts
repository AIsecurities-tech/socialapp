import { test, expect } from "@playwright/test";

test.describe("Creative generation integrity", () => {
  test("requires authentication before creating an image job", async ({ request }) => {
    const response = await request.post("/api/ai/images/generate", {
      data: {
        template: "product",
        ratio: "1:1",
        prompt: "A ceramic cup in controlled studio light",
      },
    });
    expect(response.status()).toBe(401);
    await expect(response.json()).resolves.toMatchObject({ code: "AUTH_REQUIRED" });
  });

  test("does not expose the previous stock-image simulation", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('img[src*="images.unsplash.com/photo-1611162617474"]')).toHaveCount(0);
    await expect(page.getByText(/No placeholder output is substituted/i)).toBeVisible();
  });
});
