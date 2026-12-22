// Audit: every "go there" and "go into" favour of 「서울 나들이」
// (core/first-steps.js) done for real in the game, one after another: the
// favour is made the one asked now, you are put at its place (at night or
// on foot when it says so), and it must count. (JH 2026-12-19: "come to
// Banpo at night" never counted, as no favour "at night" ever did.) The
// other favours count a game event with no place (core/did.js) and are
// left to the unit tests.
//   npx vite --port 5173 &
//   node tests/e2e/story-favours-done.mjs http://localhost:5173/
import { chromium } from 'playwright';

const url = process.argv[2] || 'http://localhost:5173/';
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
const page = await (await browser.newContext({ viewport: { width: 900, height: 600 } })).newPage();
page.on('pageerror', (e) => errors.push(e.message));
let ok = false;
try {
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=e2e' + Math.random().toString(36).slice(2, 8));
  await page.click('#next-btn');
  await page.fill('#nickname', 'Favours');
  await page.click('#start-btn', { timeout: 120000 });
  await page.waitForSelector('#hud:not([hidden])', { timeout: 120000 });
  await page.waitForFunction(() => !!window.__mk.people?.(), null, { timeout: 60000 });
  // Every favour that names a place: [story id, which favour (0 first, 1 second, 2+ a chain's)].
  const list = await page.evaluate(async () => {
    const { FIRST, AGAIN } = await import('/src/core/first-steps.js');
    const out = [];
    for (const f of [...FIRST, ...AGAIN]) {
      const ts = [f.tasks[0], f.tasks2?.[0]?.[0], ...(f.more || [])];
      ts.forEach((t, k) => { if (t && ((t.t === 'did' && t.e === 'at') || (t.t === 'visit' && t.s))) out.push([f.id, k]); });
    }
    return out;
  });
  const real = Date.now;
  const bad = [];
  for (const [id, k] of list) {
    const r = await page.evaluate(async ([id, k]) => {
      const { FIRST, AGAIN } = await import('/src/core/first-steps.js');
      const { cycleMs, NIGHT_FROM, CYCLE_MS } = await import('/src/core/show-clock.js');
      const f = [...FIRST, ...AGAIN].find((x) => x.id === id);
      const tp = window.__mk.people(), q = tp.quest;
      window.__mk.leave?.();
      q.s.open = [{ id, r: 0, z: f.at, off: [0, 0], st: 1, a: 0, n: 0, ...(k >= 1 ? { b: 0 } : {}), ...(k >= 2 ? { k: k - 2 } : {}) }];
      q.list = null;
      const task = q.task(0);
      if (!task) return { id, k, err: 'no favour' };
      // night: the clock moved into the middle of the game's night (day otherwise: it must not count then either)
      if (!window.__realNow) { window.__realNow = Date.now; Date.now = () => window.__realNow() + (window.__favourShift || 0); }
      const now = window.__realNow(), toNight = (NIGHT_FROM + 30 * 60e3 - cycleMs(now) + CYCLE_MS) % CYCLE_MS;
      window.__favourShift = task.if?.night || task.s === 'myeongdong-night-carts' ? toNight : 0;
      window.__mk.weatherSet(task.if?.wet ? { fixed: 'rain' } : {}); // (rain when it asks for rain)
      const place = tp.placeFor(task);
      if (!place) return { id, k, err: 'no place for ' + JSON.stringify(task) };
      const where = { x: place.x, z: place.z };
      if (task.s === 'myeongdong-night-carts') { const site = window.__mk.nightCarts()[0]; if (site?.spots?.[0]) { where.x = site.spots[0][0] + 1; where.z = site.spots[0][1] + 1; } }
      if (task.s === 'seoul-botanic-greenhouse') { const l = window.__mk.botanic.landmark; where.x = l.x; where.z = l.z + 2; } // (no door: walking in under the glass is the visit)
      window.__mk.goto(where.x + 1, where.z + 1);
      return { id, k, task: JSON.stringify(task), store: task.t === 'visit' ? task.s : null, x: Math.round(where.x), z: Math.round(where.z) };
    }, [id, k]);
    if (r.err) { bad.push(`${id} #${k + 1}: ${r.err}`); continue; }
    // a shop: walk in (open-air ones count as you come near)
    if (r.store) await page.evaluate((sid) => { try { window.__mk.enter(sid); } catch { /* not a room */ } }, r.store);
    let n = 0;
    for (let w = 0; w < 30 && !n; w++) { await page.waitForTimeout(500); n = await page.evaluate(() => window.__mk.people().quest.state(0).n); }
    if (!n) bad.push(`${id} #${k + 1}: did not count at (${r.x}, ${r.z}) ${r.task}`);
    else console.log('ok', id, '#' + (k + 1));
  }
  await page.evaluate(() => { if (window.__realNow) Date.now = window.__realNow; window.__mk.weatherSet({}); });
  console.log(`${list.length} favours with a place`);
  if (bad.length) { console.log('NOT COUNTED:\n' + bad.join('\n')); } else ok = true;
  if (errors.length) console.log('page errors:', errors.slice(0, 5));
} finally {
  await browser.close();
}
process.exit(ok ? 0 : 1);
