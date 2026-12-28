// W4a browser check. Every /api/ai/** request is answered by page.route; nothing reaches a real provider.
import { chromium } from "playwright";
import fs from "node:fs";

const env = Object.fromEntries(
  fs.readFileSync(".env", "utf8").split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => {
    const i = l.indexOf("=");
    return [l.slice(0, i), l.slice(i + 1).replace(/^["']|["']$/g, "")];
  })
);
const base = "http://127.0.0.1:4700";
const out = "redesign-check/w4a";
const T = 240000;
const only = process.argv[2] ?? "";
const png = fs.readFileSync("redesign-check/hero-mobile.png");

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
// Hard guard: any AI call that a scenario does not answer is refused here, never forwarded.
await ctx.route("**/api/ai/**", (route) => route.fulfill({ status: 599, contentType: "application/json", body: JSON.stringify({ error: "unmocked (w4a guard)" }) }));
await ctx.route("**/w4a-mock/**", (route) => route.fulfill({ status: 200, contentType: "image/png", body: png }));

const lp = await ctx.newPage();
for (let attempt = 1; attempt <= 6; attempt++) {
  try {
    await lp.goto(base + "/login", { waitUntil: "load", timeout: T });
    await lp.fill('input[name="email"]', env.SEED_DEMO_EMAIL);
    await lp.fill('input[name="password"]', env.SEED_DEMO_PASSWORD);
    await lp.click('button[type="submit"]');
    await lp.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 60000 });
    break;
  } catch (e) {
    console.log("login retry", attempt, String(e).slice(0, 120));
    await lp.waitForTimeout(15000);
  }
}
console.log("logged in:", !lp.url().includes("/login"));
await lp.close();

const results = [];
const json = (route, status, body) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });

async function scenario(name, { path, width, mock, act }) {
  if (only && !name.includes(only)) return;
  const page = await ctx.newPage();
  await page.setViewportSize({ width, height: width < 500 ? 844 : 900 });
  const errors = [];
  const aiCalls = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 300)); });
  page.on("pageerror", (e) => errors.push("pageerror " + e.message.slice(0, 300)));
  page.on("request", (r) => { if (r.url().includes("/api/ai/")) aiCalls.push(r.method() + " " + new URL(r.url()).pathname); });
  await page.route("**/api/ai/**", mock);
  const notes = {};
  const overflow = async () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const shot = async (label) => {
    const o = await overflow();
    notes[`overflow:${label}`] = o;
    await page.screenshot({ path: `${out}/${name}-${label}.png`, fullPage: true });
  };
  try {
    await page.goto(base + path, { waitUntil: "load", timeout: T });
    await page.locator("h1").first().waitFor({ timeout: T });
    await page.waitForTimeout(1500);
    await act(page, { shot, notes, overflow });
  } catch (e) {
    notes.failure = String(e).slice(0, 400);
    await page.screenshot({ path: `${out}/${name}-FAIL.png`, fullPage: true }).catch(() => {});
  }
  // Mocked 4xx/5xx responses make Chrome log "Failed to load resource"; those are expected here.
  const unexpected = errors.filter((e) => !/Failed to load resource: the server responded with a status of (400|402|403|503)/.test(e));
  results.push({ name, width, notes, aiCalls, consoleErrors: unexpected, expectedNetworkErrors: errors.length - unexpected.length });
  console.log(JSON.stringify(results.at(-1)));
  await page.close();
}

const ready = { readiness: [
  { operation: "TEXT_GENERATION", label: "Caption and copy generation", ready: true, reason: null },
  { operation: "IMAGE_GENERATION", label: "Image generation", ready: true, reason: null },
  { operation: "VIDEO_GENERATION", label: "Video generation", ready: true, reason: null },
] };
const imageNotReady = { readiness: ready.readiness.map((r) => r.operation === "IMAGE_GENERATION" ? { ...r, ready: false, reason: "No provider route" } : r) };

