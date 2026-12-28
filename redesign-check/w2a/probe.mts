import { chromium } from "@playwright/test";
const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: 1280, height: 800 } });
await c.addInitScript("window.__name = (f) => f;");
c.setDefaultNavigationTimeout(300000);
const p = await c.newPage();
p.on("console", (m) => { if (m.type() === "error") console.log("ERR", m.text().slice(0, 2500)); });
await p.goto("http://127.0.0.1:4700/", { waitUntil: "load" });
for (let i = 0; i < 8; i++) {
  await p.waitForTimeout(1500);
  console.log(await p.evaluate(() => JSON.stringify(["watch", "overview", "features"].map((id) => Math.round(document.getElementById(id)!.getBoundingClientRect().height)))));
}
await b.close();
