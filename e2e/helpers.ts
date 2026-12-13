import { Page, expect, request } from '@playwright/test';

export const FRONTEND_URL = process.env.E2E_FRONTEND_URL ?? 'https://urb-ai-frontend.vercel.app';
export const BACKEND_URL = process.env.E2E_BACKEND_URL ?? 'https://urb-ai-production.up.railway.app';
export const SUPABASE_URL = process.env.E2E_SUPABASE_URL ?? 'https://tfygpfkdkkuwxwayzlmh.supabase.co';
export const SUPABASE_ANON_KEY =
  process.env.E2E_SUPABASE_ANON_KEY ??
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRmeWdwZmtka2t1d3h3YXl6bG1oIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMyNjM0NzUsImV4cCI6MjA4ODgzOTQ3NX0.kj5ODMWoP5RODUfZz1oMQVO4y6k8Ix3u0MhJFN5h9QA';

export interface SupabaseSession {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  expires_at: number;
  token_type: string;
  user: { id: string; email: string };
}

function projectRefFromUrl(url: string): string {
  const match = url.match(/^https?:\/\/([^.]+)\.supabase\.co/);
  if (!match) throw new Error(`Cannot extract project ref from ${url}`);
  return match[1];
}

export function requireCreds(): { email: string; password: string } {
  const email = process.env.E2E_EMAIL;
  const password = process.env.E2E_PASSWORD;
  if (!email || !password) {
    throw new Error(
      'E2E_EMAIL and E2E_PASSWORD must be set. Create the user in Supabase → Authentication → Users → Add user (Auto Confirm User = ON), then export both vars.',
    );
  }
  return { email, password };
}

export async function signInWithPassword(): Promise<SupabaseSession> {
  const { email, password } = requireCreds();
  const ctx = await request.newContext();
  const res = await ctx.post(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    headers: {
      apikey: SUPABASE_ANON_KEY,
      'Content-Type': 'application/json',
    },
    data: { email, password },
  });
  if (!res.ok()) {
    const body = await res.text();
    throw new Error(`Supabase sign-in failed (${res.status()}): ${body}`);
  }
  const session = (await res.json()) as SupabaseSession;
  await ctx.dispose();
  return session;
}

export async function loginAs(page: Page, session: SupabaseSession): Promise<void> {
  const ref = projectRefFromUrl(SUPABASE_URL);
  const storageKey = `sb-${ref}-auth-token`;
  const storageValue = {
    access_token: session.access_token,
    refresh_token: session.refresh_token,
    expires_in: session.expires_in,
    expires_at: session.expires_at,
    token_type: session.token_type,
    user: session.user,
  };

  // Need to land on an origin matching the app before writing localStorage.
  await page.goto('/login', { waitUntil: 'domcontentloaded' });
  await page.evaluate(
    ([key, value]) => {
      window.localStorage.setItem(key as string, value as string);
    },
    [storageKey, JSON.stringify(storageValue)],
  );
}

export function collectConsoleErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => {
    errors.push(err.message);
  });
  return errors;
}

export async function expectNoConsoleErrors(errors: string[]): Promise<void> {
  const filtered = errors.filter((e) => {
    // Ignore benign third-party noise.
    if (/favicon|googletagmanager|chrome-extension/i.test(e)) return false;
    // Ignore known 404s on optional analytics.
    if (/404.*analytics|404.*gtag/i.test(e)) return false;
    return true;
  });
  expect(filtered, `console errors:\n${filtered.join('\n')}`).toEqual([]);
}
