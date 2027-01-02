// End-to-end check: the home pieces you do something with (game/home-fun.js),
// with a guest in the home: the massage chair, the trampoline, ramen, the
// kiln, the piano, and a foosball match between the two. Fake realtime.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/home-fun.mjs http://localhost:4173/ [screenshot folder]
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';

const url = process.argv[2] || 'http://localhost:4173/';
const ROOM = 'e2e' + Math.random().toString(36).slice(2, 10);
const browsers = [], errors = [];
const launch = () => chromium.launch({ executablePath: process.env.CHROME || process.env.E2E_CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const S = process.argv[3] || null; // a folder for screenshots
const PIECES = { 'f-kiln': [-2.6, -2.4], 'f-ramen': [0.2, -3], 'f-massage': [2.9, -2.6], 'f-piano': [3, 0], 'f-trampoline': [-2.6, 0.4], 'f-foosball': [0, 0] };

async function join(name, host) {
  const browser = await launch();
  browsers.push(browser);
  const ctx = await browser.newContext(host ? { viewport: { width: 900, height: 640 } } : { viewport: { width: 390, height: 780 } });
  await useFakeRealtime(ctx, name);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  if (host) await page.addInitScript((at) => {
    if (localStorage.getItem('mk.home.forest-lane-apt')) return;
    localStorage.setItem('mk.items', JSON.stringify(Object.keys(at))); localStorage.setItem('mk.pcGiven', '1');
    localStorage.setItem('mk.home.forest-lane-apt', JSON.stringify(Object.entries(at).map(([id, [x, z]]) => ({ id, x, z, ry: 0 }))));
  }, PIECES);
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


// End of set-up. One try each: fast, and the page says what went wrong.
const fun = (p, f) => p.evaluate(f);
const sit = async (p, id, dz = 0) => {
  await p.evaluate(() => __mk.stand()); await p.waitForTimeout(200);
  await p.evaluate(([x, z]) => __mk.sitNear(x, z), [PIECES[id][0], PIECES[id][1] + dz]);
  await p.waitForFunction(() => __mk.homeFun()?.cur, null, { timeout: 15000 });
};
const shot = async (p, n, cam) => { if (!S) return; if (cam) { await p.evaluate((c) => __mk.cam?.(c), cam); await p.waitForTimeout(900); } await p.screenshot({ path: `${S}/${n}.png` }); };
const check = (v, msg) => { if (!v) throw new Error(msg); console.log('ok', msg); };
const press = (p) => p.evaluate(() => document.getElementById('action-btn').click());
let ok = false, step = 'joining';
try {
  const [h, g] = await Promise.all([join('Host H', true), join('Guest G', false)]);
  step = 'host opens the home';
  await h.evaluate(() => { __mk.homeStub(); localStorage.setItem('mk.homeVisit', 'all'); __mk.enter('forest-lane-apt'); });
  await h.waitForFunction(() => __mk.homeVisit().hosting, null, { timeout: 30000 });
  const hostId = (await h.evaluate(() => __mk.homeVisit())).me;
  await g.evaluate((id) => { __mk.homeStub([{ net_id: id, name: 'Host H', friend: false, level: 1 }]); __mk.openHomes(); }, hostId);
  await g.click('#visit-panel .visit-list button', { timeout: 10000 });
  await g.waitForFunction((n) => __mk.decor() === n, Object.keys(PIECES).length, { timeout: 30000 });
  await h.evaluate(() => { window.buzzed = []; navigator.vibrate = (v) => { window.buzzed.push(v); return true; }; });
  await shot(h, 'room', { yaw: 0, pitch: 0.55, dist: 9 });

  step = 'massage chair';
  await sit(h, 'f-massage');
  await h.waitForTimeout(2300);
  check((await fun(h, () => window.buzzed.filter((v) => v.length > 3).length)) >= 2, 'the phone vibrates along');
  check(await g.waitForFunction(() => __mk.homeFun()?.peers === 1, null, { timeout: 8000 }), 'the guest sees the chair shake');
  await shot(h, 'massage', { yaw: 0.6, pitch: 0.3, dist: 3.2 });
  await press(h);
  check(await fun(h, () => __mk.homeFun().m.on === false && window.buzzed.at(-1) === 0), 'one tap stops it');

  step = 'trampoline';
  await sit(h, 'f-trampoline');
  await h.evaluate(() => { window.top5 = setInterval(() => { const f = __mk.homeFun(); if (f.m && f.m.u < 0.16 && !f.m.grew) document.getElementById('action-btn').click(); }, 20); });
  await h.waitForFunction(() => __mk.homeFun().m.lv >= 4, null, { timeout: 30000 });
  await h.evaluate(() => clearInterval(window.top5));
  await h.evaluate(() => new Promise((r) => { const k = setInterval(() => { const m = __mk.homeFun().m; if (m.u > 0.3 && m.u < 0.45) { document.getElementById('action-btn').click(); clearInterval(k); setTimeout(r, 230); } }, 10); }));
  check(await fun(h, () => __mk.homeFun().m.flips > 0), 'higher and higher, then a flip');
  await shot(h, 'trampoline');
  check((await fun(h, () => __mk.listening().ac)) == null, 'stood, not sat');
  // The guest watches the host bounce: as high, and the flip too.
  await g.evaluate(() => __mk.goto(-0.9, 2.6, 0)); await g.evaluate(() => __mk.cam?.({ yaw: 0.5, pitch: 0.2, dist: 4.5 }));
  await h.evaluate(() => { let n = 0; window.bounce = setInterval(() => { const m = __mk.homeFun().m; if (m && ((m.u < 0.16 && !m.grew) || (m.u > 0.3 && m.u < 0.4 && m.flip >= 1 && n++ < 9))) document.getElementById('action-btn').click(); }, 20); });
  const seen = await g.evaluate(() => new Promise((r) => { let top = 0, turn = 0; const t0 = performance.now(), k = setInterval(() => { const q = __mk.homeFun()?.watch?.(); if (q) { top = Math.max(top, q.y); turn = Math.max(turn, Math.abs(q.rx)); } if (performance.now() - t0 > 5000) { clearInterval(k); r({ top, turn }); } }, 15); }));
  for (let i = 0; i < 3; i++) await shot(g, 'guest-sees-' + i);
  await h.evaluate(() => clearInterval(window.bounce));
  check(seen.top > 0.5 && seen.turn > 0.2, `the guest sees the host up in the air (${seen.top.toFixed(2)} m), and the flip`);

  step = 'ramen at home';
  await sit(h, 'f-ramen', 0.44);
  await h.waitForTimeout(700); await press(h);
  await h.waitForSelector('#ramen-panel .ramen-chant:not([disabled])', { timeout: 15000 });
  await h.click('#ramen-panel .chip'); for (let i = 0; i < 4; i++) await h.click('#ramen-panel .ramen-chant');
  await h.waitForTimeout(600); await shot(h, 'ramen-pot');
  for (let i = 0; i < 2; i++) await h.click('#ramen-panel .ramen-chant');
  await h.click('#ramen-panel .grill-result ~ .order-actions button', { timeout: 5000 });
  await h.waitForFunction(() => document.getElementById('action-btn').textContent.includes('🍜'), null, { timeout: 5000 });
  await shot(h, 'ramen', { yaw: 0.5, pitch: 0.35, dist: 3.6 });

  step = 'kiln';
  await sit(h, 'f-kiln');
  await h.waitForTimeout(1200); await press(h); await shot(h, 'kiln', { yaw: 0.3, pitch: 0.2, dist: 4 });

  step = 'piano';
  await sit(g, 'f-piano');
  await g.waitForSelector('.piano-keys .white');
  await g.click('.piano-songs [data-k="twinkle"]');
  for (let i = 0; i < 3; i++) { const b = await g.locator('.piano-keys .next').boundingBox(); await g.mouse.click(b.x + b.width / 2, b.y + b.height * 0.8); await g.waitForTimeout(120); }
  check(await fun(g, () => __mk.homeFun().piano.at === 3), 'the song follows the keys');
  await shot(g, 'piano-phone');
  await h.waitForTimeout(600);

  step = 'foosball together';
  await sit(h, 'f-foosball', 0.68);
  await sit(g, 'f-foosball', -0.68);
  await Promise.all([h, g].map((p) => p.waitForSelector('.foos-go', { timeout: 15000 })));
  await shot(g, 'foos-menu');
  await g.click('.foos-go');
  await Promise.all([h, g].map((p) => p.waitForFunction(() => __mk.homeFun().foos.mode === 'friend', null, { timeout: 8000 })));
  await h.evaluate(() => { const f = __mk.homeFun().foos; f.game.wait = 0; f.game.ball = { x: 0.3, z: 0, vx: 1.6, vz: 0 }; f.game.want[1] = 1; f.game.lift = [1, 1]; });
  await h.waitForTimeout(250); await shot(h, 'foos-pc');
  await g.waitForFunction(() => __mk.homeFun().foos.game.score[0] === 1, null, { timeout: 8000 }); await shot(g, 'foos-phone');
  check(true, "red's goal counts on blue's screen");
  await g.evaluate(() => { __mk.homeFun().foos.game.want[1] = 0.6; });
  await h.waitForFunction(() => Math.abs(__mk.homeFun().foos.game.slide[1] - 0.6) < 0.05, null, { timeout: 8000 });
  check(true, "blue's hands move blue's rods on red's screen");
  await g.click('.foos .hf-x');
  await h.waitForSelector('.foos-card:not([hidden])', { timeout: 15000 });
  check(true, 'leaving ends the match for both');
  await h.click('.foos-two button'); await h.waitForTimeout(2500);
  check(await fun(h, () => __mk.homeFun().foos.mode === 'bot'), 'or play the computer');
  await h.keyboard.press('Escape');
  await h.keyboard.down('KeyS'); await h.waitForFunction(() => !__mk.seated(), null, { timeout: 8000 }); await h.keyboard.up('KeyS');
  check(errors.length === 0, 'no page errors ' + errors.join(' | '));
  ok = true;
} catch (e) {
  console.error('FAILED at', step, '-', e.message, errors);
  for (const [i, b] of browsers.entries()) if (S) await b.contexts()[0].pages()[0].screenshot({ path: `${S}/failed-${i}.png` }).catch(() => {});
} finally {
  for (const b of browsers) await b.close();
  process.exit(ok ? 0 : 1);
}
