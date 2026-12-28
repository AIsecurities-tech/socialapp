import { test, expect } from '@playwright/test';

test.describe('Email Auth Flow', () => {
  const timestamp = Date.now();
  const testEmail = `test_user_${timestamp}@example.com`;
  const testPassword = 'StrongPassword123!';
  const testName = 'Test User';
  const testWorkspace = `Test Workspace ${timestamp}`;

  test('Signup -> validation -> user creation -> login -> session -> logout -> login again', async ({ page }) => {
    // 1. Signup
    await page.goto('/signup');
    await expect(page.locator('h2')).toContainText('Create your account');
    
    await page.fill('input[name="name"]', testName);
    await page.fill('input[name="email"]', testEmail);
    await page.fill('input[name="password"]', testPassword);
    await page.click('button[type="submit"]');

    // 2. Expect redirect to protected dashboard or onboarding
    await expect(page).toHaveURL(/.*\/onboarding|.*\/dashboard/);
    
    // Complete onboarding if necessary
    if (page.url().includes('/onboarding')) {
      await page.getByPlaceholder('e.g. Acme Corp').fill(testWorkspace);
      await page.getByPlaceholder('What does your business do?').fill('A test brand');
      await page.getByRole('button', { name: /Next/i }).click();
      
      // Step 2: Tone
      await page.getByRole('button', { name: /Next/i }).click();
      
      // Step 3: Contact (already filled from signup, but let's click Next)
      await page.getByRole('button', { name: /Next/i }).click();

      // Step 4: Platforms
      await page.getByRole('button', { name: /Next/i }).click();

      // Step 5: Finish
      await page.getByRole('button', { name: /Go to Dashboard/i }).click();
      
      await expect(page).toHaveURL(/.*\/dashboard/);
    }

    // 3. Verify session in dashboard
    await expect(page.getByText(testWorkspace).first()).toBeVisible();

    // 4. Logout
    await page.goto('/api/auth/logout');
    
    // Verify redirect to login or home
    await expect(page).toHaveURL(/.*\/login|.*\//);

    // 5. Login Again
    await page.goto('/login');
    await page.fill('input[name="email"]', testEmail);
    await page.fill('input[name="password"]', testPassword);
    await page.click('button[type="submit"]');

    // 6. Verify dashboard access
    await expect(page).toHaveURL(/.*\/dashboard/);
  });
});
