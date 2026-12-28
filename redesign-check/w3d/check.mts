// W3d browser check: sidebar, mobile sheet, top bar. Run from repo root:
//   npx --no-install tsx redesign-check/w3d/check.mts
import { chromium, type BrowserContext, type Page } from "@playwright/test";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { NAV_GROUPS } from "../../apps/web/src/lib/navigation";

const WEB = "http://127.0.0.1:4700";
const OUT = "redesign-check/w3d";
const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => /^[A-Z0-9_]+=/.test(l))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    }),
);
const EMAIL = env.SEED_DEMO_EMAIL;
const PASSWORD = env.SEED_DEMO_PASSWORD;
const WIDTHS = (process.argv[2] ?? "1280,1024,768,390").split(",").map(Number);
const ONLY_SHOTS = process.argv.includes("--shots");

const dests = NAV_GROUPS.flatMap((g) =>
  g.items.filter((i) => i.available !== false).map((i) => ({ group: g, label: i.label, href: i.href })),
);

const results: Record<string, unknown>[] = [];
const fail = (w: number, what: string, detail = "") => {
  results.push({ width: w, ok: false, what, detail });
  console.log(`FAIL [${w}] ${what} ${detail}`);
};
const pass = (w: number, what: string, detail = "") => {
  results.push({ width: w, ok: true, what, detail });
  console.log(`ok   [${w}] ${what} ${detail}`);
};

async function retry<T>(fn: () => Promise<T>, tries = 4): Promise<T> {
  let last: unknown;
  for (let i = 0; i < tries; i++) {
    try {
      return await fn();
    } catch (e) {
      last = e;
      await new Promise((r) => setTimeout(r, 4000));
    }
  }
  throw last;
}

async function newSession(width: number): Promise<{ ctx: BrowserContext; page: Page; errors: string[] }> {
  const ctx = await browser.newContext({ viewport: { width, height: width < 768 ? 844 : 900 } });
  const res = await retry(() => ctx.request.post(`${WEB}/api/auth/login`, { data: { email: EMAIL, password: PASSWORD } }));
  if (res.status() !== 200) throw new Error(`login failed: ${res.status()}`);
  const page = await ctx.newPage();
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`${page.url()} :: ${m.text().slice(0, 300)}`);
  });
  page.on("pageerror", (e) => errors.push(`${page.url()} :: pageerror ${String(e).slice(0, 300)}`));
  return { ctx, page, errors };
}

