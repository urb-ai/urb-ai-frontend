import { test, expect } from '@playwright/test';
import { collectConsoleErrors, expectNoConsoleErrors } from './helpers';

test.describe('public pages', () => {
  test('landing page loads without console errors', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await page.goto('/', { waitUntil: 'load' });

    // Landing has the UrbAI brand visible somewhere.
    await expect(page.locator('body')).toContainText(/UrbAI/i, { timeout: 15_000 });

    // Allow async scripts to settle a moment before checking console.
    await page.waitForTimeout(1500);
    await expectNoConsoleErrors(errors);
  });

  test('/login renders and shows Google OAuth button', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await page.goto('/login', { waitUntil: 'load' });

    const googleButton = page.getByRole('button', { name: /continuă cu google/i });
    await expect(googleButton).toBeVisible({ timeout: 15_000 });
    // We intentionally do NOT click it — it would leave to google.com.

    // Email input is also present.
    await expect(page.getByPlaceholder(/email@exemplu\.ro/i)).toBeVisible();

    await page.waitForTimeout(1500);
    await expectNoConsoleErrors(errors);
  });
});
