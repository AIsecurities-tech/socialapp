import { chromium } from "@playwright/test";
const EMAIL = process.env.SEED_DEMO_EMAIL ?? "owner@bellavista.test";
const PASSWORD = process.env.SEED_DEMO_PASSWORD!;
const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
const p = await c.newPage();
await p.goto("http://localhost:3000/login", { waitUntil: "domcontentloaded", timeout: 120000 });
await p.fill("#email", EMAIL); await p.fill("#password", PASSWORD);
await Promise.all([p.waitForURL(/dashboard/, { timeout: 120000 }).catch(() => {}), p.click('button[type="submit"]')]);
await p.goto("http://localhost:3000/dashboard/content/create", { waitUntil: "networkidle", timeout: 120000 });
await p.waitForTimeout(2000);

const before = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
console.log(`overflow before = ${before}px`);

// Walk candidates and hide each to see which removes the overflow.
const culprit = await p.evaluate(() => {
  const doc = document.documentElement;
  const over = () => doc.scrollWidth - doc.clientWidth;
  if (over() <= 0) return "none";
  const all = [...document.querySelectorAll("main *")] as HTMLElement[];
  for (const el of all) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.right <= doc.clientWidth + 1) continue;
    const prev = el.style.display;
    el.style.display = "none";
    const now = over();
    el.style.display = prev;
    if (now <= 0) {
      return `${el.tagName.toLowerCase()} :: ${(el.getAttribute("class") ?? "").slice(0, 150)} :: text="${(el.textContent ?? "").trim().slice(0, 60)}"`;
    }
  }
  return "no single element accounts for it";
});
console.log(`culprit: ${culprit}`);
await b.close();