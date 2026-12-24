// The husky sled race in Rovaniemi, driven once round by a little autopilot
// that steers, drifts and howls through the real buttons' state.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/arctic-husky.mjs [http://localhost:4173/] [shots dir]
import { chromium } from 'playwright';
const url = (process.argv[2] || 'http://localhost:4173/') + '?debug&weather=clear', S = process.argv[3], errors = [];
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('ok', msg); };
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await (await browser.newContext({ viewport: { width: 800, height: 500 } })).newPage();
page.on('pageerror', (e) => errors.push(e.message));
const shot = (n) => S && page.screenshot({ path: `${S}/hk-${n}.jpg`, type: 'jpeg', quality: 85 });
await page.addInitScript(() => localStorage.setItem('mk.arcticcircle', String(Date.now())));
await page.goto(url);
await page.click('#next-btn'); await page.fill('#nickname', 'Mina');
await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0));
await page.waitForSelector('#hud:not([hidden])', { timeout: 90000 });
if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
await page.evaluate(() => __mk.enter('modu-air-north'));
await page.waitForFunction(() => __mk.room()?.id === 'modu-air-north' && __mk.arctic.loaded, null, { timeout: 30000 });
await page.evaluate(() => { __mk.arctic._test.elk.now = () => 0; __mk.arctic._test.game.enterInner(__mk.arctic.ARCTIC_STORE); });
await page.waitForFunction(() => __mk.room()?.id === 'arctic-north-pole' && __mk.arctic._test.layout(), null, { timeout: 60000 });
if (S) for (const [n, x, z, cam] of [['gate', 40, 4, { yaw: -Math.PI / 2, pitch: 0.2, dist: 6 }], ['yard', 53.5, -5, { yaw: 0, pitch: 0.32, dist: 6 }], ['start', 68, 4, { yaw: -Math.PI / 2, pitch: 0.2, dist: 6 }]]) { await page.evaluate(([x, z, c]) => { __mk.place(x, z); __mk.cam(c); }, [x, z, cam]); await page.waitForTimeout(1500); await shot(n); }
await page.evaluate(() => __mk.place(69, 4));
await page.waitForTimeout(600);
assert(await page.evaluate(() => __mk.arctic.acts(__mk.arctic._test.game.me.root.position).concat(__mk.arctic.action(__mk.arctic._test.game.me.root.position)).some((a) => a?.key.startsWith('arctic-husky:'))), 'at the start: get on the sled');
await page.evaluate(() => __mk.arctic._test.husky._getOn());
await page.waitForTimeout(1500); await shot('wait');
const from = await page.evaluate(() => {
  const H = __mk.arctic._test.husky, R = H._R, tick = R.sled.tick.bind(R.sled), S = R.sled;
  // The autopilot stands in for the player's thumbs.
  window.__run = { kicks: 0, howls: 0, hits: 0 };
  S.tick = (dt) => {
    let off = 0;
    for (const o of H.THINGS) { const d = o.s - S.s; if (d > 0 && d < 16) { off = o.kind === 'bone' ? o.off : o.off > 0 ? o.off - 2.6 : o.off + 2.6; break; } }
    const p = H._at(S.s + 9 * Math.max(0.5, S.v / 11.5), off), want = Math.atan2(p.x - S.x, p.z - S.z), d = Math.atan2(Math.sin(want - S.ry), Math.cos(want - S.ry)), bend = Math.abs(H._at(S.s + 8).bend);
    const said = tick(dt, { steer: d * 3, drift: bend > 0.035 && (S.drift ? d * S.drift.side > -0.25 : Math.abs(d) > 0.12), howl: true });
    for (const e of said) { if (e.startsWith('kick')) window.__run.kicks++; if (e === 'howl') window.__run.howls++; if (e === 'hit') window.__run.hits++; }
    return said;
  };
  return H._S.now();
});
if (S) { await page.waitForFunction(() => __mk.arctic._test.husky._R.sled.s > 30, null, { timeout: 60000 }); await shot('run'); await page.waitForFunction(() => __mk.arctic._test.husky._R.sled.level >= 2, null, { timeout: 60000, polling: 30 }); await shot('drift'); await page.waitForFunction(() => __mk.arctic._test.husky._R.sled.howl > 0.5, null, { timeout: 90000, polling: 30 }).catch(() => {}); await shot('howl'); }
await page.waitForFunction(() => __mk.arctic._test.husky._R?.sled.done, null, { timeout: 240000 });
const done = await page.evaluate(() => ({ t: __mk.arctic._test.husky._R.sled.done, ...window.__run }));
assert(done.t > 38 && done.t < 70 && done.kicks >= 3 && done.howls >= 1, `once round (${JSON.stringify(done)}; ${from ? '' : 'no clock'})`);
await page.waitForSelector('.arc-panel', { timeout: 60000 });
assert(/best/i.test(await page.evaluate(() => document.querySelector('.arc-panel').innerText)), 'the time and the best time are told');
await shot('result');
await page.evaluate(() => __mk.arctic._test.husky.exit());
await page.waitForTimeout(500);
assert(await page.evaluate(() => { const p = __mk.arctic._test.game.me.root.position; return Math.hypot(p.x - 70, p.z - 4) < 2 && !__mk.arctic._test.game.seated && document.querySelector('.hk-hud').hidden; }), 'off again at the start, on foot');
assert(!errors.length, `no page errors ${errors.join(' | ')}`);
await browser.close();
