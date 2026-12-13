import { test, expect, request } from '@playwright/test';
import { signInWithPassword, loginAs, BACKEND_URL } from './helpers';

test.describe('credits', () => {
  test('GET /api/credits/balance returns schema fields', async () => {
    const session = await signInWithPassword();
    const api = await request.newContext({
      baseURL: BACKEND_URL,
      extraHTTPHeaders: { Authorization: `Bearer ${session.access_token}` },
    });
    const res = await api.get('/api/credits/balance');
    expect(res.status()).toBe(200);
    const body = await res.json();
    for (const k of ['balance', 'monthly_allowance', 'plan', 'low_balance']) {
      expect(body, `missing field ${k}`).toHaveProperty(k);
    }
    expect(typeof body.balance).toBe('number');
    await api.dispose();
  });

  test('GET /api/plans is public and returns plans list', async () => {
    const ctx = await request.newContext();
    const res = await ctx.get(`${BACKEND_URL}/api/plans`);
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body.plans)).toBe(true);
    const codes = body.plans.map((p: any) => p.code);
    expect(codes).toContain('free');
    expect(codes).toContain('pro');
    await ctx.dispose();
  });

  test('dashboard chat shows model badge and credits sidebar updates', async ({ page }) => {
    const session = await signInWithPassword();
    await loginAs(page, session);
    await page.goto('/app', { waitUntil: 'load' });

    const api = await request.newContext({
      baseURL: BACKEND_URL,
      extraHTTPHeaders: { Authorization: `Bearer ${session.access_token}` },
    });
    const before = (await (await api.get('/api/credits/balance')).json()).balance;

    const input = page.getByPlaceholder(/întreabă orice despre urbanism/i).first();
    await expect(input).toBeVisible({ timeout: 15_000 });
    await input.fill('Răspunde doar: OK');
    await input.press('Enter');

    // Wait for assistant reply
    const assistantReply = page.locator('p, h2, h3, li', { hasText: /\bOK\b/i });
    await expect(assistantReply.first()).toBeVisible({ timeout: 45_000 });

    // Model badge: text like "−X credite · Haiku 5.5" (or whatever model was picked)
    const badge = page.locator('text=/−\\s*\\d+\\s+credite\\s+·/');
    await expect(badge.first()).toBeVisible({ timeout: 10_000 });

    // Balance should drop server-side
    const after = (await (await api.get('/api/credits/balance')).json()).balance;
    expect(after).toBeLessThan(before);
    await api.dispose();
  });
});
