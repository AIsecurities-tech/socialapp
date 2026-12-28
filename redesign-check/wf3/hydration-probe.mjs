import { chromium } from "playwright";
import fs from "node:fs";
const env = Object.fromEntries(fs.readFileSync(".env", "utf8").split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => { const i = l.indexOf("="); return [l.slice(0, i), l.slice(i + 1).replace(/^["']|["']$/g, "")]; }));
const base = "http://localhost:4700";
const T = 240000;
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();
const logs = [];
page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning" || /hydrat/i.test(m.text())) logs.push(m.type() + " " + page.url().replace(base, "") + "\n" + m.text().slice(0, 4000)); });
page.on("pageerror", (e) => logs.push("pageerror " + page.url().replace(base, "") + " " + e.message.slice(0, 2000)));
await page.goto(base + "/login", { waitUntil: "load", timeout: T });
await page.fill('input[name="email"]', env.SEED_DEMO_EMAIL);
await page.fill('input[name="password"]', env.SEED_DEMO_PASSWORD);
await page.click('button[type="submit"]');
await page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: T }).catch(() => {});
await page.waitForTimeout(5000);
console.log("after login", page.url().replace(base, ""));
for (const p of ["/dashboard", "/dashboard/calendar", "/dashboard/content/create"]) {
  await page.goto(base + p, { waitUntil: "load", timeout: T });
  await page.waitForTimeout(4000);
}
console.log(logs.join("\n-----\n") || "no hydration logs");
await browser.close();
