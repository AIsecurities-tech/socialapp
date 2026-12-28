/**
 * Negative login paths against the dev server on http://localhost:4700 (task 3.2):
 * protected refresh while signed out, one invalid password, and logout.
 *
 * Credentials come from SEED_DEMO_EMAIL / SEED_DEMO_PASSWORD in the environment and are
 * never printed. Budget: exactly 1 wrong password and 1 successful login.
 * Run: node --env-file=.env --import tsx scripts/e2e/login-negative.mts
 */
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdirSync } from "node:fs";
import { chromium, type Browser, type BrowserContext, type Page } from "@playwright/test";

const origin = process.env.LOGIN_E2E_ORIGIN ?? "http://localhost:4700";
const shotDir = "redesign-check/wf2";
const COOKIE = "socialapp_session";
const email = process.env.SEED_DEMO_EMAIL;
const password = process.env.SEED_DEMO_PASSWORD;
assert.ok(email && password, "SEED_DEMO_EMAIL / SEED_DEMO_PASSWORD missing from env");
let wrongPassword = `wrong-${randomBytes(9).toString("hex")}`;
while (wrongPassword === password) wrongPassword = `wrong-${randomBytes(9).toString("hex")}`;
mkdirSync(shotDir, { recursive: true });

type Result = { name: string; expected: string; observed: string; pass: boolean; errors: string[] };
const results: Result[] = [];

function redact(text: string) {
  let out = text;
  for (const secret of [email!, password!, wrongPassword, encodeURIComponent(email!), encodeURIComponent(password!)]) {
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

/** Waits for hydration (submit enabled), then fills and submits. Returns the login API response. */
async function submitLogin(page: Page, pass: string) {
  const button = page.getByRole("button", { name: /^sign in/i });
  await button.waitFor();
  await page.waitForFunction(() => !(document.querySelector('button[type="submit"]') as HTMLButtonElement | null)?.disabled);
  await page.getByLabel("Email address").fill(email!);
  await page.locator("#password").fill(pass);
  const [response] = await Promise.all([
    page.waitForResponse((r) => new URL(r.url()).pathname === "/api/auth/login" && r.request().method() === "POST"),
    button.click(),
  ]);
  return response;
}

const hasSessionCookie = async (context: BrowserContext) =>
  (await context.cookies(origin)).some((c) => c.name === COOKIE && c.value !== "");

/** Raw middleware response for a path, without following redirects. */
async function rawRedirect(context: BrowserContext, path: string) {
  const res = await context.request.get(origin + path, { maxRedirects: 0 });
  const location = res.headers()["location"] ?? "";
  const loc = location ? new URL(location, origin) : null;
  return { status: res.status(), location: loc ? loc.pathname + loc.search : "(none)", next: loc?.searchParams.get("next") ?? null };
}

async function run(browser: Browser, name: string, expected: string, fn: (page: Page, context: BrowserContext) => Promise<string>) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: "block" });
  const page = await context.newPage();
  page.setDefaultTimeout(120_000);
  page.setDefaultNavigationTimeout(120_000);
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`console: ${redact(m.text()).split("\n")[0].slice(0, 160)}`);
  });
  page.on("pageerror", (e) => errors.push(`pageerror: ${redact(e.message).slice(0, 200)}`));
  page.on("requestfailed", (r) => {
    const failure = r.failure()?.errorText ?? "";
    if (failure.includes("ERR_ABORTED")) return;
    errors.push(`requestfailed: ${r.method()} ${redact(new URL(r.url()).pathname)} ${failure}`);
  });
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(`http ${r.status()}: ${r.request().method()} ${redact(new URL(r.url()).pathname)}`);
  });
  const started = Date.now();
  console.log(`${name} start`);
  try {
    results.push({ name, expected, observed: await fn(page, context), pass: true, errors });
  } catch (e) {
    await page.screenshot({ path: `${shotDir}/fail-neg-${name.replace(/[^a-z0-9]+/gi, "-")}.png`, fullPage: true }).catch(() => undefined);
    results.push({ name, expected, observed: `${rel(page)} | ${redact((e as Error).message.split("\n")[0])}`, pass: false, errors });
  } finally {
    console.log(`${name} done in ${Math.round((Date.now() - started) / 1000)}s`);
    await context.close();
  }
}

