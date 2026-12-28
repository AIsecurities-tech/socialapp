import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const OUT = "redesign-check/concept";
mkdirSync(OUT, { recursive: true });
const URL = "http://localhost:3000/_concept/index.html";

const browser = await chromium.launch();

for (const [name, vp] of [["desktop", { width: 1440, height: 900 }], ["mobile", { width: 390, height: 844 }]]) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  const failed = [];
  page.on("requestfailed", (r) => failed.push(`${r.url()} :: ${r.failure()?.errorText}`));

  await page.goto(URL, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(1200);

  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  const bytes = await page.evaluate(() => document.documentElement.outerHTML.length);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  console.log(`${name}: height=${h}px htmlChars=${bytes} horizontalOverflow=${overflow}`);
  if (errors.length) console.log(`  console/page errors: ${errors.join(" | ")}`);
  if (failed.length) console.log(`  failed requests: ${failed.join(" | ")}`);

  await page.screenshot({ path: `${OUT}/${name}-full.png`, fullPage: true, animations: "disabled" });

  // Section-by-section so I can look at each block closely.
  const ids = ["top", "watch", "industries", "festivals", "calendar", "pricing", "faq"];
  for (const id of ids) {
    const el = page.locator(`#${id}`).first();
    if (await el.count()) {
      await el.scrollIntoViewIfNeeded();
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${OUT}/${name}-${id}.png`, animations: "disabled" });
    }
  }
  await ctx.close();
}
await browser.close();
console.log("done");