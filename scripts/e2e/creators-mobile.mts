/**
 * Mobile overflow check for the caption creator (/dashboard/content/create) and the
 * image creator (/dashboard/content/creative) on the dev server at port 4700.
 *
 * For each state (form, validation, working, completed, failed) it measures page-level
 * horizontal overflow (scrollingElement.scrollWidth - clientWidth) and lists elements
 * whose right edge passes the viewport. Generation is fully mocked (see creators-helpers).
 * Screenshots are viewport-sized, taken at 390 only: redesign-check/wf4/mobile-<creator>-<state>.png
 *
 * Run: node --env-file=.env --import tsx scripts/e2e/creators-mobile.mts
 * WIDTHS=390,360 (default) picks the widths. Exit code 1 when any state overflows.
 */
import { mkdirSync } from "node:fs";
import { chromium, type Page } from "@playwright/test";
import { assertAllMocked, fillHydrated, headline, installMocks, login, newTracker, origin, PNG, type Scenario } from "./creators-helpers.mts";

const shotDir = "redesign-check/wf4";
mkdirSync(shotDir, { recursive: true });
const widths = (process.env.WIDTHS ?? "390,360").split(",").map(Number);

// Long unbroken text checks wrapping of user and generated content.
const LONG = "Supercalifragilisticexpialidocious-brunch-weekend-special-https://example.com/a/very/long/path/that/never/breaks";
const brief = `Our new weekend brunch menu ${LONG}`;
const prompt = `A blue ceramic coffee cup on pale stone ${LONG}`;
const captionText = `Brunch is back this Saturday. ${LONG} #brunchtimeallweekendlongwithfriendsandfamily`;

type Creator = "caption" | "image";
interface StateCase {
  state: string;
  scenario: Scenario;
  run: (page: Page) => Promise<void>;
}

const captionStart = { status: 202, body: { jobId: "mock-caption-job", status: "QUEUED" } };
const imageStart = { status: 202, body: { jobId: "mock-image-job", status: "QUEUED" } };
const btn = (page: Page, label: string) => page.getByRole("button", { name: label, exact: true });

const cases: Record<Creator, StateCase[]> = {
  caption: [
    { state: "form", scenario: { start: captionStart }, run: (page) => fillHydrated(page, "#objective", brief) },
    {
      state: "validation",
      scenario: { start: captionStart },
      run: async (page) => {
        await fillHydrated(page, "#objective", "ab");
        await btn(page, "Generate · 1 credit").click();
        await page.locator("#objective-error").waitFor();
      },
    },
    {
      state: "working",
      scenario: { start: captionStart, polls: ["RUNNING"] },
      run: async (page) => {
        await fillHydrated(page, "#objective", brief);
        await btn(page, "Generate · 1 credit").click();
        await headline(page, "Writing your caption…").waitFor();
      },
    },
    {
      state: "completed",
      scenario: {
        start: captionStart,
        polls: ["SUCCESS"],
        final: {
          post: {
            id: "mock-post-caption",
            variants: [
              { id: "v1", platform: "INSTAGRAM", caption: captionText, hashtags: ["brunchtimeallweekendlongwithfriendsandfamily", "food"], language: "en", isSelected: true },
              { id: "v2", platform: "LINKEDIN", caption: captionText, hashtags: ["brunch"], language: "en", isSelected: false },
            ],
          },
        },
      },
      run: async (page) => {
        await fillHydrated(page, "#objective", brief);
        await btn(page, "Generate · 1 credit").click();
        await page.getByRole("heading", { name: "Your caption is ready" }).waitFor();
      },
    },
    {
      state: "failed",
      scenario: { start: captionStart, polls: ["FAILED"], final: { code: "GENERATION_FAILED" } },
      run: async (page) => {
        await fillHydrated(page, "#objective", brief);
        await btn(page, "Generate · 1 credit").click();
        await btn(page, "Try again · 1 credit").waitFor();
      },
    },
  ],
  image: [
    { state: "form", scenario: { start: imageStart }, run: (page) => fillHydrated(page, "#image-prompt", prompt) },
    {
      state: "validation",
      scenario: { start: imageStart },
      run: async (page) => {
        await fillHydrated(page, "#image-prompt", "short");
        await btn(page, "Generate · 5 credits").click();
        await page.locator("#image-prompt-error").waitFor();
      },
    },
    {
      state: "working",
      scenario: { start: imageStart, polls: ["RUNNING"] },
      run: async (page) => {
        await fillHydrated(page, "#image-prompt", prompt);
        await btn(page, "Generate · 5 credits").click();
        await headline(page, "Creating your image…").waitFor();
      },
    },
    {
      state: "completed",
      scenario: { start: imageStart, polls: ["SUCCESS"], final: { post: { id: "mock-post-image", media: [{ id: "m1", url: PNG, provider: "mock" }] } } },
      run: async (page) => {
        await fillHydrated(page, "#image-prompt", prompt);
        await btn(page, "Generate · 5 credits").click();
        await page.getByRole("heading", { name: "Your image is ready" }).waitFor();
        const img = page.getByRole("img", { name: /^Generated image:/ });
        await page.waitForFunction((el) => (el as HTMLImageElement).complete, await img.elementHandle());
      },
    },
    {
      state: "failed",
      scenario: { start: imageStart, polls: ["FAILED"], final: { code: "GENERATION_FAILED" } },
      run: async (page) => {
        await fillHydrated(page, "#image-prompt", prompt);
        await btn(page, "Generate · 5 credits").click();
        await btn(page, "Try again · 5 credits").waitFor();
      },
    },
  ],
};

