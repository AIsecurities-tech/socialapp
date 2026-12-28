import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';
import { formatDateParam, rangeLabel, startOfWeek } from '../apps/web/src/lib/calendar-view.ts';

// Run with: node --env-file=.env --import tsx scripts/check-calendar-ui.mts
const origin = 'http://localhost:4700';
const browser = await chromium.launch();
try {
  for (const width of [1280, 390]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, serviceWorkers: 'block' });
    const login = await context.request.post(`${origin}/api/auth/login`, { maxRedirects: 0, data: {
      email: process.env.SEED_DEMO_EMAIL || 'owner@bellavista.test', password: process.env.SEED_DEMO_PASSWORD,
    } });
    assert.equal(login.status(), 200, 'Existing local member login');
    let fills = 0;
    await context.route('**/*', async route => {
      const req = route.request();
      const url = new URL(req.url());
      if (url.origin === origin && url.pathname === '/api/calendar/fill' && req.method() === 'POST') {
        fills++;
        return route.fulfill({ status: 503, json: { error: 'Could not queue both drafts.' } });
      }
      if (url.origin !== origin || !['GET', 'HEAD'].includes(req.method())) return route.abort();
      return route.continue();
    });
    const page = await context.newPage();
    const selected = (view: string) => expect(page.getByRole('button', { name: view, exact: true })).toHaveAttribute('aria-pressed', 'true');
    // Clicks before hydration hit server HTML with no handler; wait until the client has mounted.
    const hydrated = () => page.locator('[aria-label="Calendar view"][data-hydrated="true"]').waitFor({ timeout: 60_000 });
    page.setDefaultNavigationTimeout(120_000);
    await page.goto(`${origin}/dashboard/calendar?view=unknown&filter=mine`, { waitUntil: 'domcontentloaded' });
    await hydrated();
    await selected('month');
    await page.getByRole('button', { name: 'week', exact: true }).click();
    await selected('week');
    assert.equal(new URL(page.url()).searchParams.get('view'), 'week');
    assert.equal(new URL(page.url()).searchParams.get('filter'), 'mine');
    await page.reload();
    await hydrated();
    await selected('week');
    await page.getByRole('button', { name: 'list', exact: true }).click();
    await selected('list');
    await page.goBack();
    await selected('week');
    await expect(page.getByRole('region', { name: 'Current week calendar' }).or(page.getByText('No content yet'))).toBeVisible();
    assert.equal(new URL(page.url()).searchParams.get('view'), 'week');
    // Direct entry must open Week without a click.
    await page.goto(`${origin}/dashboard/calendar?view=week`, { waitUntil: 'domcontentloaded' });
    await selected('week');
    await hydrated();
    await selected('week');
    // Prev / Today / Next: URL, range label and grid must agree, and Back must restore the period.
    const range = page.getByTestId('calendar-range');
    const empty = page.getByText('No content yet');
    const period = async (view: string, date: string | null, label: string, grid: string) => {
      await expect(range).toHaveText(label);
      const params = new URL(page.url()).searchParams;
      assert.equal(params.get('view'), view, `view for ${label}`);
      assert.equal(params.get('date'), date, `date for ${label}`);
      await expect(page.locator(grid).or(empty)).toBeVisible();
    };
    const todayDate = new Date();
    await page.goto(`${origin}/dashboard/calendar?view=month&date=2027-01-31`, { waitUntil: 'domcontentloaded' });
    await hydrated();
    await period('month', '2027-01-31', 'January 2027', '[data-month="2027-01"]');
    await page.getByRole('button', { name: 'Next month' }).click();
    await period('month', '2027-02-01', 'February 2027', '[data-month="2027-02"]');
    await page.getByRole('button', { name: 'Previous month' }).click();
    await page.getByRole('button', { name: 'Previous month' }).click();
    await period('month', '2026-12-01', 'December 2026', '[data-month="2026-12"]');
    await page.getByRole('button', { name: 'Today' }).click();
    await period('month', null, rangeLabel('month', todayDate)!, `[data-month="${formatDateParam(todayDate).slice(0, 7)}"]`);
    await page.goBack();
    await period('month', '2026-12-01', 'December 2026', '[data-month="2026-12"]');
    await page.goForward();
    await period('month', null, rangeLabel('month', todayDate)!, `[data-month="${formatDateParam(todayDate).slice(0, 7)}"]`);

    await page.goto(`${origin}/dashboard/calendar?view=week&date=2026-12-28`, { waitUntil: 'domcontentloaded' });
    await hydrated();
    await period('week', '2026-12-28', '27 Dec 2026 – 2 Jan 2027', '[data-week-start="2026-12-27"]');
    await page.getByRole('button', { name: 'Next week' }).click();
    await period('week', '2027-01-04', '3–9 Jan 2027', '[data-week-start="2027-01-03"]');
    await page.getByRole('button', { name: 'Previous week' }).click();
    await period('week', '2026-12-28', '27 Dec 2026 – 2 Jan 2027', '[data-week-start="2026-12-27"]');
    await page.getByRole('button', { name: 'Today' }).click();
    await period('week', null, rangeLabel('week', todayDate)!, `[data-week-start="${formatDateParam(startOfWeek(todayDate))}"]`);
    await page.goBack();
    await period('week', '2026-12-28', '27 Dec 2026 – 2 Jan 2027', '[data-week-start="2026-12-27"]');
    await page.getByRole('button', { name: 'list', exact: true }).click();
    await selected('list');
    await expect(page.getByRole('button', { name: 'Next month' })).toBeDisabled();
    await expect(page.getByText('no period to move through')).toBeVisible();

    // CALENDAR_UI_SKIP_FILL=1 skips the Fill Gaps step entirely (no click, no request).
    if (process.env.CALENDAR_UI_SKIP_FILL !== '1') {
      await page.getByRole('button', { name: 'Fill Gaps' }).click();
      await expect(page.getByRole('alert').filter({hasText:'Could not queue both drafts.'})).toContainText('Check your content list');
      await expect(page.getByRole('link', {name:'Open content list'})).toHaveAttribute('href', '/dashboard/content');
      assert.equal(fills, 1);
    } else {
      assert.equal(fills, 0);
    }
    await context.close();
    console.log(`Calendar UI passed at ${width}px; fill step ${process.env.CALENDAR_UI_SKIP_FILL === '1' ? 'skipped' : 'intercepted'}.`);
  }
} finally {
  await browser.close();
}
