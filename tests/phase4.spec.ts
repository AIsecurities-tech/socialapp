import { test, expect } from "@playwright/test";

test.describe("Billing webhook boundary", () => {
  test("retires the duplicate legacy webhook endpoint", async ({ request }) => {
    const response = await request.post("/api/billing/webhook", { data: {} });
    expect(response.status()).toBe(410);
  });

  test("fails closed when Stripe webhook configuration is absent", async ({ request }) => {
    const response = await request.post("/api/webhooks/stripe", {
      data: {},
      headers: { "stripe-signature": "invalid" },
    });
    expect([400, 503]).toContain(response.status());
    expect(response.status()).not.toBe(200);
  });

  test("does not expose workspace billing data without a session", async ({ request }) => {
    const response = await request.get("/api/billing/summary");
    expect(response.status()).toBe(401);
    await expect(response.json()).resolves.toMatchObject({ code: "AUTH_REQUIRED" });
  });
});