/** Page overflow plus the outermost elements whose right edge passes the viewport. */
async function measure(page: Page) {
  return page.evaluate(() => {
    const root = document.scrollingElement as HTMLElement;
    const vw = root.clientWidth;
    const offenders: string[] = [];
    const all = Array.from(document.body.querySelectorAll<HTMLElement>("*"));
    for (const el of all) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0 || r.right <= vw + 0.5) continue;
      // Skip elements clipped by an ancestor that hides overflow or is fixed off-screen.
      let clipped = false;
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        const s = getComputedStyle(p);
        if (/(hidden|clip|auto|scroll)/.test(s.overflowX) && p.getBoundingClientRect().right <= vw + 0.5) {
          clipped = true;
          break;
        }
      }
      if (clipped) {
        // Content cut off by a clipping ancestor is still a layout bug; report it separately.
        if (!(el.parentElement && el.parentElement.getBoundingClientRect().right > vw + 0.5)) {
          const sr = getComputedStyle(el);
          const srOnly = sr.position === "absolute" && r.width <= 1;
          if (!srOnly) offenders.push(`CLIPPED ${el.tagName.toLowerCase()}.${(el.getAttribute("class") ?? "").split(/\s+/).slice(0, 4).join(".")} right=${Math.round(r.right)}`);
        }
        continue;
      }
      // Report only the outermost offender of a chain.
      if (el.parentElement && el.parentElement.getBoundingClientRect().right > vw + 0.5 && el.parentElement !== document.body) continue;
      const cls = (el.getAttribute("class") ?? "").split(/\s+/).slice(0, 6).join(".");
      const text = (el.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 40);
      offenders.push(`${el.tagName.toLowerCase()}${el.id ? "#" + el.id : ""}${cls ? "." + cls : ""} right=${Math.round(r.right)} "${text}"`);
    }
    return { overflow: root.scrollWidth - root.clientWidth, vw, offenders: offenders.slice(0, 12) };
  });
}

const browser = await chromium.launch();
let bad = 0;
try {
  const storageState = await login(browser);
  console.log("logged in");
  for (const width of widths) {
    for (const creator of ["caption", "image"] as Creator[]) {
      for (const c of cases[creator]) {
        if (process.env.ONLY && !`${creator}-${c.state}`.includes(process.env.ONLY)) continue;
        const context = await browser.newContext({
          storageState,
          viewport: { width, height: 844 },
          deviceScaleFactor: 2,
          isMobile: true,
          hasTouch: true,
          serviceWorkers: "block",
        });
        const tracker = newTracker();
        await installMocks(context, c.scenario, tracker);
        const page = await context.newPage();
        page.setDefaultTimeout(60_000);
        page.setDefaultNavigationTimeout(180_000);
        const path = creator === "caption" ? "/dashboard/content/create" : "/dashboard/content/creative";
        try {
          await page.goto(origin + path, { waitUntil: "domcontentloaded" });
          if (/\/login/.test(page.url())) throw new Error("redirected to login");
          await page.getByRole("heading", { level: 1 }).waitFor();
          await c.run(page);
          await page.waitForTimeout(400);
          const m = await measure(page);
          assertAllMocked(tracker);
          if (width === 390) await page.screenshot({ path: `${shotDir}/mobile-${creator}-${c.state}.png`, fullPage: false });
          if (m.overflow > 0 || m.offenders.length) bad++;
          console.log(`${width} ${creator} ${c.state}: overflow=${m.overflow}px offenders=${m.offenders.length}`);
          for (const o of m.offenders) console.log(`    ${o}`);
        } catch (error) {
          bad++;
          console.log(`${width} ${creator} ${c.state}: ERROR ${(error as Error).message.split("\n")[0]}`);
          await page.screenshot({ path: `${shotDir}/mobile-${creator}-${c.state}-${width}-ERROR.png` }).catch(() => undefined);
        } finally {
          await context.close();
        }
      }
    }
  }
} finally {
  await browser.close();
}
if (bad) process.exitCode = 1;
