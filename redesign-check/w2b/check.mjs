import { chromium } from "playwright";
const out = "redesign-check/w2b";
const base = "http://127.0.0.1:4700/";
const browser = await chromium.launch();
const res = {};
for (const [name, w, h] of [["1280", 1280, 900], ["390", 390, 844]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const page = await ctx.newPage();
  await page.goto(base, { waitUntil: "networkidle", timeout: 180000 });
  await page.waitForTimeout(1000);
  res[name] = { overflow: await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth) };
  const watch = page.locator("#watch");
  await watch.scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  await watch.screenshot({ path: `${out}/watch-${name}-step1.png` });
  const tabs = page.locator('#watch [role="tab"]');
  res[name].tabs = await tabs.count();
  await tabs.first().focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  res[name].afterArrows = await page.evaluate(() => document.activeElement?.id + " sel=" + document.activeElement?.getAttribute("aria-selected"));
  await page.waitForTimeout(400);
  await watch.screenshot({ path: `${out}/watch-${name}-step3.png` });
  await page.keyboard.press("End");
  await page.waitForTimeout(400);
  res[name].end = await page.evaluate(() => document.activeElement?.id);
  await watch.screenshot({ path: `${out}/watch-${name}-step5.png` });
  await page.keyboard.press("Home");
  res[name].home = await page.evaluate(() => document.activeElement?.id);
  const anim = async () => page.evaluate(() => { const p = [...document.querySelectorAll("#watch [role=tabpanel]")].find((e) => !e.hidden); return getComputedStyle(p).animationName; });
  await page.keyboard.press("ArrowRight");
  res[name].animNormal = await anim();
  await page.evaluate(() => document.documentElement.setAttribute("data-motion", "paused"));
  await page.keyboard.press("ArrowRight");
  res[name].animPaused = await anim();
  await page.evaluate(() => document.documentElement.removeAttribute("data-motion"));
  // other sections
  for (const id of ["features", "how-it-works", "examples", "about"]) {
    const el = page.locator(`#${id}`);
    if (await el.count()) { await el.first().scrollIntoViewIfNeeded(); await page.waitForTimeout(500); await el.first().screenshot({ path: `${out}/${id}-${name}.png` }); }
  }
  await ctx.close();
}
// reduced motion
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto(base, { waitUntil: "networkidle", timeout: 180000 });
  const tabs = page.locator('#watch [role="tab"]');
  await tabs.nth(1).click();
  res.reduced = await page.evaluate(() => getComputedStyle([...document.querySelectorAll("#watch [role=tabpanel]")].find((e) => !e.hidden)).animationName);
  await ctx.close();
}
// no JS
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(base, { waitUntil: "load", timeout: 180000 });
  const txt = await page.locator("#watch").innerText();
  res.noJs = ["Friday family pizza offer", "Weekend offer: 20% off family pizza meals", "characters", "Approved by you", "Friday, 7:00 pm IST", "Nadin Sh", "See plans"].map((s) => [s, txt.includes(s)]);
  await page.locator("#watch").screenshot({ path: `${out}/watch-nojs-390.png` });
  await ctx.close();
}
console.log(JSON.stringify(res, null, 1));
await browser.close();
