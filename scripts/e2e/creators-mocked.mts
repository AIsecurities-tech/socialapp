/**
 * Mocked browser test for the caption creator (/dashboard/content/create) and the
 * image creator (/dashboard/content/creative) against the dev server on port 4700.
 *
 * Every generation endpoint is answered by page routes, so nothing is generated and
 * no credits are spent: POST /api/ai/generate, POST /api/ai/images/generate,
 * GET /api/ai/jobs/:id and GET /api/ai/readiness. The run fails if any request to
 * those paths was not answered by a mock.
 *
 * Credentials come from SEED_DEMO_EMAIL / SEED_DEMO_PASSWORD and are never printed.
 * Run: node --env-file=.env --import tsx scripts/e2e/creators-mocked.mts
 */
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium, type Browser, type BrowserContext, type Page, type Route } from "@playwright/test";

const origin = "http://localhost:4700";
const shotDir = "redesign-check/wf4";
const email = process.env.SEED_DEMO_EMAIL;
const password = process.env.SEED_DEMO_PASSWORD;
assert.ok(email && password, "SEED_DEMO_EMAIL / SEED_DEMO_PASSWORD missing (run with --env-file=.env)");
mkdirSync(shotDir, { recursive: true });

// 1x1 PNG, enough for the browser to decode a real image.
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

const GUARDED = [
  { method: "POST", re: /^\/api\/ai\/generate$/ },
  { method: "POST", re: /^\/api\/ai\/images\/generate$/ },
  { method: "GET", re: /^\/api\/ai\/jobs\/[^/]+$/ },
  { method: "GET", re: /^\/api\/ai\/readiness$/ },
];
const isGuarded = (path: string) => GUARDED.some((g) => g.re.test(path));

type JobState = "QUEUED" | "RUNNING" | "SUCCESS" | "FAILED";
interface Scenario {
  /** Response to the POST that starts a job. */
  start: { status: number; body: unknown };
  /** Job states returned by successive polls; the last one repeats. */
  polls?: JobState[];
  /** Extra job payload merged into the SUCCESS / FAILED poll. */
  final?: Record<string, unknown>;
}

interface Tracker {
  seen: string[];
  mocked: string[];
  unmocked: string[];
  posts: number;
  polls: number;
}

const readiness = {
  readiness: ["TEXT_GENERATION", "IMAGE_GENERATION", "VIDEO_GENERATION"].map((operation) => ({
    operation,
    label: operation,
    ready: true,
    reason: null,
    provider: "mock",
  })),
};

async function installMocks(context: BrowserContext, scenario: Scenario, tracker: Tracker) {
  context.on("request", (request) => {
    const path = new URL(request.url()).pathname;
    if (isGuarded(path)) tracker.seen.push(`${request.method()} ${path}`);
  });
  const json = (route: Route, status: number, body: unknown) =>
    route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });

  await context.route(/\/api\/ai\//, async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const key = `${request.method()} ${path}`;
    if (!isGuarded(path)) return route.continue();
    if (request.method() === "GET" && path === "/api/ai/readiness") {
      tracker.mocked.push(key);
      return json(route, 200, readiness);
    }
    if (request.method() === "POST" && (path === "/api/ai/generate" || path === "/api/ai/images/generate")) {
      tracker.mocked.push(key);
      tracker.posts++;
      return json(route, scenario.start.status, scenario.start.body);
    }
    const job = /^\/api\/ai\/jobs\/([^/]+)$/.exec(path);
    if (request.method() === "GET" && job) {
      tracker.mocked.push(key);
      const states = scenario.polls ?? ["SUCCESS"];
      const state = states[Math.min(tracker.polls, states.length - 1)];
      tracker.polls++;
      const done = state === "SUCCESS" || state === "FAILED";
      return json(route, 200, {
        job: { id: decodeURIComponent(job[1]), status: state, attempts: 1 },
        post: null,
        ...(done ? scenario.final : {}),
      });
    }
    // A guarded path with an unexpected method: never let it reach the server.
    tracker.unmocked.push(key);
    return route.abort();
  });
}

type Result = { creator: string; name: string; pass: boolean; note?: string; consoleErrors: string[] };
const results: Result[] = [];

