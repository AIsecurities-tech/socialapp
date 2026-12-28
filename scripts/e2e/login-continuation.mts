/**
 * Return-to-feature login journeys against the dev server on http://localhost:4700.
 * localhost (not 127.0.0.1) so the session cookie host matches the login redirect.
 *
 * Credentials come from SEED_DEMO_EMAIL / SEED_DEMO_PASSWORD in the environment and are
 * never printed. Exactly one successful login per journey (4 total), no wrong passwords.
 * Run: node --env-file=.env --import tsx scripts/e2e/login-continuation.mts
 */
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium, type Browser, type Page } from "@playwright/test";

const origin = process.env.LOGIN_E2E_ORIGIN ?? "http://localhost:4700";
const shotDir = "redesign-check/wf2";
const email = process.env.SEED_DEMO_EMAIL;
const password = process.env.SEED_DEMO_PASSWORD;
assert.ok(email && password, "SEED_DEMO_EMAIL / SEED_DEMO_PASSWORD missing from env");
mkdirSync(shotDir, { recursive: true });

type Result = { destination: string; expected: string; observed: string; pass: boolean; errors: string[] };
const results: Result[] = [];

// Never echo credentials if a URL or message ever carries them.
function redact(text: string) {
  let out = text;
  for (const secret of [email!, password!, encodeURIComponent(email!), encodeURIComponent(password!)]) {
    if (secret) out = out.split(secret).join("[REDACTED]");
  }
  return out;
}
const rel = (page: Page) => {
  const u = new URL(page.url());
  return redact(u.pathname + u.search);
};

async function gotoRetry(page: Page, url: string) {
  for (let i = 0; i < 5; i++) {
    try {
      return await page.goto(url, { waitUntil: "domcontentloaded" });
    } catch (e) {
      if (i === 4) throw e;
      await page.waitForTimeout(2000);
    }
  }
}

async function submitLogin(page: Page) {
  const button = page.getByRole("button", { name: /^sign in/i });
  await button.waitFor();
  // Submit is disabled until hydration. Fill only after it is enabled: filling the
  // server-rendered inputs earlier gets reset to "" when React hydrates the controlled inputs.
  await page.waitForFunction(() => !(document.querySelector('button[type="submit"]') as HTMLButtonElement | null)?.disabled);
  await page.getByLabel("Email address").fill(email!);
  await page.locator("#password").fill(password!);
  const [response] = await Promise.all([
    page.waitForResponse((r) => new URL(r.url()).pathname === "/api/auth/login" && r.request().method() === "POST"),
    button.click(),
  ]);
  assert.equal(response.status(), 200, `login API returned ${response.status()}`);
}

async function journey(
  browser: Browser,
  destination: string,
  expected: string,
  fn: (page: Page) => Promise<string>,
) {
  // LOGIN_E2E_ONLY=plain re-runs a subset without spending extra logins against the rate limit.
  const only = process.env.LOGIN_E2E_ONLY;
  if (only && !destination.includes(only)) return;
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: "block" });
  const page = await context.newPage();
  page.setDefaultTimeout(120_000);
  page.setDefaultNavigationTimeout(120_000);
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const text = redact(m.text());
    // Keep the head and the diff lines (+/-) of hydration warnings so the mismatched attribute is visible.
    const diff = text.split("\n").filter((l) => /^\s*[+-]\s/.test(l)).slice(0, 8).join(" | ");
    errors.push(`console: ${text.split("\n")[0].slice(0, 160)}${diff ? ` || diff: ${diff.slice(0, 400)}` : ""}`);
  });
  page.on("pageerror", (e) => errors.push(`pageerror: ${redact(e.message).slice(0, 200)}`));
  page.on("requestfailed", (r) => {
    const failure = r.failure()?.errorText ?? "";
    // Aborted RSC prefetches/navigations during client redirects are expected noise.
    if (failure.includes("ERR_ABORTED")) return;
    errors.push(`requestfailed: ${r.method()} ${redact(new URL(r.url()).pathname)} ${failure}`);
  });
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(`http ${r.status()}: ${r.request().method()} ${redact(new URL(r.url()).pathname)}`);
  });
  const started = Date.now();
  console.log(`${destination} start`);
  try {
    const observed = await fn(page);
    results.push({ destination, expected, observed, pass: true, errors });
  } catch (e) {
    const shot = `${shotDir}/fail-${destination.replace(/[^a-z0-9]+/gi, "-")}.png`;
    await page.screenshot({ path: shot, fullPage: true }).catch(() => undefined);
    results.push({
      destination,
      expected,
      observed: `${rel(page)} | ${redact((e as Error).message.split("\n")[0])}`,
      pass: false,
      errors,
    });
  } finally {
    console.log(`${destination} done in ${Math.round((Date.now() - started) / 1000)}s`);
    await context.close();
  }
}

