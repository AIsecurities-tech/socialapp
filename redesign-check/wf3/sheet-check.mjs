// Task 3.1 check: mobile navigation sheet at 390px. Single login; credentials are read from .env and never printed.
import { chromium } from "playwright";
import fs from "node:fs";
const env = Object.fromEntries(fs.readFileSync(".env", "utf8").split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => { const i = l.indexOf("="); return [l.slice(0, i), l.slice(i + 1).replace(/^["']|["']$/g, "")]; }));
const base = "http://localhost:4700";
const T = 240000;
fs.mkdirSync("redesign-check/wf3", { recursive: true });
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push("pageerror " + e.message.slice(0, 300)));
const results = {};
const check = (name, ok, detail = "") => { results[name] = ok ? "PASS" : `FAIL ${detail}`; };

await page.goto(base + "/login", { waitUntil: "load", timeout: T });
await page.fill('input[name="email"]', env.SEED_DEMO_EMAIL);
await page.fill('input[name="password"]', env.SEED_DEMO_PASSWORD);
await page.click('button[type="submit"]');
await page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: T }).catch(() => {});
console.log("after login", page.url().replace(base, ""));
if (!page.url().includes("/dashboard")) await page.goto(base + "/dashboard", { waitUntil: "load", timeout: T });

const trigger = page.getByRole("button", { name: "Open navigation menu" });
await trigger.waitFor({ timeout: T });
await page.waitForTimeout(1500);
const dialog = page.locator('[role="dialog"]');

const state = () => page.evaluate(() => {
  const t = document.querySelector('button[aria-label="Open navigation menu"]');
  const d = document.querySelector('[role="dialog"]');
  const labelId = d?.getAttribute("aria-labelledby");
  return {
    expanded: t?.getAttribute("aria-expanded"),
    controls: t?.getAttribute("aria-controls"),
    dialogId: d?.id ?? null,
    modal: d?.getAttribute("aria-modal") ?? null,
    label: labelId ? document.getElementById(labelId)?.textContent ?? null : null,
    focusInDialog: !!d && d.contains(document.activeElement),
    focusOnTrigger: document.activeElement === t,
    bodyLocked: getComputedStyle(document.body).overflow === "hidden" || document.body.hasAttribute("data-scroll-locked"),
  };
});

const closed0 = await state();
check("closed: aria-expanded=false", closed0.expanded === "false", JSON.stringify(closed0));

// Open by tap.
await trigger.tap();
await dialog.waitFor({ state: "visible" });
await page.waitForTimeout(400);
const open1 = await state();
check("open by tap: aria-expanded=true", open1.expanded === "true");
check("aria-controls points at the dialog", !!open1.controls && open1.controls === open1.dialogId, JSON.stringify(open1));
check("dialog aria-modal=true", open1.modal === "true");
check("dialog labelled", open1.label === "SocialApp", String(open1.label));
check("focus moved into dialog", open1.focusInDialog);
check("body scroll locked", open1.bodyLocked);
await page.screenshot({ path: "redesign-check/wf3/sheet-390-open.png" });

// Tab and Shift+Tab stay inside.
let escaped = 0;
for (let i = 0; i < 60; i++) {
  await page.keyboard.press(i < 45 ? "Tab" : "Shift+Tab");
  if (!(await page.evaluate(() => document.querySelector('[role="dialog"]')?.contains(document.activeElement)))) escaped++;
}
check("Tab/Shift+Tab stay inside (60 presses)", escaped === 0, `${escaped} escapes`);

// Escape closes, focus returns to the trigger.
await page.keyboard.press("Escape");
await dialog.waitFor({ state: "detached" });
await page.waitForTimeout(300);
const afterEsc = await state();
check("Escape closes", afterEsc.dialogId === null);
check("Escape: focus back on menu button", afterEsc.focusOnTrigger);
check("Escape: aria-expanded=false", afterEsc.expanded === "false");
check("Escape: body scroll unlocked", !afterEsc.bodyLocked);

// Backdrop tap closes.
await trigger.tap();
await dialog.waitFor({ state: "visible" });
await page.waitForTimeout(400);
await page.touchscreen.tap(375, 420);
const backdropClosed = await dialog.waitFor({ state: "detached", timeout: 5000 }).then(() => true, () => false);
await page.waitForTimeout(300);
check("backdrop tap closes", backdropClosed);
check("backdrop: focus back on menu button", (await state()).focusOnTrigger);

// Select Calendar: expand the group, tap Month.
await trigger.tap();
await dialog.waitFor({ state: "visible" });
await page.waitForTimeout(400);
const calGroup = dialog.getByRole("button", { name: "Calendar", exact: true });
if ((await calGroup.getAttribute("aria-expanded")) !== "true") await calGroup.tap();
await dialog.getByRole("link", { name: "Month", exact: true }).tap();
const closedOnSelect = await dialog.waitFor({ state: "detached", timeout: 5000 }).then(() => true, () => false);
check("selecting a link closes the sheet", closedOnSelect);
await page.waitForURL((u) => u.pathname === "/dashboard/calendar", { timeout: T }).catch(() => {});
check("landed on /dashboard/calendar", new URL(page.url()).pathname === "/dashboard/calendar", page.url().replace(base, ""));
await page.waitForTimeout(1500);
check("dialog stays closed after navigation", (await dialog.count()) === 0);
check("select: focus back on menu button", (await state()).focusOnTrigger);

await trigger.tap();
await dialog.waitFor({ state: "visible" });
await page.waitForTimeout(400);
const current = await dialog.locator('[aria-current="page"]').allInnerTexts();
check('aria-current="page" on Month only', current.length === 1 && current[0].trim() === "Month", JSON.stringify(current));
await page.screenshot({ path: "redesign-check/wf3/sheet-390-calendar.png" });
await page.keyboard.press("Escape");

console.log(JSON.stringify(results, null, 2));
console.log("errors", JSON.stringify(errors));
await ctx.close();
await browser.close();