async function runCase(
  browser: Browser,
  storageState: Awaited<ReturnType<BrowserContext["storageState"]>>,
  creator: "caption" | "image",
  name: string,
  scenario: Scenario,
  fn: (page: Page, tracker: Tracker) => Promise<string | void>
) {
  // ONLY=caption-success runs a subset while debugging.
  if (process.env.ONLY && !`${creator}-${name}`.includes(process.env.ONLY)) return;
  const context = await browser.newContext({ storageState, viewport: { width: 1280, height: 900 }, serviceWorkers: "block" });
  const tracker: Tracker = { seen: [], mocked: [], unmocked: [], posts: 0, polls: 0 };
  await installMocks(context, scenario, tracker);
  const page = await context.newPage();
  page.setDefaultTimeout(60_000);
  page.setDefaultNavigationTimeout(180_000);
  const consoleErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text().slice(0, 300));
  });
  page.on("pageerror", (error) => consoleErrors.push(`pageerror: ${error.message.slice(0, 300)}`));
  const path = creator === "caption" ? "/dashboard/content/create" : "/dashboard/content/creative";
  try {
    await page.goto(origin + path, { waitUntil: "domcontentloaded" });
    assert.ok(!/\/login/.test(page.url()), "redirected to login; stored session not accepted");
    await page.getByRole("heading", { level: 1 }).waitFor();
    const note = await fn(page, tracker);
    await page.screenshot({ path: `${shotDir}/${creator}-${name}.png`, fullPage: true });
    assert.deepEqual(tracker.unmocked, [], `unmocked generation requests: ${tracker.unmocked.join(", ")}`);
    const unanswered = tracker.seen.filter((key) => !tracker.mocked.includes(key));
    assert.deepEqual(unanswered, [], `requests not answered by a mock: ${unanswered.join(", ")}`);
    results.push({ creator, name, pass: true, note: note || undefined, consoleErrors });
  } catch (error) {
    await page.screenshot({ path: `${shotDir}/${creator}-${name}-FAILED.png`, fullPage: true }).catch(() => undefined);
    results.push({ creator, name, pass: false, note: (error as Error).message.split("\n")[0], consoleErrors });
  } finally {
    await context.close();
  }
}

/**
 * Fills a controlled textarea once React has hydrated. Before hydration the typed value
 * is dropped and a click submits natively, so wait until the character counter follows.
 */
async function fillHydrated(page: Page, selector: string, text: string) {
  const counter = page.locator(`${selector}-help span[aria-hidden="true"]`);
  for (let attempt = 0; attempt < 60; attempt++) {
    // Clear first: React ignores an input event whose value matches what it saw at hydration.
    await page.locator(selector).fill("");
    await page.locator(selector).fill(text);
    if ((await counter.textContent())?.startsWith(`${text.length}/`)) {
      await page.waitForTimeout(300);
      if ((await page.locator(selector).inputValue()) === text) return;
    }
    await page.waitForTimeout(1000);
  }
  const fiber = await page.locator(selector).evaluate((el) => Object.keys(el).some((k) => k.startsWith("__reactFiber")));
  throw new Error(`${selector} never hydrated (react attached: ${fiber}, counter: ${await counter.textContent()})`);
}

/** The visible progress headline (the sr-only live region repeats the same text). */
const headline = (page: Page, text: string) => page.locator("section p.font-display", { hasText: text });

