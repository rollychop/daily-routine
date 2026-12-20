// End-to-end checks in real Chromium, run by GitHub Actions before each deploy.
// Also writes the screenshots used in the README and the app's install sheet (shots/).
// Run locally: npm i --no-save playwright @axe-core/playwright && npx playwright install chromium && node tests/e2e.mjs
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, path.normalize(p));
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('nf'); }
  res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
await new Promise(r => server.listen(4173, '127.0.0.1', r));
const URL0 = 'http://127.0.0.1:4173/';
process.chdir(root);
fs.mkdirSync('shots', { recursive: true });

let failed = 0;
const poll = async (fn, ms = 5000) => { const t = Date.now(); for (;;) { try { const v = await fn(); if (v) return v; } catch (e) {} if (Date.now() - t > ms) return false; await new Promise(r => setTimeout(r, 100)); } };
const idbEval = (page, body) => page.evaluate(`new Promise(res => { const to = setTimeout(() => res(null), 3000); const q = indexedDB.open('daily-routine'); q.onerror = () => res(null); q.onsuccess = () => { const d = q.result; if (!d.objectStoreNames.contains('days')) return res(null); const st = d.transaction('days').objectStore('days'); ${body} } })`);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const browser = await chromium.launch();
const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, timezoneId: 'Asia/Kolkata', locale: 'en-IN' };

function watch(page, errors) {
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text() + ' ' + (m.location().url || '')); });
}

// ---------- 1. PWA: manifest, icons, service worker, offline ----------
{
  const ctx = await browser.newContext(phone);
  const page = await ctx.newPage();
  const errors = []; watch(page, errors);
  await page.goto(URL0);
  const man = await (await page.request.get(URL0 + 'manifest.webmanifest')).json();
  ok(man.name && man.short_name && man.start_url && man.display === 'standalone', 'manifest has name, start_url, standalone');
  for (const ic of man.icons) {
    const r = await page.request.get(URL0 + ic.src);
    ok(r.ok(), 'icon loads: ' + ic.src);
  }
  ok(man.icons.some(i => i.purpose === 'maskable' && i.sizes === '512x512'), 'maskable 512 icon');
  ok((await page.request.get(URL0 + 'icons/apple-touch-icon.png')).ok(), 'apple touch icon loads');
  const swOk = await page.evaluate(() => Promise.race([navigator.serviceWorker.ready.then(r => !!r.active), new Promise(r => setTimeout(() => r(false), 15000))]));
  ok(swOk, 'service worker active');
  await page.reload(); // now controlled by the service worker
  ok(await page.evaluate(() => !!navigator.serviceWorker.controller), 'page controlled by service worker');
  const missing = await page.evaluate(async () => {
    const c = await caches.open('dr-shell-__BUILD__');
    const files = ['./', 'index.html', 'plan.html', 'manifest.webmanifest', 'favicon.svg', 'fonts/instrument-sans-medium.woff2', 'icons/icon-192.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png'];
    const out = []; for (const f of files) if (!(await c.match(f))) out.push(f); return out;
  });
  ok(missing.length === 0, 'offline cache holds every app file ' + missing.join(','));

  // tick the first block, then check it survives offline reload
  await page.locator('#rl .rb').first().click();
  ok(await page.locator('#rl .rb').first().getAttribute('data-v') === 'd', 'first block marked done');
  const inDb = await poll(() => idbEval(page, "const r = st.count(); r.onsuccess = () => res(r.result || null);"));
  ok(inDb >= 1, 'day saved in IndexedDB (' + inDb + ')');
  ok(await page.evaluate(() => localStorage.getItem('dr-days-v1')) === null, 'days are not kept in localStorage any more');
  // a second tab sees the change without reloading
  const p2 = await ctx.newPage(); await p2.goto(URL0); await p2.locator('#rl .rb').first().waitFor();
  await page.locator('#rl .rb').nth(2).click();
  ok(await poll(async () => (await p2.locator('#rl .rb').nth(2).getAttribute('data-v')) === 'd'), 'another open tab updates by itself');
  await p2.close();
  // hold a block to mark it skipped
  const b2 = page.locator('#rl .rb').nth(1); const bb = await b2.boundingBox();
  await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await page.mouse.down(); await page.waitForTimeout(800); await page.mouse.up();
  ok(await b2.getAttribute('data-v') === 's', 'holding a block marks it skipped');
  // Android back closes the sheet, not the app
  await page.locator('#tab-set').click(); await page.waitForTimeout(300);
  await page.goBack(); await page.waitForTimeout(300);
  ok(!(await page.locator('#sheet').evaluate(e => e.classList.contains('on'))) && page.url().startsWith(URL0), 'back button closes Settings');
  await ctx.setOffline(true);
  const resp = await page.reload();
  ok(resp && resp.fromServiceWorker(), 'reload offline is answered by the service worker');
  await page.locator('#rl .rb').first().waitFor();
  ok(await page.locator('#rl .rb').count() >= 1, 'app opens offline');
  ok(await page.locator('#rl .rb').first().getAttribute('data-v') === 'd', 'ticked block still there offline');
  await page.locator('#tab-plan').click();
  const fr = page.frameLocator('#pfr');
  await fr.locator('#tab-routine').waitFor({ timeout: 10000 });
  ok((await fr.locator('#v-routine').innerText()).length > 100, 'Plan tab opens offline');
  ok(!(await fr.locator('header.top').isVisible()), 'Plan tab hides its own header inside the app');
  await fr.locator('#tab-meals').click(); await fr.locator('#tab-shop').click(); await page.waitForTimeout(200);
  await page.locator('#pback').click(); await page.waitForTimeout(400);
  ok(!(await page.evaluate(() => document.body.classList.contains('plan'))), 'one tap on Daily log leaves Plan, even after switching Plan tabs');
  await page.locator('#tab-plan').click();
  await page.locator('#pback').click();
  await ctx.setOffline(false);
  ok(errors.length === 0, 'no page errors: ' + errors.join(' | '));
  await ctx.close();
}

