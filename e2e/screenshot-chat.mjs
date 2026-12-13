import { chromium } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));

const BASE_URL = process.env.E2E_FRONTEND_URL ?? 'http://localhost:5173';
const SUPABASE_URL = process.env.E2E_SUPABASE_URL ?? 'https://tfygpfkdkkuwxwayzlmh.supabase.co';
const PROJECT_REF = SUPABASE_URL.match(/^https?:\/\/([^.]+)\.supabase\.co/)?.[1] ?? '';

// Fake a logged-in session so the ProtectedRoute lets us into /app.
// The session is syntactically valid but not verified by any backend here —
// we never hit the backend because we also stub the chat stream in-page.
const now = Math.floor(Date.now() / 1000);
const fakeSession = {
  access_token: 'local-screenshot-token',
  refresh_token: 'local-screenshot-refresh',
  expires_in: 3600,
  expires_at: now + 3600,
  token_type: 'bearer',
  user: {
    id: '00000000-0000-0000-0000-000000000001',
    email: 'screenshot@urbai.local',
    user_metadata: { full_name: 'Screenshot User' },
  },
};

const sampleMarkdown = `## Reglementări PUZ

Documentul **Plan Urbanistic Zonal (PUZ)** se întocmește conform Legii 169/2026.

### Elemente obligatorii

- Memoriu general cu descrierea zonei de studiu
- Piese desenate: plan de încadrare, plan de situație, regulament local
- Studii de fundamentare: *geotehnic*, *hidrologic*, *trafic*
- Avize și acorduri emise de autoritățile competente

### Procentele maxime permise

| Indicator | Valoare maximă | Observații |
| --- | --- | --- |
| POT | 50% | pentru UTR mixt |
| CUT | 2,0 | mediu urban |
| RH | P+4E | zonă centrală |

> Valorile pot fi ajustate prin HCL dacă există \`documentații suport\`.

---

Pentru detalii suplimentare consultați \`art. 42\` din codul amenajării teritoriului.
`;

