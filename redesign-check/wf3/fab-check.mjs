// Task 3.2 check: assistant button placement, mobile sheet stacking, hydration warnings.
// Run from repo root: node redesign-check/wf3/fab-check.mjs > redesign-check/wf3/fab-check.txt 2>&1
// Credentials are read from .env and never printed.
import { chromium } from "playwright";
import fs from "node:fs";
const env = Object.fromEntries(fs.readFileSync(".env", "utf8").split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => { const i = l.indexOf("="); return [l.slice(0, i), l.slice(i + 1).replace(/^["']|["']$/g, "")]; }));
const base = "http://localhost:4700";
const T = 240000;
const dir = "redesign-check/wf3";
const results = [];
const check = (name, pass, detail = "") => { results.push({ name, pass, detail }); console.log(`[${pass ? "PASS" : "FAIL"}] ${name}${detail ? " | " + detail : ""}`); };
const hits = (a, b) => a && b && a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: "block" });
const lp = await ctx.newPage();
await lp.goto(base + "/login", { waitUntil: "domcontentloaded", timeout: T });
await lp.waitForFunction(() => !document.querySelector('button[type="submit"]')?.disabled, null, { timeout: T });
await lp.fill("#email", env.SEED_DEMO_EMAIL);
await lp.fill("#password", env.SEED_DEMO_PASSWORD);
await lp.click('button[type="submit"]');
await lp.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: T });
console.log("logged in ->", new URL(lp.url()).pathname);
await lp.close();

const PAGES = [
  { path: "/dashboard", slug: "overview", targets: [] },
  { path: "/dashboard/calendar", slug: "calendar", targets: ['[aria-label="Calendar view"]', 'main [role="toolbar"]', "main header button", "main button"] },
  { path: "/dashboard/content/create", slug: "create", targets: ['main button:has-text("Generate")'] },
  { path: "/dashboard/content/creative", slug: "creative", targets: ['main button:has-text("Generate")', 'main button:has-text("Create")'] },
];

for (const [vp, w, h] of [["1280", 1280, 900], ["390", 390, 844]]) {
  for (const pg of PAGES) {
    const page = await ctx.newPage();
    await page.setViewportSize({ width: w, height: h });
    const hydration = [];
    page.on("console", (m) => { if (/hydrat|didn't match/i.test(m.text())) hydration.push(m.text().slice(0, 1500)); });
    await page.goto(base + pg.path, { waitUntil: "load", timeout: T });
    await page.locator("main h1").first().waitFor({ timeout: T }).catch(() => {});
    await page.waitForTimeout(2500);
    // CSS locator: the sheet sets aria-hidden on the page, which hides it from role queries.
    const fab = page.locator('button[aria-controls="smart-assistant-panel"]').first();
    const fabBox = await fab.boundingBox();
    const fabInHeader = await fab.evaluate((el) => !!el.closest("header")).catch(() => false);
    check(`${vp} ${pg.path} assistant button in header (not floating over content)`, !!fabBox && fabInHeader, JSON.stringify(fabBox));
    // Every primary control the page exposes, scrolled through the whole page.
    let overlaps = [];
    let seen = 0;
    for (const sel of pg.targets) {
      const loc = page.locator(sel);
      const n = Math.min(await loc.count(), 40);
      for (let i = 0; i < n; i++) {
        const el = loc.nth(i);
        if (!(await el.isVisible().catch(() => false))) continue;
        await el.scrollIntoViewIfNeeded().catch(() => {});
        const b = await el.boundingBox();
        const f = await fab.boundingBox();
        seen++;
        if (hits(b, f)) overlaps.push(`${sel}#${i}`);
      }
    }
    if (pg.targets.length) check(`${vp} ${pg.path} assistant button clear of ${seen} primary controls`, seen > 0 && overlaps.length === 0, overlaps.join(",") || `${seen} checked`);
    // Last content can scroll clear: bottom of main's last child is above viewport bottom when scrolled to end.
    const bottomGap = await page.evaluate(() => {
      const main = document.querySelector("main");
      // html has scroll-behavior: smooth, so force an instant jump before measuring.
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" });
      main.scrollTo({ top: main.scrollHeight, behavior: "instant" });
      const last = main.firstElementChild;
      return Math.round(Math.min(window.innerHeight, main.getBoundingClientRect().bottom) - last.getBoundingClientRect().bottom);
    });
    check(`${vp} ${pg.path} last content clears viewport bottom`, bottomGap >= 0, `${bottomGap}px gap`);
    check(`${vp} ${pg.path} no hydration warning`, hydration.length === 0, hydration[0] ?? "");
    await page.screenshot({ path: `${dir}/fab-${pg.slug}-${vp}-bottom.png` });
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.screenshot({ path: `${dir}/fab-${pg.slug}-${vp}.png` });

    if (vp === "390" && pg.slug === "calendar") {
      // Open the assistant, then the mobile menu: the sheet must paint above the panel.
      await fab.click();
      const panel = page.locator("#smart-assistant-panel");
      await panel.waitFor();
      const pb = await panel.boundingBox();
      check("390 assistant panel inside viewport", !!pb && pb.x >= 0 && pb.x + pb.width <= 390 && pb.y + pb.height <= 844, JSON.stringify(pb));
      await page.screenshot({ path: `${dir}/fab-panel-390.png` });
      await page.getByRole("button", { name: "Open navigation menu" }).click();
      const sheet = page.getByRole("dialog", { name: "SocialApp" });
      await sheet.waitFor();
      await page.waitForTimeout(400);
      const sb = await sheet.boundingBox();
      const topAtSheet = await page.evaluate(({ x, y }) => !!document.elementFromPoint(x, y)?.closest('[role="dialog"]:not(#smart-assistant-panel)'), { x: sb.x + sb.width / 2, y: 120 });
      const panelOpen = await panel.isVisible().catch(() => false);
      const fabAfter = await fab.boundingBox();
      const fabCovered = fabAfter ? await page.evaluate(({ x, y }) => !document.elementFromPoint(x, y)?.closest("header"), { x: fabAfter.x + fabAfter.width / 2, y: fabAfter.y + fabAfter.height / 2 }) : true;
      check("390 mobile sheet paints above the assistant", topAtSheet && fabCovered, `panelStillOpen=${panelOpen}`);
      await page.screenshot({ path: `${dir}/fab-sheet-390.png` });
      await page.keyboard.press("Escape");
    }
    await page.close();
  }
}
await ctx.close();
await browser.close();
const failed = results.filter((r) => !r.pass).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