async function overflow(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

async function assertPage(page: Page, w: number, label: string) {
  const h1 = page.locator("main h1").first();
  try {
    await h1.waitFor({ state: "visible", timeout: 45000 });
  } catch {
    fail(w, `h1 missing: ${label}`, page.url());
    return;
  }
  const notFound = await page.locator("text=/404|This page could not be found/").count();
  if (notFound) fail(w, `404 text: ${label}`, page.url());
  const ov = await overflow(page);
  if (ov > 1) fail(w, `horizontal overflow ${ov}px: ${label}`, page.url());
}

const browser = await chromium.launch();

// HTTP status of every destination, once.
{
  const { ctx } = await newSession(1280);
  const skip = Number(process.argv.find((a) => a.startsWith("--http-skip="))?.split("=")[1] ?? 0);
  for (const d of dests.slice(skip)) {
    const r = await retry(() => ctx.request.get(WEB + d.href, { maxRedirects: 0, timeout: 120000 }));
    (r.status() === 200 ? pass : fail)(0, `HTTP ${r.status()} ${d.href}`);
  }
  await ctx.close();
}

for (const w of WIDTHS) {
  const { ctx, page, errors } = await newSession(w);
  const desktop = w >= 1024;
  await retry(() => page.goto(WEB + "/dashboard", { waitUntil: "domcontentloaded", timeout: 120000 }));
  await assertPage(page, w, "/dashboard");
  await page.screenshot({ path: join(OUT, `${w}-dashboard.png`), fullPage: false });

  if (!ONLY_SHOTS) {
    for (const d of dests) {
      try {
        if (desktop) {
          const nav = page.locator("aside nav[aria-label=Primary]");
          let link = nav.locator(`a[href="${d.href}"]`).first();
          if (!(await link.isVisible())) {
            await nav.getByRole("button", { name: d.group.label, exact: true }).click();
            link = nav.locator(`a[href="${d.href}"]`).first();
          }
          await link.click();
          await page.waitForURL((u) => u.pathname + u.search === d.href, { timeout: 60000 });
          const current = await nav.locator(`a[aria-current=page][href="${d.href}"]`).count();
          if (!current) fail(w, `aria-current missing: ${d.href}`);
        } else {
          const trigger = page.getByRole("button", { name: "Open navigation menu" });
          await trigger.click();
          const sheet = page.getByRole("dialog");
          await sheet.waitFor({ state: "visible" });
          let link = sheet.locator(`a[href="${d.href}"]`).first();
          if (!(await link.isVisible())) {
            await sheet.getByRole("button", { name: d.group.label, exact: true }).click();
            link = sheet.locator(`a[href="${d.href}"]`).first();
          }
          await link.click();
          await page.waitForURL((u) => u.pathname + u.search === d.href, { timeout: 60000 });
          await sheet.waitFor({ state: "hidden", timeout: 5000 }).catch(() => fail(w, `sheet stayed open after ${d.href}`));
        }
        await assertPage(page, w, d.href);
        pass(w, `nav ${d.group.label} / ${d.label}`, d.href);
      } catch (e) {
        fail(w, `nav ${d.group.label} / ${d.label}`, `${d.href} ${String(e).split("\n")[0]}`);
        await retry(() => page.goto(WEB + "/dashboard", { waitUntil: "domcontentloaded", timeout: 120000 }));
      }
    }
  }

  // Overview and calendar screenshots: the assistant launcher must not cover content.
  for (const route of ["/dashboard", "/dashboard/calendar"]) {
    await retry(() => page.goto(WEB + route, { waitUntil: "domcontentloaded", timeout: 120000 }));
    await page.locator("main h1").first().waitFor({ state: "visible", timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(800);
    const fixed = await page.evaluate(() =>
      [...document.querySelectorAll("body *")].filter((el) => {
        const s = getComputedStyle(el);
        return s.position === "fixed" && el.getBoundingClientRect().width > 0 && !el.closest("header") && !el.closest("[role=dialog]");
      }).length,
    );
    (fixed === 0 ? pass : fail)(w, `no floating overlay on ${route}`, `fixed=${fixed}`);
    await page.screenshot({ path: join(OUT, `${w}${route.replaceAll("/", "-")}.png`), fullPage: true });
  }

  if (!desktop) {
    await retry(() => page.goto(WEB + "/dashboard", { waitUntil: "domcontentloaded", timeout: 120000 }));
    await page.locator("main h1").first().waitFor({ state: "visible", timeout: 60000 });
    const trigger = page.getByRole("button", { name: "Open navigation menu" });
    await trigger.focus();
    await page.keyboard.press("Enter");
    const sheet = page.getByRole("dialog");
    await sheet.waitFor({ state: "visible" });
    const aria = await trigger.evaluate((el) => ({ exp: el.getAttribute("aria-expanded"), ctl: el.getAttribute("aria-controls") }));
    const ctlOk = aria.ctl ? await page.evaluate((id) => !!document.getElementById(id), aria.ctl) : false;
    (aria.exp === "true" && ctlOk ? pass : fail)(w, "trigger aria-expanded/aria-controls", JSON.stringify(aria));
    const locked = await page.evaluate(() => getComputedStyle(document.body).overflow === "hidden" || document.body.hasAttribute("data-scroll-locked"));
    (locked ? pass : fail)(w, "body scroll locked while open");
    let trapped = true;
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press("Tab");
      const inside = await page.evaluate(() => !!document.activeElement?.closest("[role=dialog]"));
      if (!inside) trapped = false;
    }
    (trapped ? pass : fail)(w, "focus trapped in sheet (40 tabs)");
    await page.screenshot({ path: join(OUT, `${w}-sheet-open.png`) });
    await page.keyboard.press("Escape");
    await sheet.waitFor({ state: "hidden", timeout: 5000 }).then(() => pass(w, "Esc closes sheet")).catch(() => fail(w, "Esc closes sheet"));
    const focusBack = await trigger.evaluate((el) => el === document.activeElement);
    (focusBack ? pass : fail)(w, "focus returns to trigger after Esc");
    const unlocked = await page.evaluate(() => getComputedStyle(document.body).overflow !== "hidden");
    (unlocked ? pass : fail)(w, "scroll unlocked after close");
    // Selection closes and returns focus.
    await trigger.click();
    await sheet.waitFor({ state: "visible" });
    await sheet.locator('a[href="/dashboard/getting-started"]').click();
    await page.waitForURL("**/dashboard/getting-started", { timeout: 60000 });
    await sheet.waitFor({ state: "hidden", timeout: 5000 }).then(() => pass(w, "selection closes sheet")).catch(() => fail(w, "selection closes sheet"));
    const focusBack2 = await trigger.evaluate((el) => el === document.activeElement);
    (focusBack2 ? pass : fail)(w, "focus returns to trigger after selection");
  } else {
    // Collapsed rail: tooltips and keyboard focus.
    await retry(() => page.goto(WEB + "/dashboard/calendar", { waitUntil: "domcontentloaded", timeout: 120000 }));
    await page.locator("main h1").first().waitFor({ state: "visible", timeout: 60000 });
    await page.getByRole("button", { name: "Collapse navigation" }).click();
    const railBtn = page.locator("aside nav").getByRole("button", { name: "Analytics" });
    await railBtn.focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    const tip = page.locator("aside nav [role=tooltip]", { hasText: "Analytics" });
    (await tip.isVisible() ? pass : fail)(w, "collapsed rail tooltip on keyboard focus");
    await page.screenshot({ path: join(OUT, `${w}-rail-tooltip.png`) });
    await page.keyboard.press("Enter");
    await page.locator('aside nav a[href="/dashboard/analytics?tab=audience"]').waitFor({ state: "visible" });
    await page.screenshot({ path: join(OUT, `${w}-rail-flyout.png`) });
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Expand navigation" }).click();
    // Assistant panel opens from the top bar.
    await page.getByRole("button", { name: /Assistant/ }).click();
    await page.locator("#smart-assistant-panel").waitFor({ state: "visible" });
    await page.screenshot({ path: join(OUT, `${w}-assistant-open.png`) });
    await page.keyboard.press("Escape");
  }

  const noisy = errors.filter((e) => !/Download the React DevTools|\[HMR\]|\[Fast Refresh\]/.test(e));
  (noisy.length === 0 ? pass : fail)(w, `console errors: ${noisy.length}`, noisy.slice(0, 8).join(" | "));
  await ctx.close();
}

await browser.close();
writeFileSync(join(OUT, "results.json"), JSON.stringify(results, null, 2));
const failed = results.filter((r) => !r.ok).length;
console.log(`\nDONE: ${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