async function run() {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  // Reach the origin first so we can write localStorage.
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' });
  if (PROJECT_REF) {
    await page.evaluate(
      ([key, value]) => window.localStorage.setItem(key, value),
      [`sb-${PROJECT_REF}-auth-token`, JSON.stringify(fakeSession)],
    );
  }

  await page.goto(`${BASE_URL}/app`, { waitUntil: 'networkidle' });

  // Inject sample assistant message directly into the chat state by
  // reaching into the rendered DOM: we find the messages container and
  // inject HTML through an intermediate trick — easier path: dispatch a
  // custom event that App code could listen to, but the simpler approach
  // here is to render a message by hand using ReactMarkdown's final HTML.
  //
  // Simpler still: fill the textarea with the markdown, click send, and
  // stub the SSE response. But that depends on backend. For a pure UI
  // screenshot we build the DOM structure the real component would produce
  // and inject it under the Messages container.
  await page.evaluate((md) => {
    // Find the empty-state or the scroll area and mount a quick markdown
    // preview using a DOM node that reuses `.chat-markdown` styles.
    const host = document.body;
    const overlay = document.createElement('div');
    overlay.setAttribute('data-testid', 'screenshot-overlay');
    overlay.style.cssText = [
      'position:fixed',
      'inset:0',
      'background:#faf9f5',
      'overflow:auto',
      'z-index:9999',
      'padding:48px 24px 160px',
      'box-sizing:border-box',
    ].join(';');

    const inner = document.createElement('div');
    inner.style.cssText = [
      'max-width:720px',
      'margin:0 auto',
      'display:flex',
      'flex-direction:column',
      'gap:28px',
    ].join(';');

    // User bubble.
    const userWrap = document.createElement('div');
    userWrap.style.cssText = 'display:flex;justify-content:flex-end;width:100%';
    const userBubble = document.createElement('div');
    userBubble.style.cssText = [
      'max-width:80%',
      'background:#f0eee6',
      'border-radius:18px',
      'padding:10px 16px',
      'font-family:"DM Sans",system-ui,sans-serif',
      'font-size:15.5px',
      'color:#1f1e1d',
      'line-height:1.55',
    ].join(';');
    userBubble.textContent = 'Ce reglementări sunt pentru un PUZ? Dă-mi și un tabel cu POT/CUT.';
    userWrap.appendChild(userBubble);
    inner.appendChild(userWrap);

    // Assistant message — mount React-rendered markdown via
    // ReactMarkdown? Can't require it here. Instead render the final HTML
    // that react-markdown would produce. For the screenshot this is enough.
    const assistant = document.createElement('div');
    assistant.className = 'chat-markdown';
    assistant.style.width = '100%';
    assistant.innerHTML = `
      <h2>Reglementări PUZ</h2>
      <p>Documentul <strong>Plan Urbanistic Zonal (PUZ)</strong> se întocmește conform Legii 169/2026.</p>
      <h3>Elemente obligatorii</h3>
      <ul>
        <li>Memoriu general cu descrierea zonei de studiu</li>
        <li>Piese desenate: plan de încadrare, plan de situație, regulament local</li>
        <li>Studii de fundamentare: <em>geotehnic</em>, <em>hidrologic</em>, <em>trafic</em></li>
        <li>Avize și acorduri emise de autoritățile competente</li>
      </ul>
      <h3>Procentele maxime permise</h3>
      <div class="chat-markdown-table-wrap">
        <table>
          <thead>
            <tr><th>Indicator</th><th>Valoare maximă</th><th>Observații</th></tr>
          </thead>
          <tbody>
            <tr><td>POT</td><td>50%</td><td>pentru UTR mixt</td></tr>
            <tr><td>CUT</td><td>2,0</td><td>mediu urban</td></tr>
            <tr><td>RH</td><td>P+4E</td><td>zonă centrală</td></tr>
          </tbody>
        </table>
      </div>
      <blockquote>Valorile pot fi ajustate prin HCL dacă există <code>documentații suport</code>.</blockquote>
      <hr />
      <p>Pentru detalii suplimentare consultați <code>art. 42</code> din codul amenajării teritoriului.</p>
    `;
    inner.appendChild(assistant);

    overlay.appendChild(inner);

    // Chat bar at bottom, mimicking the real component.
    const bar = document.createElement('div');
    bar.style.cssText = [
      'position:fixed',
      'left:0',
      'right:0',
      'bottom:0',
      'padding:24px 24px 20px',
      'background:linear-gradient(to bottom, rgba(250,249,245,0) 0%, rgba(250,249,245,0.9) 30%, rgba(250,249,245,1) 70%)',
      'display:flex',
      'justify-content:center',
    ].join(';');
    const barInner = document.createElement('div');
    barInner.style.cssText = 'width:100%;max-width:720px;';
    barInner.innerHTML = `
      <div style="background:#ffffff;border:1px solid #e3e1d9;border-radius:20px;padding:14px 16px;box-shadow:0 1px 3px rgba(0,0,0,0.06);display:flex;flex-direction:column;gap:10px;">
        <div style="font-family:'DM Sans',system-ui,sans-serif;font-size:16px;color:#8a877e;line-height:1.5;">Întreabă orice despre urbanism...</div>
        <div style="display:flex;align-items:center;justify-content:space-between;">
          <button type="button" style="width:32px;height:32px;border-radius:50%;background:transparent;border:1px solid #e3e1d9;color:#57544d;display:flex;align-items:center;justify-content:center;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
          </button>
          <button type="button" style="width:32px;height:32px;border-radius:8px;background:#e3e1d9;border:none;color:#8a877e;display:flex;align-items:center;justify-content:center;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="19" x2="12" y2="5"></line><polyline points="5 12 12 5 19 12"></polyline></svg>
          </button>
        </div>
      </div>
      <p style="text-align:center;font-size:11.5px;color:#8a877e;font-family:'DM Sans',system-ui,sans-serif;margin:8px 0 0 0;">UrbAI poate greși. Verificați informațiile importante.</p>
    `;
    bar.appendChild(barInner);
    overlay.appendChild(bar);

    host.appendChild(overlay);
  }, sampleMarkdown);

  // Give Source Serif 4 time to load from Google Fonts.
  await page.waitForTimeout(2000);

  const out = join(__dirname, '..', 'chat-screenshot.png');
  await page.screenshot({ path: out, fullPage: true });
  console.log(`Saved: ${out}`);

  await browser.close();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
