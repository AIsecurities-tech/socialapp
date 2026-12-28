/**
 * Landing page check: renders at desktop and mobile, walks every in-page
 * anchor, exercises the example gallery tabs, and reports console errors,
 * failed requests, overflow and anchor-offset problems.
 *
 *   npx tsx scripts/e2e/landing-check.mts
 */
import { chromium, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";

const URL = process.env.E2E_WEB_ORIGIN ?? "http://localhost:3000";
const OUT = "redesign-check/landing";
mkdirSync(OUT, { recursive: true });

const ANCHORS = ["overview", "features", "examples", "how-it-works", "pricing", "faq", "contact"];
let failures = 0;

function report(ok: boolean, label: string, detail = "") {
  if (!ok) failures += 1;
  console.log(`  [${ok ? "PASS" : "FAIL"}] ${label}${detail ? ` — ${detail}` : ""}`);
}

async function run(name: string, width: number, height: number) {
  console.log(`\n=== ${name} (${width}x${height}) ===`);
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce" });
  const page: Page = await ctx.newPage();

  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const badResponses: string[] = [];
  page.on("console", (m) => { if (m.type() === "error" && !/Download the React DevTools|Fast Refresh/.test(m.text())) consoleErrors.push(m.text()); });
  page.on("pageerror", (e) => pageErrors.push(e.message));
  page.on("response", (r) => { if (r.status() >= 400 && !/favicon|hot-update/.test(r.url())) badResponses.push(`${r.status()} ${r.url()}`); });

  await page.goto(URL, { waitUntil: "networkidle", timeout: 120_000 });
  await page.waitForTimeout(1500);

  report(pageErrors.length === 0, "no uncaught page errors", pageErrors.join(" | "));
  report(consoleErrors.length === 0, "no console errors", consoleErrors.slice(0, 3).join(" | "));
  report(badResponses.length === 0, "no HTTP >= 400", badResponses.slice(0, 5).join(" | "));

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  report(overflow <= 1, "no horizontal overflow", `${overflow}px`);

  // Hero photo must actually load, not just have a tag.
  const heroImg = await page.evaluate(() => {
    const img = document.querySelector('main img') as HTMLImageElement | null;
    return img ? { complete: img.complete, w: img.naturalWidth, src: img.currentSrc || img.src } : null;
  });
  report(Boolean(heroImg && heroImg.w > 0), "hero image decoded", heroImg ? `${heroImg.w}px ${heroImg.src.slice(0, 70)}` : "no img");

  // Every nav anchor must resolve to a section that lands clear of the header.
  for (const id of ANCHORS) {
    const exists = await page.locator(`#${id}`).count();
    if (!exists) { report(false, `#${id} exists`); continue; }
    await page.evaluate((anchor) => { window.location.hash = `#${anchor}`; }, id);
    await page.waitForTimeout(500);
    const clear = await page.evaluate((anchor) => {
      const el = document.getElementById(anchor);
      const header = document.querySelector("header");
      if (!el || !header) return null;
      const top = el.getBoundingClientRect().top;
      const headerBottom = header.getBoundingClientRect().bottom;
      return Math.round(top - headerBottom);
    }, id);
    report(clear !== null && clear >= -2, `#${id} clears the sticky header`, `${clear}px`);
  }

  // Example gallery: each tab must render four decoded photos.
  await page.evaluate(() => { window.location.hash = "#examples"; });
  await page.waitForTimeout(600);
  const tabs = page.locator('#examples [role="tab"]');
  const tabCount = await tabs.count();
  report(tabCount >= 3 && tabCount <= 10, "gallery has industry tabs", `${tabCount} tabs`);

  for (let i = 0; i < tabCount; i += 1) {
    const label = (await tabs.nth(i).textContent())?.trim() ?? `tab ${i}`;
    await tabs.nth(i).click();
    await page.waitForTimeout(900);
    const imgs = await page.evaluate(() => {
      const section = document.getElementById("examples");
      if (!section) return [];
      return [...section.querySelectorAll("img")].map((i) => ({ w: (i as HTMLImageElement).naturalWidth, alt: i.getAttribute("alt") ?? "" }));
    });
    const decoded = imgs.filter((i) => i.w > 0).length;
    const missingAlt = imgs.filter((i) => !i.alt.trim()).length;
    report(decoded >= 4, `gallery "${label}" renders photos`, `${decoded}/${imgs.length} decoded`);
    report(missingAlt === 0, `gallery "${label}" images have alt text`, `${missingAlt} missing`);
  }

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/${name}-hero.png`, animations: "disabled" });
  await page.screenshot({ path: `${OUT}/${name}-full.png`, fullPage: true, animations: "disabled" });

  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  console.log(`  page height: ${h}px`);

  await browser.close();
}

await run("desktop", 1440, 900);
await run("mobile", 390, 844);

console.log(`\n${failures === 0 ? "ALL CHECKS PASSED" : `${failures} CHECK(S) FAILED`}`);
process.exit(failures === 0 ? 0 : 1);