/**
 * Walks every page of both applications in a real browser, waits for the page
 * to actually finish rendering, and saves a full-page screenshot.
 *
 *   npx tsx --env-file-if-exists=.env scripts/e2e/screenshots.mts
 *   npx tsx --env-file-if-exists=.env scripts/e2e/screenshots.mts --mobile
 *
 * Output: screenshots/<surface>/<nn>-<route>.png plus screenshots/report.json
 * carrying per-page console errors, failed requests and timings, so the same run
 * doubles as the browser console / network audit.
 *
 * Sign-in happens through the real login form, not by injecting a cookie.
 */
import { chromium, type Browser, type ConsoleMessage, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";

const WEB = process.env.E2E_WEB_ORIGIN ?? "http://localhost:3000";
const ADMIN = process.env.E2E_ADMIN_ORIGIN ?? "http://localhost:4000";
const MOBILE = process.argv.includes("--mobile");

const DEMO_EMAIL = process.env.SEED_DEMO_EMAIL ?? "owner@bellavista.test";
const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD!;
const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL!;
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD!;

if (!DEMO_PASSWORD || !ADMIN_PASSWORD) {
  throw new Error("SEED_DEMO_PASSWORD and SEED_ADMIN_PASSWORD must be set in .env");
}

const OUT = join(process.cwd(), MOBILE ? "screenshots-mobile" : "screenshots");

const PUBLIC_ROUTES = ["/", "/login", "/signup", "/forgot-password"];

const CUSTOMER_ROUTES = [
  "/dashboard",
  "/dashboard/getting-started",
  "/dashboard/brand",
  "/dashboard/brand?tab=brain",
  "/dashboard/brand?tab=guidelines",
  "/dashboard/brand?tab=intelligence",
  "/dashboard/ai-marketing",
  "/dashboard/ai-marketing/business-profile",
  "/dashboard/ai-marketing/campaigns",
  "/dashboard/ai-marketing/create-post",
  "/dashboard/ai-marketing/product",
  "/dashboard/ai-marketing/offers",
  "/dashboard/ai-marketing/festival",
  "/dashboard/ai-marketing/hiring",
  "/dashboard/create",
  "/dashboard/create/structured",
  "/dashboard/content",
  "/dashboard/content/create",
  "/dashboard/content/creative",
  "/dashboard/calendar",
  "/dashboard/automation",
  "/dashboard/social",
  "/dashboard/analytics",
  "/dashboard/activity",
  "/dashboard/billing",
  "/dashboard/settings",
  "/dashboard/settings/billing",
];

const ADMIN_ROUTES = [
  "/login",
  "/dashboard",
  "/users",
  "/admins",
  "/plans",
  "/credits",
  "/usage",
  "/content",
  "/templates",
  "/prompts",
  "/providers",
  "/routing",
  "/feature-flags",
  "/integrations",
  "/analytics",
  "/observability",
  "/health",
  "/jobs",
  "/security",
  "/audit",
  "/system",
  "/design",
  "/testimonials",
  "/contact-requests",
];

interface PageReport {
  surface: string;
  route: string;
  url: string;
  status: number | null;
  ms: number;
  screenshot: string;
  consoleErrors: string[];
  pageErrors: string[];
  failedRequests: string[];
  badResponses: string[];
  settled: boolean;
  note?: string;
}

const reports: PageReport[] = [];

/** Noise that is not an application defect. */
function isIgnorableConsole(text: string): boolean {
  return (
    /Download the React DevTools/i.test(text) ||
    /\[Fast Refresh\]/i.test(text) ||
    /webpack-hmr|hot-update/i.test(text) ||
    /favicon\.ico/i.test(text)
  );
}

/**
 * Waits until the page has genuinely finished rendering.
 *
 * The dev server compiles routes on first request, so first paint can be
 * seconds after navigation. This waits for the network to go quiet, for any
 * loading text or skeleton to disappear, and for a real heading to be visible.
 */
async function waitForContent(page: Page): Promise<boolean> {
  let settled = true;

  try {
    await page.waitForLoadState("networkidle", { timeout: 45_000 });
  } catch {
    settled = false;
  }

  // Skeletons / spinners used across the design system.
  try {
    await page
      .locator('.animate-pulse, [aria-busy="true"], [role="progressbar"]')
      .first()
      .waitFor({ state: "hidden", timeout: 20_000 });
  } catch {
    // Either there was never one, or it is a permanent decorative pulse.
  }

  // Explicit loading copy used by the Suspense fallbacks.
  try {
    const loading = page.getByText(/^(Loading|Loading\.\.\.|Loading…)$/);
    if (await loading.count()) {
      await loading.first().waitFor({ state: "hidden", timeout: 20_000 });
    }
  } catch {
    settled = false;
  }

  // Something meaningful must be on screen.
  try {
    await page.locator("h1, h2, main, [role='alert']").first().waitFor({ state: "visible", timeout: 20_000 });
  } catch {
    settled = false;
  }

  // Let fonts, images and any late client paint finish.
  await page.waitForTimeout(900);
  try {
    await page.evaluate(() => (document as unknown as { fonts?: { ready: Promise<unknown> } }).fonts?.ready);
  } catch {
    /* not supported */
  }

  return settled;
}

async function capture(page: Page, surface: string, route: string, base: string, index: number) {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failedRequests: string[] = [];
  const badResponses: string[] = [];

  const onConsole = (msg: ConsoleMessage) => {
    if (msg.type() !== "error" && msg.type() !== "warning") return;
    const text = msg.text();
    if (isIgnorableConsole(text)) return;
    if (msg.type() === "error") consoleErrors.push(text);
  };
  const onPageError = (err: Error) => pageErrors.push(err.message);
  const onRequestFailed = (req: { url: () => string; failure: () => { errorText: string } | null }) => {
    const url = req.url();
    if (/favicon\.ico|hot-update|webpack-hmr/.test(url)) return;
    failedRequests.push(`${url} :: ${req.failure()?.errorText ?? "failed"}`);
  };
  const onResponse = (res: { status: () => number; url: () => string }) => {
    const status = res.status();
    const url = res.url();
    if (status < 400) return;
    if (/favicon\.ico|hot-update|webpack-hmr/.test(url)) return;
    badResponses.push(`${status} ${url}`);
  };

  page.on("console", onConsole);
  page.on("pageerror", onPageError);
  page.on("requestfailed", onRequestFailed as never);
  page.on("response", onResponse as never);

  const started = Date.now();
  let status: number | null = null;
  let note: string | undefined;

  try {
    const res = await page.goto(`${base}${route}`, { waitUntil: "domcontentloaded", timeout: 90_000 });
    status = res?.status() ?? null;
  } catch (error) {
    note = `navigation error: ${(error as Error).message.split("\n")[0]}`;
  }

  const settled = await waitForContent(page);
  const ms = Date.now() - started;

  const slug =
    route === "/"
      ? "root"
      : route.replace(/^\//, "").replace(/[\/?=&]/g, "-").replace(/-+/g, "-").replace(/-$/, "");
  const file = `${String(index).padStart(2, "0")}-${slug}.png`;
  const dir = join(OUT, surface);
  mkdirSync(dir, { recursive: true });

  try {
    await page.screenshot({ path: join(dir, file), fullPage: true, animations: "disabled" });
  } catch (error) {
    note = `${note ? `${note}; ` : ""}screenshot error: ${(error as Error).message.split("\n")[0]}`;
  }

  page.off("console", onConsole);
  page.off("pageerror", onPageError);
  page.off("requestfailed", onRequestFailed as never);
  page.off("response", onResponse as never);

  reports.push({
    surface,
    route,
    url: page.url(),
    status,
    ms,
    screenshot: `${surface}/${file}`,
    consoleErrors,
    pageErrors,
    failedRequests,
    badResponses,
    settled,
    note,
  });

  const flags = [
    consoleErrors.length ? `${consoleErrors.length} console` : "",
    pageErrors.length ? `${pageErrors.length} pageerror` : "",
    badResponses.length ? `${badResponses.length} http>=400` : "",
    failedRequests.length ? `${failedRequests.length} netfail` : "",
    settled ? "" : "not-settled",
    note ?? "",
  ]
    .filter(Boolean)
    .join(", ");
  console.log(`  ${String(index).padStart(2, "0")} ${surface}${route}  ${ms}ms${flags ? `  [${flags}]` : ""}`);
}

async function run() {
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });

  const browser: Browser = await chromium.launch();
  const context = await browser.newContext(
    MOBILE
      ? { viewport: { width: 393, height: 851 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
      : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }
  );
  context.setDefaultTimeout(45_000);
  const page = await context.newPage();

  console.log(`\nViewport: ${MOBILE ? "mobile 393x851" : "desktop 1440x900"}`);

  // ------------------------------------------------------------ public ----
  console.log("\n=== public ===");
  let i = 1;
  for (const route of PUBLIC_ROUTES) {
    await capture(page, "public", route, WEB, i++);
  }

  // ------------------------------------------------- customer sign-in -----
  console.log("\n=== customer sign-in ===");
  await page.goto(`${WEB}/login`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await waitForContent(page);
  await page.fill("#email", DEMO_EMAIL);
  await page.fill("#password", DEMO_PASSWORD);
  await Promise.all([
    page.waitForURL(/\/dashboard/, { timeout: 90_000 }).catch(() => undefined),
    page.click('button[type="submit"]'),
  ]);
  await waitForContent(page);
  const signedIn = /\/dashboard/.test(page.url());
  console.log(`  signed in as ${DEMO_EMAIL}: ${signedIn ? "yes" : `NO (at ${page.url()})`}`);
  if (!signedIn) {
    await page.screenshot({ path: join(OUT, "customer-signin-failed.png"), fullPage: true });
    throw new Error(`customer sign-in failed, landed on ${page.url()}`);
  }

  console.log("\n=== customer ===");
  i = 1;
  for (const route of CUSTOMER_ROUTES) {
    await capture(page, "customer", route, WEB, i++);
  }

  // ---------------------------------------------------- admin sign-in -----
  console.log("\n=== admin ===");
  const adminContext = await browser.newContext(
    MOBILE
      ? { viewport: { width: 393, height: 851 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
      : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }
  );
  adminContext.setDefaultTimeout(45_000);
  const adminPage = await adminContext.newPage();

  i = 1;
  await capture(adminPage, "admin", "/login", ADMIN, i++);

  await adminPage.fill("#admin-email", ADMIN_EMAIL);
  await adminPage.fill("#admin-password", ADMIN_PASSWORD);
  await Promise.all([
    adminPage.waitForURL(/\/(dashboard)?$|\/dashboard/, { timeout: 90_000 }).catch(() => undefined),
    adminPage.click('button[type="submit"]'),
  ]);
  await waitForContent(adminPage);
  const adminIn = !/\/login/.test(adminPage.url());
  console.log(`  signed in as ${ADMIN_EMAIL}: ${adminIn ? "yes" : `NO (at ${adminPage.url()})`}`);
  if (!adminIn) {
    await adminPage.screenshot({ path: join(OUT, "admin-signin-failed.png"), fullPage: true });
    throw new Error(`admin sign-in failed, landed on ${adminPage.url()}`);
  }

  for (const route of ADMIN_ROUTES.filter((r) => r !== "/login")) {
    await capture(adminPage, "admin", route, ADMIN, i++);
  }

  await browser.close();

  // ------------------------------------------------------------ report ----
  writeFileSync(
    join(OUT, "report.json"),
    JSON.stringify({ generatedAt: new Date().toISOString(), viewport: MOBILE ? "mobile" : "desktop", pages: reports }, null, 2)
  );

  const withConsole = reports.filter((r) => r.consoleErrors.length || r.pageErrors.length);
  const withHttp = reports.filter((r) => r.badResponses.length);
  const notSettled = reports.filter((r) => !r.settled);
  const slow = [...reports].sort((a, b) => b.ms - a.ms).slice(0, 10);

  console.log(`\n=== summary (${reports.length} pages) ===`);
  console.log(`  screenshots: ${OUT}`);
  console.log(`  pages with console/page errors: ${withConsole.length}`);
  for (const r of withConsole) {
    console.log(`    ${r.surface}${r.route}`);
    for (const e of [...r.pageErrors, ...r.consoleErrors].slice(0, 4)) console.log(`       - ${e.slice(0, 200)}`);
  }
  console.log(`  pages with HTTP >= 400: ${withHttp.length}`);
  for (const r of withHttp) console.log(`    ${r.surface}${r.route} -> ${r.badResponses.slice(0, 4).join(" | ")}`);
  console.log(`  pages that did not fully settle: ${notSettled.length}`);
  for (const r of notSettled) console.log(`    ${r.surface}${r.route}${r.note ? ` (${r.note})` : ""}`);
  console.log("  slowest pages:");
  for (const r of slow) console.log(`    ${r.ms}ms  ${r.surface}${r.route}`);
}

await run();
