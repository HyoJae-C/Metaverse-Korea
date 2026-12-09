// End-to-end check: blinds and curtains over the home's windows
// (core/window-covers.js): they hang on the nearer window, open and close at
// the window, and the two Gangnam shops show them. Screenshots to a folder if
// one is given.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/window-covers.mjs [screenshot dir]
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';
const S = process.argv[2] || null;
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('ok', msg); };
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 960, height: 640 }, deviceScaleFactor: S ? 2 : 1 });
await useFakeRealtime(ctx, 'cov');
await ctx.addInitScript(() => {
  if (localStorage.getItem('mk.home.forest-lane-apt')) return;
  localStorage.setItem('mk.items', JSON.stringify(['f-blind-white', 'f-blind-wood', 'f-blind-bamboo', 'f-curtain-ivory', 'f-curtain-rose', 'f-curtain-navy']));
  localStorage.setItem('mk.home.forest-lane-apt', JSON.stringify([
    { id: 'bed', x: -3, z: -2.2, ry: 0 }, { id: 'sofa', x: 2.8, z: -2.2, ry: 0 },
    { id: 'f-blind-wood', x: -3, z: -3, ry: 0 }, { id: 'f-curtain-rose', x: 3, z: -3, ry: 0 }]));
});
const page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.goto('http://localhost:4173/?debug&room=e2ecv' + Math.random().toString(36).slice(2, 8));
await page.click('#next-btn').catch(() => {});
await page.fill('#nickname', 'Tester').catch(() => {});
await page.click('#start-btn', { timeout: 90000 }).catch(() => {});
await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
await page.waitForFunction(() => window.__mk, null, { timeout: 60000 });
await page.addStyleTag({ content: '#keys-help,.keys-panel,#keys{display:none!important}' });
await page.evaluate(() => { __mk.homeStub?.(); __mk.enter('forest-lane-apt'); });
await page.waitForFunction(() => __mk.decor() >= 4, null, { timeout: 30000 });
const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('mk.home.forest-lane-apt')).filter((i) => /blind|curtain/.test(i.id)));
const shot = async (n) => { if (!S) return; await page.evaluate(() => { __mk.goto(0, 1.5, Math.PI); __mk.cam?.({ yaw: 0, pitch: 0.1, dist: 5 }); document.getElementById('decor-btn').style.visibility = 'hidden'; }); await page.waitForTimeout(1500); await page.screenshot({ path: `${S}/${n}.png` }); };
const [rw, rd] = await page.evaluate(() => { const r = __mk.roomSize(); return [r.w ?? r[0], r.d ?? r[1]]; });
let hung = await saved();
assert(hung.length === 2 && hung[0].x === -rw / 4 && hung[1].x === rw / 4 && hung.every((i) => i.y > 1 && !i.off), 'one over each window, closed');
await shot('1-closed');
for (const [sx, word] of [[-1, 'blind'], [1, 'curtains']]) {
  await page.evaluate(([x, z]) => __mk.goto(x, z, Math.PI), [sx * rw / 4, -rd / 2 + 1.2]);
  await page.waitForTimeout(700);
  const c = await page.evaluate(() => __mk.choices() || [__mk.action()]);
  assert(c.some((l) => l.includes('🪟') && l.includes(word)), 'at the window: ' + c[0]);
  await page.evaluate(() => { const o = __mk.choices(); __mk.pick(o ? o.findIndex((l) => l.includes('🪟')) : 0); });
  await page.waitForTimeout(500);
}
hung = await saved();
assert(hung.every((i) => i.off), 'both open, kept with the room');
await shot('2-open');
await page.evaluate(() => __mk.leave());
await page.waitForTimeout(1500);
for (const [id, n] of [['sallang-curtains', '3-curtain-shop'], ['haetbit-blinds', '4-blind-shop']]) {
  await page.evaluate((id) => __mk.enter(id), id);
  await page.waitForTimeout(3000);
  await page.evaluate(() => { __mk.goto(0, 2.5, Math.PI); __mk.cam?.({ yaw: 0, pitch: 0.25, dist: 6 }); });
  await page.waitForTimeout(1500);
  if (S) await page.screenshot({ path: `${S}/${n}.png` });
  await page.evaluate(() => __mk.leave());
  await page.waitForTimeout(1500);
}
await page.evaluate(() => { const [x, z, ry] = __mk.doorOf('sallang-curtains'); __mk.goto(x + Math.sin(ry) * 7, z + Math.cos(ry) * 7, ry + Math.PI); __mk.cam?.({ yaw: 0.5, pitch: 0.2, dist: 14 }); });
await page.waitForTimeout(4000);
if (S) await page.screenshot({ path: `${S}/5-street.png` });
assert(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
await browser.close();
