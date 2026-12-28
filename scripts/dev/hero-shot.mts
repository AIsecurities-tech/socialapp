import { chromium } from "@playwright/test";
const b = await chromium.launch();
for (const [n, w] of [["mobile", 390], ["tablet", 820], ["desktop", 1440]] as const) {
  const c = await b.newContext({ viewport: { width: w, height: 900 }, reducedMotion: "reduce" });
  const p = await c.newPage();
  await p.goto("http://localhost:3000/", { waitUntil: "networkidle" });
  await p.waitForTimeout(1200);
  const stage = p.getByTestId("hero-showcase");
  await stage.scrollIntoViewIfNeeded();
  await p.waitForTimeout(600);
  await stage.screenshot({ path: `redesign-check/hero-${n}.png`, animations: "disabled" });
  const box = await stage.boundingBox();
  console.log(`${n}: ${Math.round(box!.width)}x${Math.round(box!.height)}`);
  await c.close();
}
await b.close();