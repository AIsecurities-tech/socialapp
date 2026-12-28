import { chromium } from "playwright";
import fs from "node:fs";
const env = Object.fromEntries(fs.readFileSync(".env", "utf8").split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => { const i = l.indexOf("="); return [l.slice(0, i), l.slice(i + 1).replace(/^["']|["']$/g, "")]; }));
const base = "http://localhost:4700";
const T = 240000;
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const lp = await ctx.newPage();
for (let attempt = 1; attempt <= 6; attempt++) {
  await lp.goto(base + "/login", { waitUntil: "load", timeout: T });
  await lp.fill('input[name="email"]', env.SEED_DEMO_EMAIL);
  await lp.fill('input[name="password"]', env.SEED_DEMO_PASSWORD);
  await lp.click('button[type="submit"]');
  await lp.waitForTimeout(10000);
  const msg = (await lp.locator("form [role=alert], form .text-error, form p").allInnerTexts()).join("|").slice(0, 160);
  console.log("login attempt", attempt, lp.url().replace(base, ""), msg);
  if (!lp.url().includes("/login")) break;
  await lp.waitForTimeout(30000);
}
await lp.close();
for (const [name, w, h] of [["1280", 1280, 900], ["390", 390, 844]]) {
  const page = await ctx.newPage();
  await page.setViewportSize({ width: w, height: h });
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(page.url().replace(base, "") + " " + m.text().slice(0, 600)); });
  page.on("pageerror", (e) => errors.push(page.url().replace(base, "") + " pageerror " + e.message.slice(0, 700)));
  await page.goto(base + "/dashboard", { waitUntil: "load", timeout: T });
  await page.locator("#focus-title, [role=alert]").first().waitFor({ timeout: T }).catch(() => {});
  await page.waitForTimeout(2000);
  const focus = await page.locator("#focus-title").innerText().catch(() => "(none)");
  const h1 = await page.locator("h1").first().innerText().catch(() => "(none)");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const tiles = await page.locator('section[aria-label="Workspace statistics"] a').allInnerTexts();
  const recent = await page.locator("#recent-title").locator("xpath=ancestor::section//li").count();
  const activity = (await page.locator("#activity-title").locator("xpath=ancestor::section").innerText().catch(() => "")).replace(/\n+/g, " | ").slice(0, 400);
  await page.screenshot({ path: `redesign-check/w3c/overview-${name}.png`, fullPage: true });
  console.log(name, JSON.stringify({ url: page.url().replace(base, ""), h1, focus, overflow, recent, tiles: tiles.map((t) => t.replace(/\n+/g, " | ")), activity, errors }));
  if (name === "1280" && focus !== "(none)") {
    await page.locator("#focus-title").locator("xpath=ancestor::section//a").first().click();
    await page.waitForTimeout(20000);
    console.log("landed", page.url().replace(base, ""));
    await page.screenshot({ path: "redesign-check/w3c/review-list.png", fullPage: true });
    console.log("list text", (await page.innerText("body")).match(/Review\d+|All\d+/g)?.join(","));
  }
  await page.close();
}
await ctx.close();
await browser.close();
