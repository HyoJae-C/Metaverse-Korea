// End-to-end check: the view from the Namsan cable car (game/cable-view.js).
// Two friends get into the same cabin: each sees the other beside them in the
// scene, 25 seconds, inside the draw budget, and both step out on the summit.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/cable-view.mjs http://localhost:4173/ [shot dir] ["&hour=18.6"] [WxH] [down]
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { useFakeRealtime } from './fake-realtime.mjs';

const url = process.argv[2] || 'http://localhost:4173/', shots = process.argv[3], extra = process.argv[4] || '', [W, H] = (process.argv[5] || '960x600').split('x').map(Number), down = process.argv[6] === 'down';
const R = new URL('../../public/regions/another-seoul/', import.meta.url);
const low = JSON.parse(readFileSync(new URL('stores.json', R), 'utf8')).stores.find((q) => q.id === 'namsan-sky-cable').at;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
let ok = false;
try {
  const room = Math.random().toString(36).slice(2, 8);
  const join = async (name) => {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, isMobile: W < 600, hasTouch: W < 600 });
    await useFakeRealtime(ctx, name);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${url}?debug&room=e2e${room}${extra}`);
    await page.click('#next-btn');
    await page.fill('#nickname', name);
    await page.click('#start-btn', { timeout: 90000 });
    await page.waitForSelector('#hud:not([hidden])', { timeout: 60000 });
    if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
    await page.evaluate((p) => window.__mk.place(...(p || window.__mk.cable().top)), down ? null : low);
    return page;
  };
  const pages = await Promise.all(['Hana', 'Dul'].map(join));
  const cable = (p) => p.evaluate(() => window.__mk.cable());
  for (const p of pages) for (let i = 0; !(await cable(p)).ready; i++) { if (i > 200) throw new Error('the view never came'); await wait(150); }
  // Both in, in one go, in the first seconds of a stop.
  const boarded = await Promise.all(pages.map((p) => p.evaluate(async () => {
    for (let i = 0; i < 600; i++) {
      if (Date.now() / 1000 % 15 < 2) { const ch = window.__mk.choices(), k = ch ? ch.findIndex((c) => c.includes('🚡')) : -1; if (k >= 0) window.__mk.pick(k); else if (String(window.__mk.action()).includes('🚡')) window.__mk.act(); if (window.__mk.cable().busy) return true; }
      await new Promise((r) => setTimeout(r, 60));
    }
    return false;
  })));
  if (boarded.includes(false)) throw new Error('not aboard');
  const t0 = Date.now(); let on = 0, people = 0, n = 0, max = null;
  for (const at of [7.5, 12, 18, 24.5]) { // (the doors close up to 6 s in)
    while (Date.now() - t0 < at * 1000) await wait(50);
    const c = await cable(pages[0]), i = await pages[0].evaluate(() => window.__mk.renderInfo());
    if (c.view) { on++; people = c.people; if (!max || i.frameTris > max.frameTris) max = i; }
    console.log(`${at} s: ${i.calls} draws, ${i.frameTris} triangles, ${c.people} people, ${c.mates} with me`, await pages[0].evaluate(() => window.__mk.action()));
    if (shots) await pages[0].screenshot({ path: `${shots}/cable-view-${n++}.png` });
  }
  console.log('cabins', ...(await Promise.all(pages.map(async (p) => (await cable(p)).code))));
  if (on < 4) throw new Error('the view was not on all the way: ' + on);
  for (const p of pages) { const c = await cable(p); if (c.mates !== 1) throw new Error('a friend in the same cabin was not seen: ' + JSON.stringify(c)); }
  if (max.frameTris > 150000 || max.calls > 300) throw new Error('over the draw budget: ' + JSON.stringify(max));
  while ((await cable(pages[0])).busy) { if (Date.now() - t0 > 40000) throw new Error('never got out'); await wait(100); }
  await wait(900);
  const y = await pages[0].evaluate(() => window.__mk.sky().me.root.position.y);
  console.log('out after', ((Date.now() - t0) / 1000).toFixed(1), 's, at height', y.toFixed(1), 'with', people, 'people in the cabin');
  if (down ? y > 5 : y < 50) throw new Error('not at the other end: y ' + y);
  if (shots) await pages[0].screenshot({ path: `${shots}/cable-view-out.png` });
  if (errors.length) throw new Error(errors.join('\n'));
  ok = true;
} catch (e) { console.error(e.message); } finally {
  await browser.close();
  console.log(ok ? 'OK' : 'FAILED');
  process.exit(ok ? 0 : 1);
}
