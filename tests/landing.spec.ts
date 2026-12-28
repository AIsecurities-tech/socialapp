import { test, expect } from "@playwright/test";

const REQUIRED_SECTIONS = [
  "overview",
  "features",
  "how-it-works",
  "ai-capabilities",
  "content-workflow",
  "integrations",
  "pricing",
  "festivals",
  "faq",
  "about",
  "contact",
  "book-demo",
];

const REQUIRED_QUICK_LINKS = [
  "Home",
  "Features",
  "How It Works",
  "Pricing",
  "About",
  "FAQ",
  "Contact",
  "Book Demo",
  "Login",
  "Sign Up",
];

test.describe("Landing — required sections (Section F)", () => {
  test("renders every required section", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    for (const id of REQUIRED_SECTIONS) {
      await expect(page.locator(`#${id}`), `section #${id}`).toHaveCount(1);
    }
    await expect(page.locator("footer")).toBeVisible();
    await expect(page.getByRole("region", { name: "Platform safeguards" })).toBeVisible();
  });

  test("exposes all ten quick links and no broken in-page anchors", async ({ page }) => {
    await page.goto("/");
    const quickLinks = page.getByRole("navigation", { name: "Quick links" }).getByRole("link");
    await expect(quickLinks).toHaveCount(REQUIRED_QUICK_LINKS.length);
    for (const label of REQUIRED_QUICK_LINKS) {
      await expect(
        page.getByRole("navigation", { name: "Quick links" }).getByRole("link", { name: label, exact: true })
      ).toHaveCount(1);
    }

    const broken = await page.evaluate(() =>
      [...new Set([...document.querySelectorAll('a[href^="#"]')].map((a) => a.getAttribute("href")!.slice(1)))]
        .filter((id) => id && id !== "main-content" && !document.getElementById(id))
    );
    expect(broken).toEqual([]);
  });

  test("keeps Login and Sign Up routes reachable", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("navigation", { name: "Quick links" }).getByRole("link", { name: "Sign Up", exact: true }).click();
    await expect(page).toHaveURL(/\/signup$/);
    await page.goto("/");
    await page.getByRole("navigation", { name: "Quick links" }).getByRole("link", { name: "Login", exact: true }).click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test("fits the viewport without horizontal page overflow", async ({ page }) => {
    await page.goto("/");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(overflow).toBe(false);
    await expect(page.getByRole("link", { name: "Skip to main content" })).toBeAttached();
  });

  test("states product positioning without fabricated affiliation", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(/Government Sponsored|National Portal|Authorized & Secure Platform/i)).toHaveCount(0);
    await expect(page.getByText("Server-held provider keys")).toBeVisible();
  });
});

test.describe("Landing — Contact Us and Book Demo (Section F items 13–14)", () => {
  test("accepts a valid contact submission", async ({ page }) => {
    await page.goto("/");
    const contact = page.locator("#contact");
    await contact.getByLabel("Full name").fill("Playwright Contact");
    await contact.getByLabel("Work email").fill(`contact_${Date.now()}@example.com`);
    await contact.getByLabel("How can we help?").fill("We publish weekly and want consistent brand tone across channels.");
    await contact.getByRole("button", { name: "Send message" }).click();
    await expect(contact.getByRole("status")).toContainText(/Message received/i);
  });

  test("accepts a valid demo request", async ({ page }) => {
    await page.goto("/");
    const demo = page.locator("#book-demo");
    await demo.getByLabel("Full name").fill("Playwright Demo");
    await demo.getByLabel("Work email").fill(`demo_${Date.now()}@example.com`);
    await demo.getByRole("button", { name: "Request demo" }).click();
    await expect(demo.getByRole("status")).toContainText(/Demo request received/i);
  });

  test("rejects invalid input with field-level errors and no success state", async ({ request }) => {
    const response = await request.post("/api/contact", {
      data: { type: "CONTACT", name: "A", email: "not-an-email", message: "hi" },
    });
    expect(response.status()).toBe(400);
    const body = await response.json();
    expect(body.fields).toHaveProperty("email");
    expect(body.fields).toHaveProperty("message");
    expect(body.ok).toBeUndefined();
  });

  test("rejects unexpected fields", async ({ request }) => {
    const response = await request.post("/api/contact", {
      data: {
        type: "CONTACT",
        name: "Alex Morgan",
        email: "alex@example.com",
        message: "A sufficiently long message body.",
        isAdmin: true,
      },
    });
    expect(response.status()).toBe(400);
  });
});

test.describe("Landing — SEO and health (Phase 0/1)", () => {
  test("serves robots.txt and sitemap.xml", async ({ request }) => {
    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    expect(await robots.text()).toMatch(/Sitemap:/i);

    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    expect(await sitemap.text()).toContain("<urlset");
  });

  test("reports dependency health", async ({ request }) => {
    const response = await request.get("/api/health");
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.status).toBe("ok");
    expect(body.checks.database).toBe("ok");
  });
});