const browser = await chromium.launch();
try {
  // 1. Signed out, open a protected page with a multi-key query, then reload the login page.
  const calendarDest = "/dashboard/calendar?view=week&date=2027-01-15";
  await run(
    browser,
    "protected refresh (signed out)",
    `${calendarDest} -> /login?next=<full query>; reload keeps next`,
    async (page, context) => {
      const raw = await rawRedirect(context, calendarDest);
      assert.ok([302, 303, 307, 308].includes(raw.status), `middleware status ${raw.status}`);
      assert.equal(raw.next, calendarDest, `middleware next was ${raw.next}`);
      await gotoRetry(page, origin + calendarDest);
      await page.waitForURL(/\/login\?/);
      assert.equal(new URL(page.url()).searchParams.get("next"), calendarDest);
      await page.getByRole("heading", { level: 1, name: "Sign in to open your calendar", exact: true }).waitFor();
      await page.reload({ waitUntil: "domcontentloaded" });
      assert.equal(new URL(page.url()).pathname, "/login");
      assert.equal(new URL(page.url()).searchParams.get("next"), calendarDest, "next lost on reload");
      await page.getByRole("heading", { level: 1, name: "Sign in to open your calendar", exact: true }).waitFor();
      await page.screenshot({ path: `${shotDir}/neg-protected-refresh.png` });
      return `middleware ${raw.status} -> ${raw.location}; after reload ${rel(page)}, h1 "Sign in to open your calendar"`;
    },
  );

  // 2. One wrong password.
  const createDest = "/dashboard/content/create";
  await run(
    browser,
    "invalid password",
    `alert "Invalid email or password"; stays on /login?next=${createDest}; password cleared, email kept`,
    async (page, context) => {
      await gotoRetry(page, `${origin}/login?next=${encodeURIComponent(createDest)}`);
      const response = await submitLogin(page, wrongPassword);
      assert.equal(response.status(), 401, `login API returned ${response.status()}`);
      // Next's route announcer also has role="alert"; target the form's alert.
      const alert = page.locator('#login-error[role="alert"]');
      await alert.waitFor();
      const alertText = (await alert.innerText()).trim();
      assert.equal(alertText, "Invalid email or password");
      const button = page.getByRole("button", { name: /^sign in/i });
      await page.waitForFunction(() => !(document.querySelector('button[type="submit"]') as HTMLButtonElement | null)?.disabled);
      assert.equal((await button.innerText()).replace(/\s*→\s*$/, "").trim(), "Sign in");
      const u = new URL(page.url());
      assert.equal(u.pathname, "/login");
      assert.equal(u.searchParams.get("next"), createDest, `next was ${u.searchParams.get("next")}`);
      assert.equal(await page.locator("#password").inputValue(), "", "password not cleared");
      assert.equal(await page.getByLabel("Email address").inputValue(), email, "email not kept");
      assert.equal(await page.locator("#password").getAttribute("aria-invalid"), "true");
      const focused = await page.evaluate(() => document.activeElement?.getAttribute("role"));
      assert.equal(await hasSessionCookie(context), false, "session cookie set after failed login");
      await page.screenshot({ path: `${shotDir}/neg-invalid-password.png` });
      return `401, alert "${alertText}" (focus on ${focused ?? "?"}); ${rel(page)}; password "", email kept; no session cookie`;
    },
  );

  // 3. One successful login, then the dashboard header's Sign out control.
  await run(
    browser,
    "logout",
    "Sign out -> public /login; session cookie gone; GET /dashboard -> /login?next=%2Fdashboard",
    async (page, context) => {
      await gotoRetry(page, origin + "/login");
      const response = await submitLogin(page, password!);
      assert.equal(response.status(), 200, `login API returned ${response.status()}`);
      await page.waitForURL((u) => u.pathname === "/dashboard");
      assert.equal(await hasSessionCookie(context), true, "no session cookie after login");
      const signOut = page.locator("header").getByRole("button", { name: "Sign out", exact: true });
      await signOut.waitFor();
      const [logoutRes] = await Promise.all([
        page.waitForResponse((r) => new URL(r.url()).pathname === "/api/auth/logout" && r.request().method() === "POST"),
        signOut.click(),
      ]);
      assert.equal(logoutRes.status(), 200, `logout API returned ${logoutRes.status()}`);
      await page.waitForURL((u) => !u.pathname.startsWith("/dashboard"));
      await page.getByRole("heading", { level: 1, name: "Sign in", exact: true }).waitFor();
      const landed = rel(page);
      assert.equal(await hasSessionCookie(context), false, "session cookie still present after logout");
      const raw = await rawRedirect(context, "/dashboard");
      assert.ok([302, 303, 307, 308].includes(raw.status), `GET /dashboard status ${raw.status}`);
      assert.equal(raw.location, "/login?next=%2Fdashboard");
      // Browser back / direct open must not show the dashboard either.
      await gotoRetry(page, origin + "/dashboard");
      await page.waitForURL((u) => u.pathname === "/login");
      assert.equal(new URL(page.url()).search, "?next=%2Fdashboard");
      await page.screenshot({ path: `${shotDir}/neg-logout.png` });
      return `logout 200 -> ${landed} (h1 "Sign in"); cookie gone; GET /dashboard ${raw.status} -> ${raw.location}; browser -> ${rel(page)}`;
    },
  );
} finally {
  await browser.close();
}

console.log("\n| case | expected | observed | result |\n|---|---|---|---|");
for (const r of results) console.log(`| ${r.name} | ${r.expected} | ${r.observed} | ${r.pass ? "pass" : "FAIL"} |`);
for (const r of results) {
  console.log(`\n${r.name}: ${r.errors.length ? r.errors.length + " console/network issue(s)" : "no console errors or failed requests"}`);
  for (const e of r.errors) console.log(`  - ${e}`);
}
if (results.some((r) => !r.pass)) process.exitCode = 1;
