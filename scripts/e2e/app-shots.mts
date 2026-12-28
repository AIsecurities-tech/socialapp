import { chromium, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";

const WEB = "http://localhost:3000";
const OUT = "redesign-check/app";
mkdirSync(OUT, { recursive: true });

const EMAIL = process.env.SEED_DEMO_EMAIL ?? "owner@bellavista.test";
const PASSWORD = process.env.SEED_DEMO_PASSWORD!;

async function settle(page: Page) {
  try { await page.waitForLoadState("networkidle", { timeout: 30000 }); } catch {}
  try { await page.locator('.animate-pulse').first().waitFor({ state: "hidden", timeout: 12000 }); } catch {}
  await page.waitForTimeout(800);
}

const browser = await chromium.launch();

for (const [label, width, height] of [["desktop", 1440, 900], ["mobile", 390, 844]] as const) {
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  const issues: string[] = [];
  page.on("pageerror", (e) => issues.push(`pageerror: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error" && !/DevTools|Fast Refresh/.test(m.text())) issues.push(`console: ${m.text().slice(0, 140)}`); });

  // ---- unauthenticated auth screens ----
  for (const route of ["/login", "/signup", "/forgot-password"]) {
    await page.goto(WEB + route, { waitUntil: "domcontentloaded", timeout: 90000 });
    await settle(page);
    const slug = route.replace(/\//g, "") || "root";
    await page.screenshot({ path: `${OUT}/${label}-auth-${slug}.png`, fullPage: true, animations: "disabled" });
    const ov = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    console.log(`${label} ${route}  overflow=${ov}px`);
  }

  // ---- sign in ----
  await page.goto(WEB + "/login", { waitUntil: "domcontentloaded", timeout: 90000 });
  await settle(page);
  await page.fill("#email", EMAIL);
  await page.fill("#password", PASSWORD);
  await Promise.all([page.waitForURL(/\/dashboard/, { timeout: 90000 }).catch(() => {}), page.click('button[type="submit"]')]);
  await settle(page);
  console.log(`${label} signed in -> ${page.url()}`);

  const ROUTES = [
    "/dashboard",
    "/dashboard/content",
    "/dashboard/create",
    "/dashboard/content/create",
    "/dashboard/calendar",
    "/dashboard/brand",
    "/dashboard/analytics",
    "/dashboard/billing",
    "/dashboard/settings",
    "/dashboard/social",
    "/dashboard/automation",
  ];
  for (const route of ROUTES) {
    await page.goto(WEB + route, { waitUntil: "domcontentloaded", timeout: 90000 });
    await settle(page);
    const slug = route.replace(/^\/dashboard\/?/, "").replace(/\//g, "-") || "home";
    // Measured before the screenshot: a fullPage capture temporarily resizes the
    // viewport, and reading scrollWidth afterwards reported a 50px overflow on
    // /dashboard/content/create that does not exist at the real viewport size.
    const ov = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (ov > 1) console.log(`  OVERFLOW ${route} = ${ov}px`);
    await page.screenshot({ path: `${OUT}/${label}-app-${slug}.png`, fullPage: true, animations: "disabled" });
  }

  if (issues.length) {
    console.log(`${label} issues:`);
    for (const i of [...new Set(issues)].slice(0, 10)) console.log(`   - ${i}`);
  } else {
    console.log(`${label}: no console/page errors`);
  }
  await ctx.close();
}
await browser.close();
console.log("done");