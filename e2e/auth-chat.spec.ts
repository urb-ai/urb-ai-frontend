import { test, expect } from '@playwright/test';
import { signInWithPassword, loginAs } from './helpers';

test.describe('authenticated flows', () => {
  test('login with test user lands on /app', async ({ page }) => {
    const session = await signInWithPassword();
    await loginAs(page, session);

    await page.goto('/app', { waitUntil: 'load' });

    // After auth, the app should NOT have bounced us back to /login.
    await expect(page).toHaveURL(/\/app(\/|$)/, { timeout: 15_000 });

    // Dashboard shows the chat input.
    await expect(page.getByPlaceholder(/întreabă orice despre urbanism/i)).toBeVisible({
      timeout: 15_000,
    });
  });

  test('dashboard chat: send message and receive reply', async ({ page }) => {
    const session = await signInWithPassword();
    await loginAs(page, session);
    await page.goto('/app', { waitUntil: 'load' });

    const input = page.getByPlaceholder(/întreabă orice despre urbanism/i).first();
    await expect(input).toBeVisible({ timeout: 15_000 });
    await input.fill('Răspunde doar: OK');

    // Press Enter to submit — the textarea sits inside a <form>.
    await input.press('Enter');

    // Streaming response — wait up to 45s for assistant text to appear.
    // User messages render as plain text; assistant messages go through
    // ReactMarkdown. We look for any rendered "OK" that is not the input.
    const assistantReply = page.locator('p, h2, h3, li', { hasText: /\bOK\b/i });
    await expect(assistantReply.first()).toBeVisible({ timeout: 45_000 });
  });
});
