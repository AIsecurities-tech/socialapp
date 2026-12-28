import { test, expect } from "@playwright/test";
import { SignJWT } from "jose";

const CLIENT_SECRET = "client-test-secret-that-is-longer-than-thirty-two-characters";

test.describe("Admin panel boundary", () => {
  test("renders the distinct audited login surface without overflow", async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on("console", (message) => { if (message.type() === "error") consoleErrors.push(message.text()); });
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: "Administrator access" })).toBeVisible();
    await expect(page.getByLabel("Admin email")).toBeVisible();
    await expect(page.getByLabel("Password")).toBeVisible();
    await expect(page.getByText(/MFA is not yet enabled/i)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
    expect(consoleErrors).toEqual([]);
  });

  test("redirects the admin root to login without a session", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/login/);
  });

  test("rejects anonymous privileged API requests", async ({ request }) => {
    for (const endpoint of ["/api/providers", "/api/plans", "/api/users", "/api/integrations", "/api/usage", "/api/audit", "/api/theme"]) {
      const response = await request.get(endpoint);
      expect(response.status(), endpoint).toBe(401);
    }
  });

  test("cannot replay a client-signed token as an admin session", async ({ page }) => {
    const token = await new SignJWT({ email: "client@example.com", role: "OWNER" })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject("client-user-id")
      .setIssuedAt()
      .setExpirationTime("10m")
      .sign(new TextEncoder().encode(CLIENT_SECRET));

    await page.context().addCookies([
      { name: "socialapp_session", value: token, url: "http://127.0.0.1:4000", httpOnly: true, sameSite: "Lax" },
      { name: "socialapp_admin_session", value: token, url: "http://127.0.0.1:4000", httpOnly: true, sameSite: "Lax" },
    ]);
    const response = await page.request.get("/api/providers");
    expect(response.status()).toBe(403);
  });

  test("returns a generic error for malformed login input", async ({ request }) => {
    const response = await request.post("/api/auth/login", { data: { email: "not-an-email", password: "" } });
    expect(response.status()).toBe(400);
    await expect(response.json()).resolves.toMatchObject({ error: "Invalid credentials." });
  });
});
