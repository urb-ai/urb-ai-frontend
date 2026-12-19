// Testul interfeței: aplicația compilată, în browser, cu răspunsurile reale ale motorului pentru tema de acceptanță.
/* global process */
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

const out = process.argv[2] || 'out';
mkdirSync(out, { recursive: true });
const fixture = (name) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url));
const first = JSON.parse(fixture('proiect.json')), second = JSON.parse(fixture('proiect-15.json'));
const THEME = 'Casă P+1. 10 x 9 metri. 90 mp construiți pe nivel. 180 mp desfășurați. Teren 20 x 25 metri. Acces sud. Parter cu living, bucătărie deschisă, hol, baie, birou și scară interioară. Etaj cu 3 dormitoare, 2 băi și hol. Acoperiș în două ape.';
const PORT = 4173, ORIGIN = `http://localhost:${PORT}`;
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'inherit', detached: true });
for (let i = 0; ; i++) {
  try { if ((await fetch(ORIGIN)).ok) break; } catch { if (i > 60) throw new Error('serverul nu a pornit'); }
  await new Promise((r) => setTimeout(r, 250));
}

const user = { id: '00000000-0000-4000-8000-000000000001', aud: 'authenticated', role: 'authenticated', email: 'test@example.com', user_metadata: { full_name: 'Test' }, app_metadata: {} };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const exp = Math.floor(Date.now() / 1000) + 36000;
const session = { access_token: `${b64({ alg: 'HS256' })}.${b64({ sub: user.id, exp })}.x`, refresh_token: 'x', token_type: 'bearer', expires_in: 36000, expires_at: exp, user };
const db = { conversations: [], messages: [] };
const calls = [], chats = [];
let current = first, refuse = false, allowed = false, tests = 0;

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const context = await browser.newContext({ viewport: { width: 1600, height: 950 }, acceptDownloads: true });
await context.addInitScript((s) => localStorage.setItem('sb-test-auth-token', JSON.stringify(s)), session);
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*' };
const json = (route, body, status = 200) => route.fulfill({ status, headers: cors, contentType: 'application/json', body: JSON.stringify(body) });

await context.route('https://test.supabase.co/**', async (route) => {
  const r = route.request(), url = new URL(r.url()), table = url.pathname.split('/').pop();
  if (r.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
  if (url.pathname.startsWith('/auth/')) return json(route, user);
  if (!db[table]) return json(route, []);
  if (r.method() === 'POST') {
    const row = { id: crypto.randomUUID(), created_at: new Date().toISOString(), updated_at: new Date().toISOString(), ...[].concat(r.postDataJSON())[0] };
    db[table].push(row);
    return json(route, row, 201);
  }
  return json(route, db[table]);
});
await context.route('http://api.test/**', async (route) => {
  const r = route.request(), path = new URL(r.url()).pathname;
  if (r.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
  if (path === '/api/chat/stream') {
    const body = r.postDataJSON();
    chats.push(body);
    const events = chats.length === 1
      ? [{ type: 'generating', message: 'Se generează compartimentarea, planșele și modelul 3D…' },
        { type: 'document_generated', documentType: 'arhitectura', title: 'Casă P+1', message: 'Proiectul de arhitectură este gata.', documentText: 'Am generat proiectul din tema ta.\n\n- **Parter**: Living 29,87 mp',
          files: [{ format: 'arhitectura', filename: 'Casă P+1', projectId: first.project.id, revision: 1 }, { format: 'dxf', filename: 'Casă P+1.dxf', projectId: first.project.id, architectureExport: 'dxf' }] },
        { done: true, credits_charged: 1, balance_after: 9999, durata_s: 9 }]
      : [{ type: 'generating', message: 'Se analizează tema de arhitectură…' }, { type: 'answer', content: 'Tema conține incompatibilități: 90 m², nu 120 m².' }, { done: true, credits_charged: 1, balance_after: 9998, durata_s: 3 }];
    return route.fulfill({ headers: cors, contentType: 'text/event-stream', body: events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join('') });
  }
  if (path === '/api/architecture/test-theme') {
    if (r.method() === 'GET') return allowed ? json(route, { available: true, text: THEME }) : json(route, { error: 'Contul nu are acces la mediul de test.' }, 403);
    tests++;
    return json(route, { title: 'Casă P+1', text: 'Am generat proiectul din tema de acceptanță.', motor_ms: 5000, files: [{ format: 'arhitectura', filename: 'Casă P+1', projectId: first.project.id, revision: 1 }] });
  }
  if (path.startsWith('/api/architecture/')) {
    const action = path.split('/')[4];
    if (!action) return json(route, current);
    const body = r.postDataJSON();
    calls.push({ action, ...body });
    if (action === 'export') return route.fulfill({ headers: cors, contentType: 'application/octet-stream', body: body.format === 'glb' ? fixture('proiect.glb') : Buffer.from('fisier') });
    if (refuse) return json(route, { error: 'Valoarea este în afara intervalului.', issues: [{ message: 'Intervalul admis este 5–30 cm.' }] }, 422);
    current = action === 'undo' ? { ...first, project: { ...first.project, canRedo: true } } : second;
    return json(route, current);
  }
  if (path === '/api/credits/balance') return json(route, { balance: 10000, monthly_allowance: 10000, plan: 'free' });
  return json(route, {});
});

const page = await context.newPage();
const problems = [];
page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) problems.push(m.text()); });
let step = 0;
const ok = (text) => console.log(`OK ${++step}. ${text}`);
const shot = (name) => page.screenshot({ path: `${out}/${name}.png` });
const atelier = page.getByRole('complementary', { name: 'Atelier de arhitectură' });
const button = (name, exact = true) => atelier.getByRole('button', { name, exact });
const box = () => atelier.locator('.at-sheet svg').getAttribute('viewBox');
const send = async (text) => { await page.getByPlaceholder('Întreabă orice', { exact: false }).last().fill(text); await page.getByRole('button', { name: 'Trimite' }).last().click(); };

