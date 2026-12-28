import { chromium } from "@playwright/test";
const EMAIL = process.env.SEED_DEMO_EMAIL ?? "owner@bellavista.test";
const PASSWORD = process.env.SEED_DEMO_PASSWORD!;
const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
const p = await c.newPage();
await p.goto("http://localhost:3000/login", { waitUntil: "domcontentloaded" });
await p.fill("#email", EMAIL); await p.fill("#password", PASSWORD);
await Promise.all([p.waitForURL(/dashboard/, { timeout: 90000 }).catch(() => {}), p.click('button[type="submit"]')]);
await p.goto("http://localhost:3000/dashboard/content/create", { waitUntil: "networkidle" });
await p.waitForTimeout(1500);

const offenders = await p.evaluate(() => {
  const vw = document.documentElement.clientWidth;
  const out: { tag: string; cls: string; w: number; right: number; text: string }[] = [];
  document.querySelectorAll("*").forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width === 0) return;
    if (r.right > vw + 1 || r.width > vw + 1) {
      out.push({
        tag: el.tagName.toLowerCase(),
        cls: (el.getAttribute("class") ?? "").slice(0, 110),
        w: Math.round(r.width),
        right: Math.round(r.right),
        text: (el.textContent ?? "").trim().slice(0, 50),
      });
    }
  });
  return { vw, out: out.slice(0, 14) };
});
console.log(`viewport=${offenders.vw}`);
for (const o of offenders.out) console.log(` ${o.tag} w=${o.w} right=${o.right} "${o.text}" :: ${o.cls}`);
await b.close();