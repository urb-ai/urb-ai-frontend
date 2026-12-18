import {createServer} from 'vite';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const rules=JSON.parse(fs.readFileSync('src/pages/atelier/rules.json','utf8'));
const documented=[...fs.readFileSync('docs/UrbAI_Reguli_v1.1.md','utf8').replaceAll('\r\n','\n').matchAll(/^- \*\*(R\d{3}) · (.+?)\.\*\* (.+)$/gm)].map(m=>m.slice(1,4));
assert.equal(rules.length,26);assert.deepEqual(rules,documented,'rules.json diferă de registrul din docs');
const svg='<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><circle cx="50" cy="50" r="20"/></svg>';
function reply(r){const {sheet,params,format}=r.request().postDataJSON();
 if(format==='dxf')return r.fulfill({contentType:'application/dxf',body:'0\nEOF\n'});
 const area=params.width*params.depth;
 return r.fulfill({json:sheet==='R'?{variants:[1],source:1,warnings:['Avertisment'],svg}:{stats:{area,gross:2*area,pot:10,cut:.2},rooms:[{name:'Living',area:20}],warnings:[],svg}})}
const srv=await createServer({configFile:false,plugins:[(await import('@vitejs/plugin-react')).default(),{name:'simulation',enforce:'pre',load(id){if(id.endsWith('/src/api/client.js'))return 'export async function getAccessToken(){return "mock"}'}}],server:{host:'127.0.0.1',port:5369,strictPort:true}});
await srv.listen();
let browser;
try{
browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined,args:['--disable-dev-shm-usage']});
const p=await browser.newPage({viewport:{width:1380,height:950}});p.setDefaultTimeout(7500);
const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,200))});
await p.route('**/*',r=>{let u=new URL(r.request().url());if(u.pathname==='/api/cad/plan')return reply(r);return u.origin==='http://127.0.0.1:5369'?r.continue():r.abort()});
await p.goto('http://127.0.0.1:5369/qa/test-preview.html');
await p.locator('.ua-sheet img').waitFor();
await p.locator('.ua-live button').nth(2).click();await p.locator('.ua-live button').nth(4).click();assert.equal(await p.locator('dialog details').count(),26);await p.keyboard.press('Escape');
assert.equal(await p.locator('.urbcad-warn').count(),1);
const saved=p.waitForEvent('download');await p.locator('.urbcad-save').click();assert.equal((await saved).suggestedFilename(),'UrbAI-ResPlan-1.dxf');
const sheet=n=>p.locator('section > nav button').nth(n).click(),place=()=>p.locator('.ua-sheet').evaluate(n=>[n.scrollLeft,n.scrollTop]),percent=()=>p.locator('.ua-live nav button').nth(1).textContent();
await sheet(1);await p.locator('.ua-sheet img[alt$="Parter"]').waitFor();assert.match(await percent(),/^100%/);
await p.locator('.ua-live nav button').nth(2).click();await p.locator('.ua-live nav button').nth(2).click();
await p.locator('.ua-sheet').evaluate(n=>n.scrollTo(120,90));await p.waitForTimeout(150);const before=await place();assert.deepEqual(before,[120,90]);
await sheet(2);await p.locator('.ua-sheet img[alt$="Etaj"]').waitFor();assert.deepEqual(await place(),before);assert.match(await percent(),/^225%/);
await sheet(3);await p.locator('.ua-sheet img[alt$="Amplasare"]').waitFor();assert.match(await percent(),/^100%/);
await sheet(0);await p.locator('.ua-sheet img[alt$="ResPlan"]').waitFor();
const choose=i=>p.locator('.ua-preview nav button').nth(i).click();
await choose(1);const b=p.frameLocator('iframe[title^="Bloc"]');
await b.locator('#stage svg').waitFor();await b.locator('#rulesBtn').click();assert.equal(await b.locator('details').count(),26);await b.locator('#dismiss').click();
for(let i of [1,2,3,4,5]){await b.locator('#tabs button').nth(i).click(); await b.locator('#stage '+(i===5?'img':i===4?'canvas':'svg')).waitFor()}
await b.locator('#four').click();assert.match(await b.locator('#caption').textContent(),/veche/);
const download=p.waitForEvent('download');await b.locator('#pdf').click();console.log((await download).suggestedFilename());
await choose(2);let c=p.frameLocator('iframe[title^="Casă"]');await c.locator('#drawings').click();await c.frameLocator('#plans').locator('body').waitFor();
await choose(1);assert.equal(await b.locator('#reg').textContent(),'P+3');
await choose(0);await p.locator('.ua-sheet img').waitFor();
await p.setViewportSize({width:390,height:844});assert.ok(await p.evaluate(()=>{const n=document.querySelector('.urbcad');return n.scrollWidth<=n.clientWidth+1}),'derulare orizontală pe mobil');await p.locator('.ua-sheet img').scrollIntoViewIfNeeded();assert.ok(await p.locator('.ua-sheet img').isVisible());
assert.deepEqual(errors,[]);console.log('OK');
}finally{await browser?.close();await srv.close()}
