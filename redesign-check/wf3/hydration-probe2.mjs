import { chromium } from "playwright";
const base = "http://localhost:4700";
const browser = await chromium.launch();
const out = [];
for (let round = 0; round < 3; round++) {
  for (const p of ["/login", "/login?next=/dashboard/calendar", "/"]) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: "block" });
    const page = await ctx.newPage();
    page.on("console", (m) => { if (/hydrat/i.test(m.text())) out.push(`${round} ${p}\n${m.text().slice(0, 6000)}`); });
    await page.goto(base + p, { waitUntil: "domcontentloaded", timeout: 240000 });
    await page.getByRole("heading", { level: 1 }).first().waitFor({ timeout: 120000 }).catch(() => {});
    await page.waitForTimeout(4000);
    const styled = await page.evaluate(() => Array.from(document.querySelectorAll("[style]")).slice(0, 12).map((e) => `${e.tagName.toLowerCase()}#${e.id}.${String(e.className).slice(0, 40)} style="${e.getAttribute("style").slice(0, 80)}"`));
    console.log(round, p, JSON.stringify(styled));
    await ctx.close();
  }
}
console.log(out.join("\n-----\n") || "no hydration logs");
await browser.close();
