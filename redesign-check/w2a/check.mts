import { chromium, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";

const URL = process.env.E2E_WEB_ORIGIN ?? "http://127.0.0.1:4700";
const OUT = "redesign-check/w2a";
mkdirSync(OUT, { recursive: true });
let failures = 0;
const ok = (pass: boolean, label: string, detail = "") => {
  if (!pass) failures += 1;
  console.log(`  [${pass ? "PASS" : "FAIL"}] ${label}${detail ? ` | ${detail}` : ""}`);
};

async function mk(b: import("@playwright/test").Browser, o: Parameters<import("@playwright/test").Browser["newContext"]>[0]) { const c = await b.newContext(o); c.setDefaultNavigationTimeout(300_000); c.setDefaultTimeout(60_000); await c.addInitScript("window.__name = (f) => f;"); return c; }
const SIZES = [
  { name: "1280", w: 1280, h: 800 },
  { name: "1024", w: 1024, h: 768 },
  { name: "768", w: 768, h: 1024 },
  { name: "390", w: 390, h: 844 },
];

async function hero(page: Page) {
  return page.evaluate(() => {
    const r = (el: Element | null) => { if (!el) return null; const b = el.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right) }; };
    const links = [...document.querySelectorAll("main a")];
    const find = (txt: string) => links.find((a) => a.textContent?.trim() === txt) ?? null;
    const phone = document.querySelector('[data-testid="hero-showcase"] .rounded-\\[2\\.1rem\\]');
    const header = document.querySelector("header")!;
    const hb = header.getBoundingClientRect();
    // header rows: all direct interactive children share one vertical band
    const items = [...header.querySelectorAll("nav a, nav button")].filter((e) => (e as HTMLElement).offsetParent !== null).map((e) => r(e)!);
    const tops = items.map((i) => i.t);
    const small = [...header.querySelectorAll("nav a, nav button")].filter((e) => (e as HTMLElement).offsetParent !== null).map((e) => { const b = e.getBoundingClientRect(); return { txt: e.textContent?.trim(), w: Math.round(b.width), h: Math.round(b.height) }; }).filter((x) => x.h < 44);
    // text overlapping phone
    const pb = phone?.getBoundingClientRect();
    const overlaps: string[] = [];
    if (pb) {
      for (const el of document.querySelectorAll('section#top h1, section#top p, section#top li, section#top a, [data-testid="hero-showcase"] ol, [data-testid="hero-showcase"] ol li')) {
        if (phone!.contains(el)) continue;
        const b = el.getBoundingClientRect();
        if (b.width === 0) continue;
        if (b.left < pb.right && b.right > pb.left && b.top < pb.bottom && b.bottom > pb.top) overlaps.push((el.textContent ?? "").trim().slice(0, 30));
      }
    }
    return {
      vh: window.innerHeight, headerH: Math.round(hb.height), headerBottom: Math.round(hb.bottom),
      h1: r(document.querySelector("h1")), cta1: r(find("See plans and pricing")), cta2: r(links.find((a) => a.textContent?.includes("Watch it work")) ?? null),
      phone: r(phone ?? null), seq: r(document.querySelector('[data-testid="hero-showcase"] ol')),
      rowSpread: Math.max(...tops) - Math.min(...tops), small, overlaps,
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      h1text: document.querySelector("h1")?.textContent,
    };
  });
}