const h1 = (page: Page) => page.locator("main h1, h1").first();

const browser = await chromium.launch();
try {
  const resume = (dest: string, slug: string, loginHeading: string, pageHeading: string, check?: (page: Page) => Promise<string>) =>
    journey(browser, dest, `/login?next=${dest} "${loginHeading}" -> ${dest} h1 "${pageHeading}"`, async (page) => {
      await gotoRetry(page, origin + dest);
      await page.waitForURL(/\/login\?/);
      const loginUrl = new URL(page.url());
      assert.equal(loginUrl.searchParams.get("next"), dest, `next was ${loginUrl.searchParams.get("next")}`);
      await page.getByRole("heading", { level: 1, name: loginHeading, exact: true }).waitFor();
      await page.screenshot({ path: `${shotDir}/login-${slug}.png` });
      await submitLogin(page);
      await page.waitForURL((u) => u.pathname + u.search === dest);
      await page.getByRole("heading", { level: 1, name: pageHeading, exact: true }).waitFor();
      const extra = check ? await check(page) : "";
      await page.screenshot({ path: `${shotDir}/landed-${slug}.png` });
      return `${rel(page)} h1 "${await h1(page).innerText()}"${extra ? `; ${extra}` : ""}`;
    });

  await resume("/dashboard/content/create", "create", "Sign in to write captions", "Write captions");
  await resume("/dashboard/content/creative", "creative", "Sign in to create images", "Create an image");
  await resume("/dashboard/calendar?view=week", "calendar-week", "Sign in to open your calendar", "Content calendar", async (page) => {
    const group = page.getByLabel("Calendar view");
    await group.and(page.locator('[data-hydrated="true"]')).waitFor();
    const week = group.getByRole("button", { name: "week", exact: true });
    assert.equal(await week.getAttribute("aria-pressed"), "true", "Week button not pressed");
    for (const other of ["month", "list"]) {
      const b = group.getByRole("button", { name: other, exact: true });
      if (await b.count()) assert.equal(await b.getAttribute("aria-pressed"), "false", `${other} also pressed`);
    }
    // Week grid when there are posts; the empty state otherwise (no view grid renders then).
    const weekGrid = page.locator("section[data-week-start]");
    const empty = page.getByRole("heading", { level: 2, name: "No content yet" });
    await weekGrid.or(empty).first().waitFor();
    if (await weekGrid.count()) {
      const days = await weekGrid.locator("time").count();
      assert.equal(days, 7, `week grid has ${days} days`);
      return `Week aria-pressed=true; week grid rendered (7 days, start ${await weekGrid.getAttribute("data-week-start")})`;
    }
    return "Week aria-pressed=true; no posts, empty state shown instead of a grid";
  });

  await journey(browser, "/login (plain)", '"Sign in" -> /dashboard Overview h1 greeting', async (page) => {
    await gotoRetry(page, origin + "/login");
    await page.getByRole("heading", { level: 1, name: "Sign in", exact: true }).waitFor();
    await page.screenshot({ path: `${shotDir}/login-plain.png` });
    await submitLogin(page);
    await page.waitForURL((u) => u.pathname === "/dashboard" && u.search === "");
    const greeting = page.getByRole("heading", { level: 1, name: /^(Good (morning|afternoon|evening)|Welcome back), / });
    await greeting.waitFor();
    const overviewLink = page.locator('a[href="/dashboard"][aria-current="page"]');
    const current = (await overviewLink.count()) ? `nav current "${(await overviewLink.first().innerText()).trim()}"` : "no aria-current Overview link";
    await page.screenshot({ path: `${shotDir}/landed-overview.png` });
    return `${rel(page)} h1 "${redact(await greeting.innerText())}"; ${current}`;
  });
} finally {
  await browser.close();
}

console.log("\n| destination | expected | observed | result |\n|---|---|---|---|");
for (const r of results) console.log(`| ${r.destination} | ${r.expected} | ${r.observed} | ${r.pass ? "pass" : "FAIL"} |`);
for (const r of results) {
  console.log(`\n${r.destination}: ${r.errors.length ? r.errors.length + " console/network issue(s)" : "no console errors or failed requests"}`);
  for (const e of r.errors) console.log(`  - ${e}`);
}
if (results.some((r) => !r.pass)) process.exitCode = 1;
