import { chromium } from "@playwright/test";
const EMAIL = process.env.SEED_DEMO_EMAIL ?? "owner@bellavista.test";
const PASSWORD = process.env.SEED_DEMO_PASSWORD!;

for (const run of [1, 2]) {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  const p = await c.newPage();
  await p.goto("http://localhost:3000/login", { waitUntil: "domcontentloaded", timeout: 120000 });
  await p.fill("#email", EMAIL); await p.fill("#password", PASSWORD);
  await Promise.all([p.waitForURL(/dashboard/, { timeout: 120000 }).catch(() => {}), p.click('button[type="submit"]')]);
  await p.goto("http://localhost:3000/dashboard/content/create", { waitUntil: "networkidle", timeout: 120000 });
  await p.waitForTimeout(2500);

  const m = await p.evaluate(() => {
    const d = document.documentElement;
    const ol = Array.from(document.querySelectorAll("ol")).find((o) => (o.className || "").indexOf("min-w-max") >= 0) as HTMLElement | undefined;
    const nav = ol ? (ol.parentElement as HTMLElement | null) : null;
    return {
      overflow: d.scrollWidth - d.clientWidth,
      clientWidth: d.clientWidth,
      olWidth: ol ? Math.round(ol.getBoundingClientRect().width) : -1,
      navWidth: nav ? Math.round(nav.getBoundingClientRect().width) : -1,
      navClass: nav ? (nav.className || "").slice(0, 90) : "none",
      navOverflowX: nav ? getComputedStyle(nav).overflowX : "none",
    };
  });
  console.log(`run ${run}: ${JSON.stringify(m)}`);
  await b.close();
}