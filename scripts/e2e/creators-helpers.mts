/**
 * Shared helpers for the mocked creator scripts (creators-mocked.mts, creators-mobile.mts).
 * Every generation endpoint is answered by a route mock; nothing reaches the server.
 */
import assert from "node:assert/strict";
import type { Browser, BrowserContext, Page, Route } from "@playwright/test";

export const origin = "http://localhost:4700";

// 1x1 PNG, enough for the browser to decode a real image.
export const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

const GUARDED = [
  { method: "POST", re: /^\/api\/ai\/generate$/ },
  { method: "POST", re: /^\/api\/ai\/images\/generate$/ },
  { method: "GET", re: /^\/api\/ai\/jobs\/[^/]+$/ },
  { method: "GET", re: /^\/api\/ai\/readiness$/ },
];
const isGuarded = (path: string) => GUARDED.some((g) => g.re.test(path));

export type JobState = "QUEUED" | "RUNNING" | "SUCCESS" | "FAILED";
export interface Scenario {
  /** Response to the POST that starts a job. */
  start: { status: number; body: unknown };
  /** Job states returned by successive polls; the last one repeats. */
  polls?: JobState[];
  /** Extra job payload merged into the SUCCESS / FAILED poll. */
  final?: Record<string, unknown>;
}

export interface Tracker {
  seen: string[];
  mocked: string[];
  unmocked: string[];
  posts: number;
  polls: number;
}

export const newTracker = (): Tracker => ({ seen: [], mocked: [], unmocked: [], posts: 0, polls: 0 });

const readiness = {
  readiness: ["TEXT_GENERATION", "IMAGE_GENERATION", "VIDEO_GENERATION"].map((operation) => ({
    operation,
    label: operation,
    ready: true,
    reason: null,
    provider: "mock",
  })),
};

export async function installMocks(context: BrowserContext, scenario: Scenario, tracker: Tracker) {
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

/** Throws if any generation request was not answered by a mock. */
export function assertAllMocked(tracker: Tracker) {
  assert.deepEqual(tracker.unmocked, [], `unmocked generation requests: ${tracker.unmocked.join(", ")}`);
  const unanswered = tracker.seen.filter((key) => !tracker.mocked.includes(key));
  assert.deepEqual(unanswered, [], `requests not answered by a mock: ${unanswered.join(", ")}`);
}

/**
 * Fills a controlled textarea once React has hydrated. Before hydration the typed value
 * is dropped and a click submits natively, so wait until the character counter follows.
 */
export async function fillHydrated(page: Page, selector: string, text: string) {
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
export const headline = (page: Page, text: string) => page.locator("section p.font-display", { hasText: text });

/** Logs in once with the seeded account (from env, never printed) and returns the session. */
export async function login(browser: Browser) {
  const email = process.env.SEED_DEMO_EMAIL;
  const password = process.env.SEED_DEMO_PASSWORD;
  assert.ok(email && password, "SEED_DEMO_EMAIL / SEED_DEMO_PASSWORD missing (run with --env-file=.env)");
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
  return storageState;
}