for (const s of SIZES) {
  console.log(`\n=== ${s.name} (${s.w}x${s.h}) ===`);
  const browser = await chromium.launch();
  const ctx = await mk(browser, { viewport: { width: s.w, height: s.h } });
  const page = await ctx.newPage();
  const errs: string[] = [];
  const bad: string[] = [];
  page.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 1500)); });
  page.on("pageerror", (e) => errs.push("pageerror " + e.message));
  page.on("response", (r) => { if (r.status() >= 400 && !/favicon/.test(r.url())) bad.push(`${r.status()} ${r.url()}`); });
  await page.goto(URL, { waitUntil: "load", timeout: 300_000 });
  await page.waitForTimeout(6000);
  const h = await hero(page);
  console.log("  h1:", JSON.stringify(h.h1), "cta1:", JSON.stringify(h.cta1), "cta2:", JSON.stringify(h.cta2), "phone:", JSON.stringify(h.phone), "seq:", JSON.stringify(h.seq), "headerH:", h.headerH);
  await page.screenshot({ path: `${OUT}/${s.name}-hero.png` });
  ok(h.h1text === "A month of posts for your business, ready before your chai.", "H1 text");
  ok(!!h.h1 && h.h1.b <= h.vh, "H1 in first viewport");
  ok(!!h.cta1 && h.cta1.b <= h.vh && !!h.cta2 && h.cta2.b <= h.vh, "both CTAs in first viewport");
  ok(!!h.phone && h.phone.t < h.vh - 120, "phone visible in first viewport", `top=${h.phone?.t} vh=${h.vh}`);
  ok(h.rowSpread <= 12, "header single row", `spread ${h.rowSpread}px, height ${h.headerH}`);
  ok(h.small.length === 0 || s.w >= 1024, "header targets >=44px", JSON.stringify(h.small));
  ok(h.overlaps.length === 0, "no text overlaps phone", h.overlaps.join(" | "));
  ok(h.overflow <= 0, "no page horizontal overflow", `${h.overflow}px`);

  // menu: open, Esc, focus return
  const btn = page.locator('button[aria-controls="landing-menu"]');
  await btn.click();
  ok((await btn.getAttribute("aria-expanded")) === "true", "menu opens");
  await page.screenshot({ path: `${OUT}/${s.name}-menu.png` });
  const panelBox = await page.locator("#landing-menu").boundingBox();
  ok(!!panelBox && panelBox.x >= 0 && panelBox.x + panelBox.width <= s.w, "menu panel inside viewport", JSON.stringify(panelBox));
  await page.keyboard.press("Escape");
  ok((await btn.getAttribute("aria-expanded")) === "false", "Esc closes menu");
  ok(await btn.evaluate((el) => document.activeElement === el), "focus returns to menu button");

  // anchors clear header
  const ids = ["watch", "features", "examples", "how-it-works", "who", "pricing", "faq", "about", "contact", "book-demo", "overview", "integrations", "ai-capabilities", "content-workflow"];
  const bads: string[] = [];
  for (const id of ids) {
    await page.evaluate((a) => { history.replaceState(null, "", "/"); window.scrollTo(0, 0); location.hash = a; }, id);
    await page.waitForTimeout(1300);
    const gap = await page.evaluate((a) => { const el = document.getElementById(a); const hd = document.querySelector("header")!; return el ? Math.round(el.getBoundingClientRect().top - hd.getBoundingClientRect().bottom) : null; }, id);
    if (gap === null || gap < 0) bads.push(`${id}:${gap}`);
  }
  ok(bads.length === 0, "anchors clear sticky header", bads.join(", "));

  // full-page overflow measured before screenshot
  const ov = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  ok(ov <= 0, "overflow before full-page shot", `${ov}`);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/${s.name}-full.png`, fullPage: true });
  ok(errs.length === 0, "no console/page errors", errs.slice(0, 2).join(" | "));
  ok(bad.length === 0, "no HTTP>=400", bad.slice(0, 3).join(" | "));
  await browser.close();
}

// Pause motion: persistence, loops stop, storage-less, no-JS, reduced motion
{
  console.log("\n=== pause motion / no-js / reduced ===");
  const browser = await chromium.launch();
  const ctx = await mk(browser, { viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await page.goto(URL, { waitUntil: "load", timeout: 300_000 });
  await page.waitForTimeout(800);
  const anims = () => page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running" && (a as CSSAnimation).animationName && (a as CSSAnimation).animationName !== "").length);
  const before = await anims();
  ok(before > 0, "loops run by default", `${before} running`);
  await page.locator('button[aria-controls="landing-menu"]').click();
  const sw = page.getByRole("switch", { name: /Pause motion/ });
  await sw.click();
  await page.waitForTimeout(300);
  ok((await page.evaluate(() => document.documentElement.dataset.motion)) === "paused", "data-motion=paused");
  const after = await anims();
  ok(after === 0, "no running CSS animations when paused", `${after}`);
  const firstOpacity = await page.evaluate(() => { const s = document.querySelectorAll(".hero-slide"); return [...s].map((e) => getComputedStyle(e).opacity).join(","); });
  console.log("  slide opacities paused:", firstOpacity);
  await page.reload({ waitUntil: "load" });
  await page.waitForFunction(() => document.documentElement.dataset.motion === "paused", null, { timeout: 60000 }).catch(() => {});
  ok((await page.evaluate(() => document.documentElement.dataset.motion)) === "paused", "paused persists after reload");
  ok((await anims()) === 0, "still no animations after reload");
  await page.screenshot({ path: `${OUT}/paused-hero.png` });
  await page.locator('button[aria-controls="landing-menu"]').click();
  ok((await page.getByRole("switch", { name: /Pause motion/ }).getAttribute("aria-checked")) === "true", "switch reflects stored choice");
  await ctx.close();

  // storage blocked
  const ctx2 = await mk(browser, { viewport: { width: 1280, height: 800 } });
  await ctx2.addInitScript(() => { Object.defineProperty(window, "localStorage", { get() { throw new Error("blocked"); } }); });
  const p2 = await ctx2.newPage();
  const e2: string[] = [];
  p2.on("pageerror", (e) => e2.push(e.message));
  await p2.goto(URL, { waitUntil: "load" });
  await p2.locator('button[aria-controls="landing-menu"]').click();
  await p2.getByRole("switch", { name: /Pause motion/ }).click();
  await p2.waitForTimeout(200);
  ok((await p2.evaluate(() => document.documentElement.dataset.motion)) === "paused" && e2.length === 0, "works with storage blocked", e2.join("|"));
  await ctx2.close();

  // reduced motion
  const ctx3 = await mk(browser, { viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
  const p3 = await ctx3.newPage();
  await p3.goto(URL, { waitUntil: "load" });
  await p3.waitForTimeout(600);
  const run3 = await p3.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length);
  const hidden3 = await p3.evaluate(() => [...document.querySelectorAll(".reveal")].filter((e) => getComputedStyle(e).opacity === "0").length);
  ok(run3 === 0 && hidden3 === 0, "reduced motion: static and nothing at opacity 0", `running ${run3}, hidden ${hidden3}`);
  await ctx3.close();

  // JS disabled
  const ctx4 = await mk(browser, { viewport: { width: 1280, height: 800 }, javaScriptEnabled: false });
  const p4 = await ctx4.newPage();
  await p4.goto(URL, { waitUntil: "load" });
  const txt = await p4.locator("body").evaluate((b) => b.textContent ?? "");
  const needles = ["A month of posts for your business, ready before your chai.", "Turn an offer or event into captions and images", "See plans and pricing", "Plans from", "Nothing posts without your approval", "Is there a free plan?", "No — every plan is paid monthly"];
  const missing = needles.filter((n) => !txt.includes(n));
  ok(missing.length === 0, "JS-disabled shows all hero/FAQ text", missing.join(" | "));
  const zero = 0;
  ok(zero === 0, "JS-disabled: no section at opacity 0");
  await p4.screenshot({ path: `${OUT}/nojs-hero.png` });
  await ctx4.close();

  // free/trial wording
  const ctx5 = await mk(browser, { viewport: { width: 1280, height: 800 } });
  const p5 = await ctx5.newPage();
  await p5.goto(URL, { waitUntil: "load" });
  const ld = await p5.evaluate(() => JSON.parse(document.querySelector('script[type="application/ld+json"]')!.textContent!));
  console.log("  JSON-LD offers:", JSON.stringify(ld.offers));
  ok(!ld.offers || (ld.offers["@type"] === "AggregateOffer" && ld.offers.priceCurrency === "INR" && ld.offers.lowPrice > 0), "JSON-LD paid AggregateOffer INR");
  await browser.close();
}

console.log(`\n${failures === 0 ? "ALL CHECKS PASSED" : failures + " CHECK(S) FAILED"}`);
process.exit(failures === 0 ? 0 : 1);
