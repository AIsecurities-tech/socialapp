/**
 * Public header check (task 2.1). Read-only: loads "/", inspects the header
 * at 1280/1024/768/390, opens the menu with the keyboard, presses Escape,
 * and follows section anchors to confirm the sticky header clears them.
 *
 *   $env:E2E_WEB_ORIGIN='http://127.0.0.1:4700'; npx --no-install tsx redesign-check/w2a/header-check.mts
 */
import { chromium, type Page } from "@playwright/test";

const ORIGIN = process.env.E2E_WEB_ORIGIN;
if (!ORIGIN) throw new Error("Set E2E_WEB_ORIGIN (for example http://127.0.0.1:4700)");
let failures = 0;
const report = (ok: boolean, label: string, detail = "") => {
  if (!ok) failures += 1;
  console.log(`  [${ok ? "PASS" : "FAIL"}] ${label}${detail ? ` - ${detail}` : ""}`);
};

async function boxOf(page: Page, selector: string) {
  const el = page.locator(selector).first();
  if (!(await el.isVisible())) return null;
  return el.boundingBox();
}

async function run(width: number) {
  console.log(`\n=== ${width}px ===`);
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width, height: 844 }, reducedMotion: "reduce" })).newPage();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`${ORIGIN}/`, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);

  const nav = page.locator('header nav[aria-label="Primary"]');
  const navBox = await nav.boundingBox();
  report(!!navBox && navBox.height <= 70, "header is one row", `nav height ${navBox?.height}`);

  const brand = await boxOf(page, 'header nav > a[href="/"]');
  const signIn = await boxOf(page, 'header nav > div > a[href="/login"]');
  const plans = await boxOf(page, 'header nav > div > a[href="#pricing"]');
  const menuBtn = await boxOf(page, 'header button[aria-controls="landing-menu"]');
  const items = { brand, signIn, plans, menuBtn };
  for (const [name, box] of Object.entries(items)) report(!!box, `${name} visible in bar`);
  const centers = Object.values(items).filter(Boolean).map((b) => b!.y + b!.height / 2);
  report(Math.max(...centers) - Math.min(...centers) < 4, "brand and actions share one row", centers.map((c) => c.toFixed(0)).join(","));
  if (signIn && plans) report(plans.x - (signIn.x + signIn.width) < 140, "Sign in sits next to See plans");
  const sorted = Object.values(items).filter(Boolean).sort((a, b) => a!.x - b!.x);
  let overlap = false;
  for (let i = 1; i < sorted.length; i++) if (sorted[i]!.x < sorted[i - 1]!.x + sorted[i - 1]!.width) overlap = true;
  report(!overlap, "no overlapping header items");
  if (width >= 1280) report(await page.locator('header nav > ul a[href="#features"]').isVisible(), "section links inline at desktop");

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  report(overflow <= 0, "no horizontal overflow", `${overflow}px`);

  // Keyboard: open menu, Escape closes it and focus returns to the button.
  const button = page.locator('header button[aria-controls="landing-menu"]');
  await button.focus();
  await page.keyboard.press("Enter");
  report((await button.getAttribute("aria-expanded")) === "true", "menu opens with Enter");
  report(await page.locator('#landing-menu [role="switch"]').isVisible(), "Pause motion switch in menu");
  report(await page.locator('#landing-menu a[href="#book-demo"]').isVisible() || width >= 768, "Book a demo reachable");
  await page.keyboard.press("Escape");
  report((await button.getAttribute("aria-expanded")) === "false", "Escape closes menu");
  report(await button.evaluate((el) => el === document.activeElement), "focus returns to menu button");

  // Anchors clear the sticky header.
  for (const id of ["watch", "features", "examples", "pricing", "faq", "contact", "book-demo"]) {
    await page.evaluate((target) => { location.hash = ""; location.hash = target; }, id);
    await page.waitForTimeout(150);
    const top = await page.evaluate((target) => document.getElementById(target)?.getBoundingClientRect().top ?? null, id);
    const headerBottom = (await page.locator("header").boundingBox())!.y + (await page.locator("header").boundingBox())!.height;
    report(top !== null && top >= headerBottom - 1, `#${id} clears header`, `top ${top?.toFixed(0)} / header ${headerBottom.toFixed(0)}`);
  }
  report(errors.length === 0, "no page errors", errors.join(" | "));
  await page.screenshot({ path: `redesign-check/w2a/header-${width}.png` });
  await browser.close();
}

for (const width of [1280, 1024, 768, 390]) await run(width);
console.log(`\n${failures} failure(s)`);
process.exit(failures ? 1 : 0);
