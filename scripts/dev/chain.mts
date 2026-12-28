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

const chain = await p.evaluate(() => {
  const ol = [...document.querySelectorAll("ol")].find((o) => (o.getAttribute("class") ?? "").includes("min-w-max"));
  if (!ol) return { error: "no ol" };
  const rows: string[] = [];
  let el: Element | null = ol;
  while (el && el.tagName !== "HTML") {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    rows.push(
      `${el.tagName.toLowerCase()} w=${Math.round(r.width)} right=${Math.round(r.right)} minW=${cs.minWidth} overflowX=${cs.overflowX} display=${cs.display} :: ${(el.getAttribute("class") ?? "").slice(0, 80)}`
    );
    el = el.parentElement;
  }
  return { vw: document.documentElement.clientWidth, rows };
});
console.log(JSON.stringify(chain, null, 1));
await b.close();