function jobFlow(post) {
  let polls = 0;
  return async (route) => {
    const req = route.request();
    const p = new URL(req.url()).pathname;
    if (p === "/api/ai/readiness") return json(route, 200, ready);
    if (req.method() === "POST" && (p === "/api/ai/generate" || p === "/api/ai/images/generate")) return json(route, 202, { jobId: "job-mock-w4a", status: "QUEUED" });
    if (p.startsWith("/api/ai/jobs/")) {
      polls += 1;
      if (polls <= 3) return json(route, 200, { job: { id: "job-mock-w4a", status: "RUNNING", attempts: 1 }, post: null });
      return json(route, 200, { job: { id: "job-mock-w4a", status: "SUCCESS", attempts: 1 }, post });
    }
    return json(route, 599, { error: "unmocked" });
  };
}
function startError(status, body, readiness = ready) {
  return async (route) => {
    const req = route.request();
    const p = new URL(req.url()).pathname;
    if (p === "/api/ai/readiness") return json(route, 200, readiness);
    if (req.method() === "POST") return json(route, status, body);
    return json(route, 599, { error: "unmocked" });
  };
}

const variants = [
  { id: "v1", platform: "INSTAGRAM", caption: "Weekend brunch is back! Fluffy pancakes, fresh juice and the best seat in town. See you Saturday.", hashtags: ["brunch", "weekend", "localeats"], language: "en", isSelected: true },
  { id: "v2", platform: "INSTAGRAM", caption: "Saturday plans? Sorted. Our new brunch menu starts this weekend.", hashtags: ["#brunchtime", "newmenu"], language: "en", isSelected: false },
];
const BRIEF = "Our new weekend brunch menu, starting this Saturday";

async function fillCaption(page) {
  await page.fill("#objective", BRIEF);
  await page.selectOption("#tone", "playful");
  await page.fill("#instructions", "Mention free parking.");
}
async function captionPreserved(page, notes) {
  notes.objectiveKept = (await page.inputValue("#objective")) === BRIEF;
  notes.toneKept = (await page.inputValue("#tone")) === "playful";
  notes.instructionsKept = (await page.inputValue("#instructions")) === "Mention free parking.";
}

for (const width of [390, 1280]) {
  await scenario(`caption-success-${width}`, {
    path: "/dashboard/content/create", width, mock: jobFlow({ id: "post-mock", variants, media: [] }),
    act: async (page, { shot, notes }) => {
      notes.intro = await page.getByText("Tell us what to promote.").isVisible();
      notes.button = await page.getByRole("button", { name: /Generate · 1 credit/ }).innerText();
      notes.languages = await page.locator("#language option").allInnerTexts();
      await fillCaption(page);
      await shot("form");
      await page.getByRole("button", { name: /Generate · 1 credit/ }).click();
      await page.getByText(/Writing your captions/).waitFor({ timeout: 15000 });
      notes.progressText = await page.locator("[aria-live=polite]").innerText();
      await shot("writing");
      await page.getByText("Pick the caption you like").waitFor({ timeout: 30000 });
      notes.variantCount = await page.locator("button[aria-pressed]").count();
      await shot("done");
      await page.getByRole("button", { name: "Change brief" }).click();
      await captionPreserved(page, notes);
    },
  });
}
await scenario("caption-402-390", {
  path: "/dashboard/content/create", width: 390, mock: startError(402, { error: "Usage limit reached. Upgrade your plan to continue.", code: "INSUFFICIENT_CREDITS" }),
  act: async (page, { shot, notes }) => {
    await fillCaption(page);
    await page.getByRole("button", { name: /Generate · 1 credit/ }).click();
    await page.getByRole("alert").first().waitFor({ timeout: 15000 });
    notes.alert = (await page.getByRole("alert").first().innerText()).replace(/\n+/g, " | ");
    notes.retryButton = await page.getByRole("button", { name: /Try again · 1 credit/ }).isVisible();
    await captionPreserved(page, notes);
    await shot("error");
  },
});
await scenario("caption-503-1280", {
  path: "/dashboard/content/create", width: 1280, mock: startError(503, { error: "queue down", code: "QUEUE_UNAVAILABLE" }),
  act: async (page, { shot, notes }) => {
    await fillCaption(page);
    await page.getByRole("button", { name: /Generate · 1 credit/ }).click();
    await page.getByRole("alert").first().waitFor({ timeout: 15000 });
    notes.alert = (await page.getByRole("alert").first().innerText()).replace(/\n+/g, " | ");
    await page.waitForTimeout(4000); // no auto-resubmit
    await captionPreserved(page, notes);
    await shot("error");
  },
});
await scenario("caption-400-1280", {
  path: "/dashboard/content/create", width: 1280, mock: startError(400, { error: "Check the generation details and try again.", fields: { specialInstructions: ["Keep this under 600 characters."] } }),
  act: async (page, { shot, notes }) => {
    await fillCaption(page);
    await page.getByRole("button", { name: /Generate · 1 credit/ }).click();
    await page.getByRole("alert").first().waitFor({ timeout: 15000 });
    notes.alert = (await page.getByRole("alert").first().innerText()).replace(/\n+/g, " | ");
    notes.fieldError = await page.locator("#instructions-error").innerText().catch(() => null);
    await captionPreserved(page, notes);
    await shot("validation");
  },
});

