import { after, before, test } from 'node:test';
import { chromium, expect } from '@playwright/test';

const origin = 'http://127.0.0.1:4700';
let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser?.close(); });

async function open(t, options = {}) {
  const context = await browser.newContext({ reducedMotion: 'no-preference', serviceWorkers: 'block', ...options });
  t.after(() => context.close());
  await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  return context.newPage();
}
const toggle = page => page.getByRole('navigation', { name: 'Primary' }).getByRole('button', { name: 'Pause motion' });
async function motion(page, paused) {
  await expect(page.locator('.marquee-track')).toHaveCSS('animation-name', paused ? 'none' : 'socialapp-marquee');
  await expect(page.getByTestId('hero-showcase').locator('[class*="socialapp-wall"]').first()).toHaveCSS('animation-name', paused ? 'none' : 'socialapp-wall');
  if (paused) await expect.poll(() => page.locator('.reveal').evaluateAll(nodes => nodes.length > 0 && nodes.every(n => getComputedStyle(n).opacity === '1'))).toBe(true);
}

test('keyboard pause and resume persist across reloads', async t => {
  const page = await open(t);
  await page.goto(origin);
  const control = toggle(page);
  await expect(control).toBeEnabled();
  await control.focus();
  await page.keyboard.press('Space');
  await motion(page, true);
  await page.reload();
  await expect(control).toHaveAttribute('aria-pressed', 'true');
  await motion(page, true);
  await control.press('Enter');
  await page.reload();
  await expect(control).toBeEnabled();
  await expect(control).toHaveAttribute('aria-pressed', 'false');
  await motion(page, false);
});

test('denied storage leaves the current-page control usable', async t => {
  const page = await open(t);
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Storage unavailable', 'SecurityError'); } }));
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(origin);
  await toggle(page).click();
  await motion(page, true);
  await toggle(page).click();
  await motion(page, false);
  expect(errors).toEqual([]);
});

test('system reduced motion works without hydration', async t => {
  const page = await open(t, { javaScriptEnabled: false, reducedMotion: 'reduce' });
  await page.goto(origin);
  await motion(page, true);
});

test('system changes override motion without replacing the saved choice', async t => {
  const page = await open(t);
  await page.goto(origin);
  await expect(toggle(page)).toBeEnabled();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(toggle(page)).toHaveAttribute('aria-pressed', 'true');
  await motion(page, true);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(toggle(page)).toHaveAttribute('aria-pressed', 'false');
  await motion(page, false);
});
