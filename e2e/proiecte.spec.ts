import { test, expect, request } from '@playwright/test';
import { signInWithPassword, loginAs, BACKEND_URL } from './helpers';

test.describe('proiecte', () => {
  test('page loads without errors', async ({ page }) => {
    const session = await signInWithPassword();
    await loginAs(page, session);

    const pageErrors: string[] = [];
    page.on('pageerror', (e) => pageErrors.push(e.message));

    await page.goto('/proiecte', { waitUntil: 'load' });

    // The page title / main add button should be visible.
    await expect(
      page.getByText(/adaugă proiect nou|proiecte/i).first(),
    ).toBeVisible({ timeout: 15_000 });

    expect(pageErrors, pageErrors.join('\n')).toEqual([]);
  });

  test('create "E2E-TEST" project, see it in list, delete it', async ({ page }) => {
    const session = await signInWithPassword();
    const api = await request.newContext({
      baseURL: BACKEND_URL,
      extraHTTPHeaders: {
        Authorization: `Bearer ${session.access_token}`,
        'Content-Type': 'application/json',
      },
    });

    const title = `E2E-TEST ${Date.now()}`;
    let createdId: string | undefined;

    try {
      // Create via API.
      const createRes = await api.post('/api/proiecte', {
        data: { title },
      });
      expect(createRes.status(), await createRes.text()).toBe(201);
      const created = await createRes.json();
      createdId = created?.data?.id;
      expect(createdId, 'created project must have an id').toBeTruthy();

      // Confirm it shows in GET list.
      const listRes = await api.get('/api/proiecte');
      expect(listRes.status()).toBe(200);
      const list = await listRes.json();
      expect(Array.isArray(list)).toBe(true);
      const found = list.find((p: { id: string; title: string }) => p.id === createdId);
      expect(found, 'created project must be in list').toBeTruthy();
      expect(found.title).toBe(title);

      // Refresh the UI and look for the project title on screen.
      await loginAs(page, session);
      await page.goto('/proiecte', { waitUntil: 'load' });
      await expect(page.getByText(title).first()).toBeVisible({ timeout: 15_000 });
    } finally {
      if (createdId) {
        const delRes = await api.delete(`/api/proiecte/${createdId}`);
        // Deletion must succeed (or at worst be a 404 if the test already removed it).
        expect([200, 204, 404]).toContain(delRes.status());
      }
      await api.dispose();
    }
  });
});