// ---------- 1b. Days saved by older versions move into IndexedDB ----------
{
  const ctx = await browser.newContext(phone);
  const page = await ctx.newPage();
  await page.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('dr-days-v1', JSON.stringify({ '2026-11-30': { blocks: { 0: 'd' }, meals: [1, 0, 0, 0], water: 4, updated: 5 } })); } });
  await page.goto(URL0);
  const moved = await poll(() => idbEval(page, "const r = st.get('2026-11-30'); r.onsuccess = () => res(!!r.result && r.result.water === 4);"));
  ok(moved && await poll(async () => (await page.evaluate(() => localStorage.getItem('dr-days-v1'))) === null), 'old days move into IndexedDB');
  await ctx.close();
}

// ---------- 2. Features: edit plan, targets, backup, theme ----------
{
  const ctx = await browser.newContext({ ...phone, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = []; watch(page, errors);
  await page.clock.setFixedTime(new Date('2026-12-16T09:00:00+05:30')); // a Wednesday
  await page.goto(URL0);
  await page.locator('#tab-set').click();
  await page.locator('#tp').fill('110'); await page.locator('#tp').blur();
  await page.locator('#tw').fill('10'); await page.locator('#tw').blur();
  ok(await page.locator('#cups .cup').count() === 10, 'water target changes glasses');
  await page.locator('#edb').click();
  await page.locator('#eadd').click();
  const nm = page.locator('#elist .eb').last().locator('[data-f=name]');
  await nm.fill('Read 20 pages'); await nm.blur();
  await page.keyboard.press('Escape'); await page.waitForTimeout(200); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  ok(await page.locator('#rl .rb', { hasText: 'Read 20 pages' }).count() === 1, 'new block shows on the day');
  ok(await page.locator('#rl .tag').count() <= 1, 'only one block is marked Now');
  ok((await page.locator('#pt').innerText()).includes('of 110 g'), 'protein target used');
  await page.locator('#tab-set').click();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('#dlb').click()]);
  const j = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
  ok(j.app === 'daily-routine' && j.settings && j.settings.targets.protein === 110, 'backup file has plan and targets');
  await page.locator('#thm [data-t=dark]').click();
  ok(await page.evaluate(() => document.documentElement.dataset.theme) === 'dark', 'dark theme applies');
  const axe = await new AxeBuilder({ page }).disableRules(['color-contrast']).analyze();
  const bad = axe.violations.filter(v => v.impact === 'critical' || v.impact === 'serious');
  for (const v of axe.violations) console.log(`  axe ${v.impact}: ${v.id} (${v.nodes.length})`);
  ok(bad.length === 0, 'no serious accessibility problems in Settings');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('#sheet.on'));
  const axe2 = await new AxeBuilder({ page }).analyze();
  for (const v of axe2.violations) console.log(`  axe day ${v.impact}: ${v.id} (${v.nodes.length}) ${v.nodes.slice(0, 2).map(n => n.target.join(' ')).join(', ')}`);
  ok(axe2.violations.filter(v => v.impact === 'critical').length === 0, 'no critical accessibility problems on Day');
  ok(errors.length === 0, 'no page errors: ' + errors.join(' | '));
  await ctx.close();
}

