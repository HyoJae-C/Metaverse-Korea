// End-to-end check: a visitor rolls the host's gaming chair (game/chair-roll.js,
// Yozi 2026-12-01). The guest sits in it in the host's home and rolls it; the
// host sees the chair go with them, and when the guest gets up the chair stays
// there, saved in the host's home. Realtime runs on the fake server.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/chair-roll-visit.mjs http://localhost:4173/
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';

const url = process.argv[2] || 'http://localhost:4173/';
const ROOM = 'e2e' + Math.random().toString(36).slice(2, 10);
const browsers = [], errors = [];
const launch = () => chromium.launch({ executablePath: process.env.CHROME || process.env.E2E_CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const CHAIR = { id: 'f-gaming-chair', x: -1.5, z: -1, ry: Math.PI };

async function join(name, host) {
  const browser = await launch();
  browsers.push(browser);
  const ctx = await browser.newContext({ viewport: { width: 900, height: 640 } });
  await useFakeRealtime(ctx, name);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  if (host) await page.addInitScript((c) => { if (localStorage.getItem('mk.home.forest-lane-apt')) return; localStorage.setItem('mk.items', JSON.stringify([c.id])); localStorage.setItem('mk.pcGiven', '1'); localStorage.setItem('mk.home.forest-lane-apt', JSON.stringify([c])); }, CHAIR);
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=' + ROOM);
  await page.click('#next-btn');
  await page.fill('#nickname', '');
  await page.type('#nickname', name);
  await page.waitForSelector('#start-btn:not([disabled])', { state: 'visible', timeout: 90000 });
  await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0));
  await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  await page.waitForFunction(() => window.__mk, null, { timeout: 60000 });
  return page;
}

const chairOn = (p) => p.evaluate(() => __mk.decorAt().find((i) => i[0] === 'f-gaming-chair'));
let ok = false, step = 'joining';
try {
  const h = await join('Host H', true);
  const g = await join('Guest G', false);
  step = 'host opens the home';
  await h.evaluate(() => { __mk.homeStub(); localStorage.setItem('mk.homeVisit', 'all'); __mk.enter('forest-lane-apt'); });
  await h.waitForFunction(() => __mk.homeVisit().hosting, null, { timeout: 30000 });
  const hostId = (await h.evaluate(() => __mk.homeVisit())).me;
  step = 'guest visits';
  await g.evaluate((id) => { __mk.homeStub([{ net_id: id, name: 'Host H', friend: false, level: 1 }]); __mk.openHomes(); }, hostId);
  await g.waitForSelector('#visit-panel .visit-list button', { timeout: 10000 });
  await g.click('#visit-panel .visit-list button');
  await g.waitForFunction(() => __mk.decor() === 1, null, { timeout: 30000 });
  await h.evaluate(() => __mk.goto(2, 1.5, 0));
  step = 'guest sits and rolls';
  await g.evaluate(([x, z]) => __mk.sitNear(x, z, 'roll'), [CHAIR.x, CHAIR.z]);
  await g.waitForTimeout(1500);
  if (!(await g.evaluate(() => __mk.seated()))) throw new Error('guest not seated');
  await g.evaluate(() => __mk.cam?.({ yaw: 0, pitch: 0.35, dist: 5 }));
  await g.keyboard.down('KeyD');
  await g.waitForTimeout(1000);
  await g.keyboard.up('KeyD');
  if (!(await g.evaluate(() => __mk.seated()))) throw new Error('moving got the guest up');
  const gc = await chairOn(g);
  if (!(gc[1] > -0.5)) throw new Error('did not roll on the guest\'s screen: ' + gc);
  step = 'host sees it where the guest has it';
  await h.waitForFunction(([x, z]) => { const c = __mk.decorAt().find((i) => i[0] === 'f-gaming-chair'); return Math.hypot(c[1] - x, c[2] - z) < 0.05; }, [gc[1], gc[2]], { timeout: 15000 })
    .catch(async () => { throw new Error('host has it at ' + (await chairOn(h)) + ', guest at ' + gc); });
  step = 'guest gets up: the host keeps it there';
  await g.evaluate(() => __mk.stand());
  await h.waitForFunction(([x, z]) => { const c = JSON.parse(localStorage.getItem('mk.home.forest-lane-apt')).find((i) => i.id === 'f-gaming-chair'); return Math.hypot(c.x - x, c.z - z) < 0.02; }, [gc[1], gc[2]], { timeout: 15000 })
    .catch(async () => { throw new Error('host saved ' + (await h.evaluate(() => localStorage.getItem('mk.home.forest-lane-apt'))) + ', guest left it at ' + gc); });
  if (errors.length) throw new Error('page errors: ' + errors.join(' | '));
  ok = true;
  console.log('visitor chair roll: ok', JSON.stringify(await chairOn(h)));
} catch (e) {
  console.error('FAILED at', step, '-', e.message, errors);
} finally {
  for (const b of browsers) await b.close();
  process.exit(ok ? 0 : 1);
}