try {
  const start = page.getByRole('button', { name: 'Testează atelierul de arhitectură' });
  const denied = page.waitForResponse((r) => r.url().endsWith('/test-theme') && r.status() === 403);
  await page.goto(`${ORIGIN}/app`);
  await denied;
  await page.waitForTimeout(300);
  assert.equal(await start.count(), 0);
  allowed = true;
  await page.reload();
  await start.waitFor();
  await shot('00-buton-test');
  await start.click();
  await button('Parter').waitFor();
  await atelier.locator('.at-sheet svg').waitFor();
  assert.deepEqual([tests, chats.length], [1, 0]);
  await page.getByText('Am generat proiectul din tema de acceptanță.').waitFor();
  await page.goto(`${ORIGIN}/app?atelier=test`);
  await button('Parter').waitFor();
  assert.deepEqual([tests, chats.length], [2, 0]);
  ok('butonul de test și linkul direct deschid atelierul fără apel la chat; contul nepermis nu vede butonul');

  db.conversations.length = 0;
  db.messages.length = 0;
  await page.goto(`${ORIGIN}/app`);
  await send(THEME);
  await button('Parter').waitFor();
  assert.equal(chats[0].messages[0].content, THEME);
  assert.equal(chats[0].architectureProjectId, undefined);
  await atelier.locator('.at-sheet svg').waitFor();
  assert.equal(await page.locator('iframe').count(), 0);
  await shot('01-chat-parter');
  ok('proiectul se deschide automat în panoul din dreapta, fără iframe');

  const seen = new Set();
  for (const [tab, subs] of [['Planuri', ['Parter', 'Etaj 1']], ['Acoperiș', []], ['Fațade', ['Sud', 'Nord', 'Est', 'Vest']], ['Secțiuni', ['A-A', 'B-B']], ['Amplasare', []]]) {
    await button(tab).click();
    for (const s of subs.length ? subs : [null]) {
      if (s) await button(s).click();
      const svg = await atelier.locator('.at-sheet svg').innerHTML();
      assert.ok(svg.length > 2000, `${tab} ${s}`);
      seen.add(svg.slice(0, 6000) + svg.length);
      assert.match(await atelier.locator('.at-foot').innerText(), /1:\d+/);
      if (s !== 'Nord' && s !== 'Vest') await shot(`02-${tab}-${s || ''}`.normalize('NFD').replace(/[^\w-]/g, ''));
    }
  }
  assert.equal(seen.size, 10);
  ok('10 vederi distincte: parter, etaj, acoperiș, patru fațade, două secțiuni, amplasare');

  await button('Planuri').click();
  await button('Parter').click();
  const home = await box();
  const area = await atelier.locator('.at-sheet').boundingBox();
  await page.mouse.move(area.x + area.width * .4, area.y + area.height * .4);
  await page.mouse.wheel(0, -500);
  await page.waitForFunction((h) => document.querySelector('.at-sheet svg').getAttribute('viewBox') !== h, home); // evenimentul de rotiță este asincron
  const zoomed = await box();
  assert.ok(Number(zoomed.split(' ')[2]) < Number(home.split(' ')[2]));
  await page.mouse.down(); await page.mouse.move(area.x + area.width * .5, area.y + area.height * .5, { steps: 4 }); await page.mouse.up();
  const panned = await box();
  assert.notEqual(panned, zoomed);
  await button('Etaj 1').click();
  assert.equal(await box(), panned);
  await button('Încadrare').click();
  assert.equal(await box(), home);
  await atelier.getByLabel('Detaliu').selectOption({ index: 2 });
  assert.notEqual(await box(), home);
  await button('Încadrare').click();
  ok('zoom, deplasare, încadrare, detaliu; cadrul se păstrează între parter și etaj (R019)');

  await button('Parter').click();
  await button('Straturi').click();
  const layers = atelier.getByRole('region', { name: 'Straturi' });
  await layers.getByLabel('Mobilier').uncheck();
  assert.equal(await atelier.locator('[data-layer=MOBILIER]').first().isVisible(), false);
  await layers.getByLabel('Mobilier').check();
  await button('Straturi').click();
  await atelier.locator('.at-foot').getByLabel('Cote').uncheck();
  assert.equal(await atelier.locator('[data-layer=COTE]').first().isVisible(), false);
  await button('Mărește').click();
  const kept = await box();
  assert.notEqual(kept, home);
  await button('Versiuni').click();
  await atelier.locator('[data-id="R-P-living"]').first().click({ force: true });
  await atelier.getByRole('region', { name: 'Element selectat' }).getByText('R-P-living', { exact: true }).waitFor();
  assert.equal(await box(), kept);
  assert.equal(await atelier.locator('[data-layer=COTE]').first().isVisible(), false);
  await atelier.getByRole('region', { name: 'Element selectat' }).getByLabel('Închide').click();
  await button('Versiuni').click();
  await button('Încadrare').click();
  await atelier.locator('.at-foot').getByLabel('Cote').check();
  ok('straturile se ascund și se afișează; zoomul și straturile rămân la selecție și la deschiderea panourilor');

  const win = first.model.openings.find((o) => o.kind === 'window' && o.levelId === 'P');
  await atelier.locator(`[data-id="${win.id}"]`).first().click({ force: true });
  const inspector = atelier.getByRole('region', { name: 'Element selectat' });
  await inspector.getByText(win.id).waitFor();
  await shot('03-selectie');
  await inspector.getByLabel('Lățime', { exact: true }).fill('110');
  await inspector.getByLabel('Lățime', { exact: true }).press('Enter');
  await atelier.getByText('Versiunea 2 ·').waitFor();
  assert.deepEqual(calls.at(-1), { action: 'edit', ops: [{ op: 'setOpening', openingId: win.id, width: 1.1 }], head: 1 });
  await button('Undo').click();
  await atelier.getByText('Versiunea 1 ·').waitFor();
  assert.equal(calls.at(-1).action, 'undo');
  ok('selectarea unei ferestre, schimbarea lățimii și Undo');

  const wall = first.model.walls.find((w) => w.kind === 'partition' && w.levelId === 'P');
  if (await inspector.isVisible()) await inspector.getByLabel('Închide').click();
  await atelier.locator(`[data-id="${wall.id}"]`).first().click({ force: true });
  await inspector.getByText(wall.id, { exact: true }).waitFor();
  await inspector.getByRole('button', { name: wall.axis === 'x' ? 'est' : 'nord', exact: true }).click();
  await atelier.getByText('Versiunea 2 ·').waitFor();
  assert.deepEqual(calls.at(-1).ops, [{ op: 'moveWall', wallId: wall.id, delta: .1 }]);
  await button('Undo').click();
  await atelier.getByText('Versiunea 1 ·').waitFor();
  if (await inspector.isVisible()) await inspector.getByLabel('Închide').click();
  ok('mutarea unui perete despărțitor');

  const slider = atelier.getByLabel('Glisor înălțime parter');
  await slider.focus();
  await slider.press('ArrowRight');
  await atelier.getByText('Versiunea 2 ·').waitFor();
  assert.deepEqual(calls.at(-1).ops, [{ op: 'setStoreyHeight', levelId: 'P', value: 3.05 }]);
  await button('Undo').click();
  await atelier.getByText('Versiunea 1 ·').waitFor();
  ok('glisorul de înălțime trimite modificarea la motor');

  await button('Toți parametrii').click();
  const before = await atelier.locator('.at-sheet svg').innerHTML();
  const field = atelier.getByLabel('Termoizolație', { exact: true });
  assert.equal(await field.inputValue(), '10');
  await field.fill('15');
  await field.press('Enter');
  await atelier.getByText('Termoizolație: 10 → 15 cm').waitFor();
  assert.deepEqual(calls.at(-1), { action: 'edit', ops: [{ op: 'setParameter', key: 'insulation', value: .15 }], head: 1 });
  assert.notEqual(await atelier.locator('.at-sheet svg').innerHTML(), before);
  assert.equal(await field.inputValue(), '15');
  await shot('04-parametri');
  ok('termoizolația 10 → 15 cm din panoul de parametri actualizează planșa');

  refuse = true;
  await field.fill('90'); await field.press('Enter');
  await atelier.getByRole('alert').getByText('Intervalul admis').waitFor();
  assert.equal(await field.inputValue(), '15');
  refuse = false;
  ok('o valoare imposibilă este explicată și câmpul revine');

  assert.equal(chats.length, 1);
  ok('editările nu au făcut niciun apel la chat');

  await button('Versiuni').click();
  assert.equal(await atelier.locator('.at-versions li').count(), second.project.revisions.length);
  await button('Versiuni').click();

  const t3d = Date.now();
  await page.evaluate(() => { window.blocaje = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.blocaje.push(Math.round(e.duration)))).observe({ type: 'longtask' }); });
  await button('Model 3D').click();
  for (let state = {}; !state.w || state.text !== '';) {
    if (Date.now() - t3d > 120000) throw new Error(`3D neafișat: ${JSON.stringify(state)}`);
    await new Promise((r) => setTimeout(r, 500));
    state = await page.evaluate(() => { const h = document.querySelector('.at-3d'), c = h?.querySelector('canvas'); return { w: c?.clientWidth, buffer: c?.width, text: document.querySelector('.at-3d-status')?.innerText || '', blocaje: window.blocaje }; });
  }
  console.log(`   modelul 3D afișat în ${Date.now() - t3d} ms`);
  await page.waitForTimeout(1500);
  await shot('05-model-3d');
  const full = await atelier.locator('.at-3d canvas').screenshot();
  const c = await atelier.locator('.at-3d canvas').boundingBox();
  await page.mouse.move(c.x + c.width / 2, c.y + c.height / 2); await page.mouse.down(); await page.mouse.move(c.x + c.width / 2 + 180, c.y + c.height / 2 + 10, { steps: 6 }); await page.mouse.up();
  await page.waitForTimeout(800);
  assert.ok(!full.equals(await atelier.locator('.at-3d canvas').screenshot()));
  await button('NV').click();
  await page.waitForTimeout(500);
  await shot('05b-model-3d-nv');
  await button('SE').click();
  await atelier.locator('.at-foot').getByLabel('Acoperiș').uncheck();
  await atelier.locator('.at-foot').getByLabel(first.model.levels[1].name).uncheck();
  await page.waitForTimeout(800);
  await shot('06-model-3d-parter');
  ok('modelul 3D se rotește, acoperișul și etajul se pot ascunde');

  await atelier.getByRole('button', { name: /^Reguli/ }).click();
  assert.equal(await atelier.locator('.at-rule').count(), 26);
  await shot('07-verificari');
  ok('cele 26 de reguli cu statusurile lor');

  await button('Export').click();
  const [file] = await Promise.all([page.waitForEvent('download'), button('Fațada sud, PDF').click()]);
  assert.match(file.suggestedFilename(), /^Casă P\+1 v2 Fațada sud\.pdf$/);
  assert.deepEqual(calls.at(-1), { action: 'export', format: 'pdf', views: ['fatada-S'] });
  await shot('08-export');
  ok('export separat pe planșă');

  await button('Planuri').click();
  await button('Parter').click();
  await button('Extinde').click();
  await page.waitForTimeout(200);
  assert.equal((await atelier.boundingBox()).width, 1600);
  await shot('09-ecran-complet');
  await button('Restrânge').click();
  await button('Închide atelierul').click();
  await atelier.waitFor({ state: 'detached' });
  await page.getByRole('button', { name: /Casă P\+1.*interactiv/ }).click();
  await button('Parter').waitFor();
  ok('ecran complet, închidere și redeschidere de pe card');

  await send('Casă P+1 de 10 x 9 m cu 120 mp construiți pe nivel');
  await page.getByText('90 m², nu 120 m².').waitFor();
  assert.equal(chats[1].architectureProjectId, first.project.id);
  ok('tema imposibilă este explicată; conversația trimite numai id-ul proiectului');

  const saved = db.messages.map((m) => m.content).find((t) => t.startsWith('{"type":"document"'));
  assert.equal(JSON.parse(saved).files[0].projectId, first.project.id);
  ok('mesajul salvat păstrează referința la proiect');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(400);
  assert.equal((await atelier.boundingBox()).width, 390);
  await shot('10-telefon');
  ok('atelierul încape pe telefon');

  assert.deepEqual(problems, []);
  ok('fără erori în consolă');
} catch (e) {
  await shot('eroare').catch(() => {});
  console.error('EȘEC după pasul', step, e, problems);
  process.exitCode = 1;
} finally {
  await browser.close();
  process.kill(-server.pid);
}