const browser = await chromium.launch();
try {
  // Log in once; every case reuses this session.
  const loginContext = await browser.newContext({ serviceWorkers: "block" });
  const loginPage = await loginContext.newPage();
  loginPage.setDefaultTimeout(180_000);
  // A click before React hydrates submits the form natively; retry until the API call is seen.
  let loginStatus = 0;
  for (let attempt = 1; attempt <= 4 && loginStatus !== 200; attempt++) {
    await loginPage.goto(origin + "/login", { waitUntil: "load" });
    await loginPage.waitForTimeout(attempt * 3000);
    await loginPage.getByLabel("Email address").fill(email);
    await loginPage.locator("#password").fill(password);
    const response = loginPage
      .waitForResponse((r) => r.url().endsWith("/api/auth/login") && r.request().method() === "POST", { timeout: 30_000 })
      .catch(() => null);
    await loginPage.getByRole("button", { name: /^sign in/i }).click();
    loginStatus = (await response)?.status() ?? 0;
    console.log(`login attempt ${attempt}: ${loginStatus || "no API call"}`);
  }
  assert.equal(loginStatus, 200, "login failed");
  await loginPage.waitForURL(/\/dashboard/, { waitUntil: "commit" });
  const storageState = await loginContext.storageState();
  await loginContext.close();
  console.log("logged in");

  // ---------- Caption creator ----------
  const captionStart = { status: 202, body: { jobId: "mock-caption-job", status: "QUEUED" } };
  const captionPost = {
    post: {
      id: "mock-post-caption",
      variants: [
        { id: "v1", platform: "INSTAGRAM", caption: "Mock caption: brunch is back this Saturday.", hashtags: ["brunch"], language: "en", isSelected: true },
      ],
    },
  };
  const brief = "Our new weekend brunch menu";
  const fillBrief = (page: Page, text = brief) => fillHydrated(page, "#objective", text);
  const captionButton = (page: Page, label: string) => page.getByRole("button", { name: label, exact: true });

  await runCase(browser, storageState, "caption", "validation", { start: captionStart }, async (page, tracker) => {
    await fillBrief(page, "ab");
    await captionButton(page, "Generate · 1 credit").click();
    await page.locator("#objective-error").getByText("Use at least 3 characters.").waitFor();
    assert.equal(await page.locator("#objective").inputValue(), "ab", "input not kept");
    assert.equal(await page.locator("#objective").getAttribute("aria-invalid"), "true");
    assert.equal(tracker.posts, 0, "request sent despite validation error");
  });

  await runCase(browser, storageState, "caption", "success", { start: captionStart, polls: ["QUEUED", "RUNNING", "SUCCESS"], final: captionPost }, async (page) => {
    await fillBrief(page);
    await captionButton(page, "Generate · 1 credit").click();
    await headline(page, "Waiting in line…").waitFor();
    await headline(page, "Writing your caption…").waitFor();
    await page.getByRole("heading", { name: "Your caption is ready" }).waitFor();
    const editor = page.locator("#caption-edit");
    assert.equal(await editor.inputValue(), "Mock caption: brunch is back this Saturday.");
    await editor.fill("Edited caption");
    assert.equal(await editor.inputValue(), "Edited caption", "caption not editable");
    await page.getByRole("button", { name: "Save choice and review in Content" }).waitFor();
  });

  await runCase(browser, storageState, "caption", "job-failed", { start: captionStart, polls: ["RUNNING", "FAILED"], final: { code: "GENERATION_FAILED" } }, async (page) => {
    await fillBrief(page);
    await captionButton(page, "Generate · 1 credit").click();
    const alert = page.getByRole("alert").filter({ hasText: "We couldn't write your captions" });
    await alert.getByText("Generation failed without creating anything. Try again.").waitFor();
    await captionButton(page, "Try again · 1 credit").waitFor();
    assert.equal(await page.locator("#objective").inputValue(), brief, "input not kept after failure");
    assert.equal(await page.getByRole("heading", { name: "Your caption is ready" }).count(), 0, "success shown for failed job");
  });

  await runCase(browser, storageState, "caption", "credits-402", { start: { status: 402, body: { error: "Insufficient credits", code: "INSUFFICIENT_CREDITS" } } }, async (page, tracker) => {
    await fillBrief(page);
    await captionButton(page, "Generate · 1 credit").click();
    await page.getByText("You're out of credits. See Billing.").waitFor();
    const billing = page.getByRole("link", { name: /Go to Billing/ });
    assert.equal(await billing.getAttribute("href"), "/dashboard/billing");
    assert.equal(await page.locator("#objective").inputValue(), brief);
    assert.equal(tracker.polls, 0, "polled a job that never started");
  });

  await runCase(browser, storageState, "caption", "cancel", { start: captionStart, polls: ["QUEUED"] }, async (page, tracker) => {
    await fillBrief(page);
    await captionButton(page, "Generate · 1 credit").click();
    await headline(page, "Waiting in line…").waitFor();
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await page.getByText("You stopped following this request").waitFor();
    await page.getByText(/keeps running on our side/).waitFor();
    const pollsAtCancel = tracker.polls;
    await page.waitForTimeout(3500);
    assert.equal(tracker.polls, pollsAtCancel, "kept polling after Cancel");
    assert.equal(await page.locator("#objective").inputValue(), brief);
    return `polls before cancel: ${pollsAtCancel}`;
  });

  // ---------- Image creator ----------
  const imageStart = { status: 202, body: { jobId: "mock-image-job", status: "QUEUED" } };
  const prompt = "A blue ceramic coffee cup on pale stone";
  const fillPrompt = (page: Page, text = prompt) => fillHydrated(page, "#image-prompt", text);
  const imageButton = (page: Page, label: string) => page.getByRole("button", { name: label, exact: true });

  await runCase(browser, storageState, "image", "validation", { start: imageStart }, async (page, tracker) => {
    await fillPrompt(page, "short");
    await imageButton(page, "Generate · 5 credits").click();
    await page.locator("#image-prompt-error").getByText("Describe the image in at least 8 characters.").waitFor();
    assert.equal(await page.locator("#image-prompt").inputValue(), "short", "input not kept");
    assert.equal(tracker.posts, 0, "request sent despite validation error");
  });

  await runCase(
    browser,
    storageState,
    "image",
    "success",
    { start: imageStart, polls: ["QUEUED", "RUNNING", "SUCCESS"], final: { post: { id: "mock-post-image", media: [{ id: "m1", url: PNG, provider: "mock" }] } } },
    async (page) => {
      await fillPrompt(page);
      await imageButton(page, "Generate · 5 credits").click();
      await headline(page, "Waiting in line…").waitFor();
      await headline(page, "Creating your image…").waitFor();
      await page.getByRole("heading", { name: "Your image is ready" }).waitFor();
      const img = page.getByRole("img", { name: `Generated image: ${prompt}` });
      await img.waitFor();
      await page.waitForFunction((el) => (el as HTMLImageElement).complete, await img.elementHandle());
      const natural = await img.evaluate((el) => (el as HTMLImageElement).naturalWidth);
      assert.ok(natural > 0, "preview image did not load");
      assert.equal(await img.getAttribute("src"), PNG);
    }
  );

  await runCase(
    browser,
    storageState,
    "image",
    "success-no-url",
    { start: imageStart, polls: ["RUNNING", "SUCCESS"], final: { post: { id: "mock-post-image", media: [{ id: "m1", url: "", provider: "mock" }] } } },
    async (page) => {
      await fillPrompt(page);
      await imageButton(page, "Generate · 5 credits").click();
      await page.getByText(/The image finished but no file came back/).waitFor();
      assert.equal(await page.getByRole("heading", { name: "Your image is ready" }).count(), 0, "success shown without an image");
      assert.equal(await page.getByRole("img", { name: /Generated image/ }).count(), 0, "preview rendered without a URL");
      assert.equal(await page.locator("#image-prompt").inputValue(), prompt, "input not kept");
    }
  );

  await runCase(browser, storageState, "image", "job-failed", { start: imageStart, polls: ["RUNNING", "FAILED"], final: { code: "GENERATION_FAILED" } }, async (page) => {
    await fillPrompt(page);
    await imageButton(page, "Generate · 5 credits").click();
    const alert = page.getByRole("alert").filter({ hasText: "We couldn't create your image" });
    await alert.getByText("Generation failed without creating anything. Try again.").waitFor();
    await imageButton(page, "Try again · 5 credits").waitFor();
    assert.equal(await page.locator("#image-prompt").inputValue(), prompt, "input not kept after failure");
  });

  await runCase(browser, storageState, "image", "credits-402", { start: { status: 402, body: { error: "Insufficient credits", code: "INSUFFICIENT_CREDITS" } } }, async (page, tracker) => {
    await fillPrompt(page);
    await imageButton(page, "Generate · 5 credits").click();
    await page.getByText("You're out of credits. See Billing.").waitFor();
    assert.equal(await page.getByRole("link", { name: /Go to Billing/ }).getAttribute("href"), "/dashboard/billing");
    assert.equal(await page.locator("#image-prompt").inputValue(), prompt);
    assert.equal(tracker.polls, 0, "polled a job that never started");
  });

  await runCase(browser, storageState, "image", "cancel", { start: imageStart, polls: ["RUNNING"] }, async (page, tracker) => {
    await fillPrompt(page);
    await imageButton(page, "Generate · 5 credits").click();
    await headline(page, "Creating your image…").waitFor();
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await page.getByText("You stopped following this request").waitFor();
    await page.getByText(/keeps running on our side/).waitFor();
    const pollsAtCancel = tracker.polls;
    await page.waitForTimeout(3500);
    assert.equal(tracker.polls, pollsAtCancel, "kept polling after Cancel");
    assert.equal(await page.locator("#image-prompt").inputValue(), prompt);
    return `polls before cancel: ${pollsAtCancel}`;
  });

  await runCase(
    browser,
    storageState,
    "image",
    "feature-disabled",
    { start: { status: 403, body: { error: "Image generation is disabled for this workspace.", code: "FEATURE_DISABLED" } } },
    async (page, tracker) => {
      await fillPrompt(page);
      await imageButton(page, "Generate · 5 credits").click();
      await page.getByRole("heading", { name: "Image creation isn't available yet" }).waitFor();
      await page.getByText("Image generation is turned off for your workspace.").waitFor();
      await page.getByText(/Ask your workspace admin to turn on image generation/).waitFor();
      assert.equal(tracker.polls, 0, "polled a job that never started");
    }
  );
} finally {
  await browser.close();
}

for (const r of results) {
  console.log(`${r.pass ? "PASS" : "FAIL"} ${r.creator} ${r.name}${r.note ? " | " + r.note : ""}`);
  for (const e of r.consoleErrors) console.log(`    console: ${e}`);
}
if (results.some((r) => !r.pass)) process.exitCode = 1;
