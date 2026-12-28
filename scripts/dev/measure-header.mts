import { chromium } from "@playwright/test";
const b = await chromium.launch();
for (const [n, w, h] of [["desktop", 1440, 900], ["tablet", 768, 900], ["mobile", 390, 844]] as const) {
  const c = await b.newContext({ viewport: { width: w, height: h } });
  const p = await c.newPage();
  await p.goto("http://localhost:3000/", { waitUntil: "networkidle" });
  const m = await p.evaluate(() => {
    const hd = document.querySelector("header")!;
    const r = hd.getBoundingClientRect();
    return { height: Math.round(r.height), scrollPad: getComputedStyle(document.documentElement).scrollPaddingTop };
  });
  console.log(`${n} (${w}px): header=${m.height}px  scroll-padding-top=${m.scrollPad}`);
  await c.close();
}
await b.close();