const PROMPT = "A blue ceramic coffee cup on pale stone, soft morning light";
for (const width of [390, 1280]) {
  await scenario(`image-success-${width}`, {
    path: "/dashboard/content/creative", width, mock: jobFlow({ id: "post-mock", variants: [], media: [{ id: "m1", url: base + "/w4a-mock/image.png", provider: "mock" }] }),
    act: async (page, { shot, notes }) => {
      await page.getByRole("button", { name: /Generate · 5 credits/ }).waitFor({ timeout: 15000 });
      await page.fill("#image-prompt", PROMPT);
      await page.getByRole("button", { name: /Lifestyle scene/ }).click();
      await page.getByRole("button", { name: /Portrait/ }).click();
      notes.button = await page.getByRole("button", { name: /Generate · 5 credits/ }).innerText();
      await shot("form");
      await page.getByRole("button", { name: /Generate · 5 credits/ }).click();
      await page.getByText(/Creating your image/).waitFor({ timeout: 15000 });
      await shot("creating");
      await page.getByText("Your image is ready").waitFor({ timeout: 30000 });
      await page.waitForTimeout(1000);
      await shot("done");
      await page.getByRole("button", { name: "Change brief" }).click();
      notes.promptKept = (await page.inputValue("#image-prompt")) === PROMPT;
    },
  });
}
await scenario("image-402-390", {
  path: "/dashboard/content/creative", width: 390, mock: startError(402, { error: "Image generation requires 5 credits.", code: "INSUFFICIENT_CREDITS" }),
  act: async (page, { shot, notes }) => {
    await page.fill("#image-prompt", PROMPT);
    await page.getByRole("button", { name: /Generate · 5 credits/ }).click();
    await page.getByRole("alert").first().waitFor({ timeout: 15000 });
    notes.alert = (await page.getByRole("alert").first().innerText()).replace(/\n+/g, " | ");
    notes.promptKept = (await page.inputValue("#image-prompt")) === PROMPT;
    await shot("error");
  },
});
await scenario("image-503-1280", {
  path: "/dashboard/content/creative", width: 1280, mock: startError(503, { error: "queue down", code: "QUEUE_UNAVAILABLE" }),
  act: async (page, { shot, notes }) => {
    await page.fill("#image-prompt", PROMPT);
    await page.getByRole("button", { name: /Generate · 5 credits/ }).click();
    await page.getByRole("alert").first().waitFor({ timeout: 15000 });
    notes.alert = (await page.getByRole("alert").first().innerText()).replace(/\n+/g, " | ");
    notes.promptKept = (await page.inputValue("#image-prompt")) === PROMPT;
    await shot("error");
  },
});
await scenario("image-403-390", {
  path: "/dashboard/content/creative", width: 390, mock: startError(403, { error: "Visual generation is turned off for this platform.", code: "FEATURE_DISABLED" }),
  act: async (page, { shot, notes }) => {
    await page.fill("#image-prompt", PROMPT);
    await page.getByRole("button", { name: /Generate · 5 credits/ }).click();
    await page.getByText("Image creation isn't available yet").waitFor({ timeout: 15000 });
    notes.panel = (await page.locator("section[role=status]").innerText()).replace(/\n+/g, " | ");
    await shot("disabled");
  },
});
await scenario("image-notready-390", {
  path: "/dashboard/content/creative", width: 390, mock: startError(500, {}, imageNotReady),
  act: async (page, { shot, notes }) => {
    await page.getByText("Image creation isn't available yet").waitFor({ timeout: 15000 });
    notes.panel = (await page.locator("section[role=status]").innerText()).replace(/\n+/g, " | ");
    notes.formHidden = (await page.locator("#image-prompt").count()) === 0;
    await shot("unavailable");
  },
});

fs.writeFileSync(`${out}/results.json`, JSON.stringify(results, null, 2));
await ctx.close();
await browser.close();