// ---------- 3. Screenshots with sample data (not anyone's real data) ----------
const seed = () => {
  if (window.top !== window) return;
  const key = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const days = {}; let s = 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const now = new Date();
  for (let i = 1; i <= 24; i++) {
    const d = new Date(now); d.setDate(d.getDate() - i);
    if (rnd() < 0.12) continue;
    const blocks = {}; for (let b = 0; b < 8; b++) { const x = rnd(); if (x < 0.72) blocks[b] = 'd'; else if (x < 0.82) blocks[b] = 's'; }
    const meals = [0, 1, 2, 3].map(() => rnd() < 0.8 ? 1 : 0);
    days[key(d)] = { date: key(d), blocks, meals, water: 3 + Math.floor(rnd() * 6), sleep: 6 + Math.round(rnd() * 4) / 2, energy: Math.floor(rnd() * 5), weight: Math.round((74 - i * 0.05 + rnd() * 0.6) * 10) / 10, extra: rnd() < 0.3 ? 10 : 0, note: '', updated: d.getTime() };
  }
  const t = key(now);
  days[t] = { date: t, blocks: { 0: 'd', 1: 'd', 2: 'd' }, meals: [1, 0, 0, 0], water: 3, sleep: 7.5, energy: 3, weight: 72.8, extra: 0, note: 'Good start. Walked 4 km.', updated: Date.now() };
  localStorage.setItem('dr-days-v1', JSON.stringify(days));
  localStorage.setItem('dr-inst-hide', JSON.stringify(Date.now() + 864e5));
};
async function shots(theme) {
  const ctx = await browser.newContext({ ...phone, colorScheme: theme });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date('2026-12-17T10:20:00+05:30'));
  await page.addInitScript(seed);
  await page.goto(URL0);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `shots/day-${theme}.png` });
  await page.locator('#tab-cal').click(); await page.waitForTimeout(200);
  await page.screenshot({ path: `shots/calendar-${theme}.png` });
  if (theme === 'light') {
    await page.locator('#tab-set').click(); await page.waitForTimeout(400);
    await page.screenshot({ path: 'shots/settings-light.png' });
    await page.locator('#edb').click(); await page.waitForTimeout(400);
    await page.screenshot({ path: 'shots/edit-light.png' });
    await page.keyboard.press('Escape'); await page.waitForTimeout(200); await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    await page.locator('#tab-plan').click(); await page.waitForTimeout(800);
    await page.screenshot({ path: 'shots/plan-light.png' });
  }
  await ctx.close();
  if (theme === 'light') {
    const w = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, timezoneId: 'Asia/Kolkata', locale: 'en-IN' });
    const p = await w.newPage();
    await p.clock.setFixedTime(new Date('2026-12-17T10:20:00+05:30'));
    await p.addInitScript(seed);
    await p.goto(URL0); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
    await p.screenshot({ path: 'shots/wide-light.png' });
    await w.close();
  }
}
await shots('light');
await shots('dark');
ok(fs.existsSync(path.join(root, 'shots/day-light.png')), 'screenshots written');

if (process.env.PRINT_SHOTS) {
  for (const f of fs.readdirSync('shots')) {
    const b64 = fs.readFileSync(path.join('shots', f)).toString('base64');
    for (let i = 0; i < b64.length; i += 50000) console.log(`SHOT ${f} ${i / 50000} ${b64.slice(i, i + 50000)}`);
  }
  console.log('SHOTS END');
  await new Promise(r => process.stdout.write('', r));
}
await browser.close();
server.close();
console.log(failed ? `${failed} check(s) failed` : 'All checks passed');
process.exit(failed ? 1 : 0);
