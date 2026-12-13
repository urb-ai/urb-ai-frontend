import { test, expect, request } from '@playwright/test';
import { BACKEND_URL } from './helpers';

test.describe('backend', () => {
  test('GET /api/health returns 200', async () => {
    const ctx = await request.newContext();
    const res = await ctx.get(`${BACKEND_URL}/api/health`);
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.status).toBe('ok');
    await ctx.dispose();
  });

  test('POST /api/chat/stream without token returns 401', async () => {
    const ctx = await request.newContext();
    const res = await ctx.post(`${BACKEND_URL}/api/chat/stream`, {
      headers: { 'Content-Type': 'application/json' },
      data: { messages: [{ role: 'user', content: 'test' }] },
    });
    expect(res.status()).toBe(401);
    const body = await res.json();
    expect(body).toEqual({ error: 'UNAUTHORIZED' });
    await ctx.dispose();
  });
});
