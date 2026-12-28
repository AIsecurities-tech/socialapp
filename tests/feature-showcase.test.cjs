const { test } = require('node:test');
const { chromium, expect } = require('@playwright/test');

const origin = 'http://localhost:4700';
const destinations = ['content/create', 'content/creative', 'calendar', 'content', 'brand', 'automation', 'analytics'];
for (const width of [390, 1280]) {
  test(`showcase selection, keyboard focus and screen examples at ${width}px`, async () => {
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage({ viewport: { width, height: 844 }, serviceWorkers: 'block' });
      await page.route('**/*', route => new URL(route.request().url()).origin === origin && route.request().method() === 'GET' ? route.continue() : route.abort());
      await page.goto(origin);
      const tabs = page.getByRole('tablist', { name: 'Product features' }).getByRole('tab');
      const panel = page.getByRole('tabpanel', { name: /./ }).filter({ has: page.getByRole('link', { name: 'Open in the app' }) });
      await expect(tabs).toHaveCount(7);
      await tabs.first().focus();
      for (const [index, path] of destinations.entries()) {
        await expect(tabs.nth(index)).toBeFocused();
        await expect(tabs.nth(index)).toHaveAttribute('aria-selected', 'true');
        await expect(tabs.nth(index)).toHaveAttribute('tabindex', '0');
        await expect(panel.getByRole('link')).toHaveAttribute('href', `/dashboard/${path}`);
        if (index < 3) {
          await expect(panel.locator('figcaption')).toContainText('Example:');
          await expect(panel.getByRole('listitem')).toHaveCount(3);
          const image = panel.getByRole('img');
          await image.scrollIntoViewIfNeeded();
          await expect(image).toHaveJSProperty('complete', true);
          await expect.poll(() => image.evaluate(el => el.naturalWidth)).toBeGreaterThan(0);
          await expect.poll(() => panel.evaluate(el => el.getBoundingClientRect().right)).toBeLessThanOrEqual(width);
        }
        await tabs.nth((index + 1) % 7).hover();
        await expect(tabs.nth(index)).toHaveAttribute('aria-selected', 'true');
        await page.keyboard.press('ArrowDown');
      }
      for (const [key, index] of [['ArrowUp', 6], ['Home', 0], ['End', 6], ['ArrowRight', 0], ['ArrowLeft', 6]]) {
        await page.keyboard.press(key);
        await expect(tabs.nth(index)).toBeFocused();
        await expect(tabs.nth(index)).toHaveAttribute('aria-selected', 'true');
      }
      await tabs.nth(2).click();
      await page.keyboard.press('Tab');
      await expect(panel.getByRole('link')).toBeFocused();
    } finally {
      await browser.close();
    }
  });
}
