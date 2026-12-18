// End-to-end check: Seoul Station's escape room 「00:17, 없는 막차」, alone and
// with no server (the game's own keeper). Down the station's stairs, to the
// route map, in by its button (and once by the train: the stop in no
// timetable); pay, and play the ten steps with what a player
// has: the panels' buttons, the bag and the hand; out to the hall, and by its
// door back to the station.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/escape-train.mjs http://localhost:4173/ [screenshot dir]
// VIEW=390x800 plays the room at a phone's size; LOOK=1 also photographs
// every thing's close-up.
import { chromium } from 'playwright';
import { noServer } from './no-server.mjs';

const url = process.argv[2] || 'http://localhost:4173/';
const shotDir = process.argv[3] || null;
const view = process.env.VIEW ? process.env.VIEW.split('x').map(Number) : null;
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: process.env.GPU ? ['--use-angle=d3d11'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 900, height: 700 }, locale: process.env.LOCALE || 'en-US' });
await noServer(page);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const shot = async (name, wait = 900) => { if (shotDir) { await page.waitForTimeout(wait); await page.screenshot({ path: `${shotDir}/train-${name}.png` }); } };
let ok = false, step = 'start';
try {
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&weather=clear&room=train' + Date.now());
  await page.click('#next-btn', { timeout: 120000 });
  await page.fill('#nickname', 'Rider');
  await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0));
  await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  if (view) await page.setViewportSize({ width: view[0], height: view[1] });
  await page.evaluate(() => __mk.wallet.add(20000, 'test'));
  const before = await page.evaluate(() => __mk.wallet.coins);

  step = 'station';
  await page.evaluate(async () => {
    const r = await (await fetch('/regions/another-seoul/region.json')).json();
    const [x, z] = r.subway.stations.find((s) => s.id === 'seoul-station').exits[0].at;
    const e = __mk.subway().exits.find((q) => Math.hypot(q[0] - x, q[1] - z) < 0.5);
    __mk.goto(e[0] + 1.2 * Math.sin(e[2]), e[1] + 1.2 * Math.cos(e[2]), e[2]);
  });
  await page.waitForFunction(() => __mk.subway().mode === 'store' && __mk.subwayStairs(), null, { timeout: 90000 });
  // The stop in no timetable: board, pick ？？？ at the end of the list, and get off in the room; its door leads back.
  step = 'ghost stop';
  await page.evaluate(() => { __mk.forceVillain(null); __mk.ghostTrain(false); __mk.board(0); });
  await page.waitForFunction(() => __mk.metro()?.mode === 'train', null, { timeout: 10000 });
  // (at once: its doors may close in half a second)
  if (await page.evaluate(() => { const shown = !!document.getElementById('train-ghost-stop'); document.getElementById('train-off').click(); return shown; })) throw new Error('an ordinary train shows the stop');
  await page.waitForFunction(() => !__mk.metro(), null, { timeout: 10000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { __mk.ghostTrain(true); __mk.board(0); });
  await page.waitForFunction(() => __mk.metro()?.mode === 'train', null, { timeout: 10000 });
  await page.click('#train-ghost-stop', { timeout: 8000 });
  await shot('ghost-stop');
  await page.waitForFunction(() => !__mk.metro() && __mk.escape.loaded && __mk.escape.roomId === 'train' && !!__mk.escape.layout, null, { timeout: 90000 });
  await shot('ghost-arrived', 1500);
  await page.evaluate(() => { __mk.ghostTrain(undefined); __mk.place(0, 21); });
  await page.waitForFunction(() => (__mk.action() || '').includes('🚪'), null, { timeout: 10000 });
  await page.evaluate(() => __mk.act());
  await page.waitForFunction(() => __mk.subway().mode === 'store' && (__mk.action() || '').includes('🗺️'), null, { timeout: 15000 });
  step = 'route map';
  const toMap = async () => {
    await page.evaluate(() => __mk.goto(-0.4, 0.6, -Math.PI / 2));
    await page.waitForFunction(() => (__mk.action() || '').includes('🗺️'), null, { timeout: 15000 });
    await page.evaluate(() => __mk.act());
    await page.waitForSelector('#last-train-entry', { state: 'visible', timeout: 8000 });
  };
  await toMap();
  await shot('map');
  await page.click('#last-train-entry');
  step = 'hall';
  await page.waitForFunction(() => !!__mk.clerkAt() && __mk.escape.loaded && __mk.escape.roomId === 'train' && !!__mk.escape.layout, null, { timeout: 20000 });
  await shot('lobby', 1500);
  const layout = () => page.evaluate(() => __mk.escape.layout);
  let L = await layout();
  const actAt = async (x, z, emoji) => {
    await page.evaluate(([px, pz]) => __mk.place(px, pz), [x, z]);
    await page.waitForFunction((e) => (__mk.action() || '').includes(e), emoji, { timeout: 10000 });
    await page.evaluate(() => __mk.act());
  };
  // Out by the door before playing: back beside the route map, and in again.
  step = 'out and in';
  await actAt(0, 21, '🚪');
  await page.waitForFunction(() => __mk.subway().mode === 'store' && (__mk.action() || '').includes('🗺️'), null, { timeout: 15000 });
  await shot('back-in-station');
  await toMap();
  await page.click('#last-train-entry');
  await page.waitForFunction(() => !!__mk.clerkAt() && __mk.escape.roomId === 'train' && !!__mk.escape.layout, null, { timeout: 20000 });

  step = 'pay';
  await page.waitForTimeout(500);
  await actAt(L.desk.x - 2.4, L.desk.z, '🗝️');
  await page.click('.esc-panel .primary', { timeout: 15000 });
  await page.waitForSelector('.esc-team', { timeout: 10000 });
  await shot('desk');
  await page.click('.esc-panel .sheet-x');
  await actAt(0, L.walls[0] + 1.4, '🚪');
  await page.waitForTimeout(300);
  if (await page.isVisible('.spend-ask .primary').catch(() => false)) await page.click('.spend-ask .primary');
  await page.waitForSelector('.esc-hud:not([hidden])', { timeout: 10000 });
  const paid = before - await page.evaluate(() => __mk.wallet.coins);
  if (paid !== 8000) throw new Error('the game cost ' + paid);
  await shot('title');
  await page.waitForFunction(() => !document.querySelector('.esc-splash'), null, { timeout: 12000 });
  await shot('brief');
  await page.evaluate(() => __mk.escape.close());
  await page.mouse.click(view ? 195 : 450, 350);
  await page.evaluate(() => __mk.escape.close());
  await shot('office');

  const clue = () => page.evaluate(() => __mk.escape.state.run.clue);
  const until = (k) => page.waitForFunction((b) => __mk.escape.state.run.done & b, 1 << k, { timeout: 10000 });
  const undone = async (k, why) => { await page.waitForTimeout(500); if (await page.evaluate((b) => __mk.escape.state.run.done & b, 1 << k)) throw new Error(why); };
  const look = async (id) => {
    L = await layout();
    const q = L.props.find((x) => x.id === id);
    if (!q) throw new Error('no prop ' + id);
    await page.evaluate(() => __mk.escape.close());
    for (const [dx, dz] of [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6], [0.9, 0.9], [-0.9, 0.9], [0.9, -0.9], [-0.9, -0.9], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) {
      await page.evaluate(([px, pz]) => __mk.place(px, pz), [q.x + dx, q.z + dz]);
      await page.waitForTimeout(120);
      if (!/🔍|✨/.test(await page.evaluate(() => __mk.action() || ''))) continue;
      await page.evaluate(() => __mk.act());
      await page.waitForFunction(() => __mk.escape.open, null, { timeout: 5000 });
      await page.waitForTimeout(250);
      if (await page.evaluate(() => __mk.escape.viewing) === id) { if (process.env.LOOK) await shot('close-' + id); return; }
      await page.evaluate(() => __mk.escape.close());
    }
    throw new Error('could not reach ' + id);
  };
  const tap = (sel, nth = 0) => page.locator('.esc-panel ' + sel).nth(nth).click({ timeout: 5000 });
  const inHand = async (k) => {
    await page.evaluate(() => __mk.escape.close());
    await page.click('#bag-btn');
    await page.click(`.esc-panel button[data-hand="${k}"]`, { timeout: 5000 });
    await page.waitForSelector(`.tr-hand[data-k="${k}"]`, { timeout: 5000 });
  };
  const useIt = () => page.click('.esc-panel button:has-text("✋")', { timeout: 5000 });
  const send = () => page.locator('.esc-panel .tr-row .primary').last().click({ timeout: 5000 });
  const lock = async (k, code) => {
    // (the thing's own wheels: a turn each, as a tap on a wheel's arrow does)
    if (!await page.evaluate(() => __mk.escape.dialNear)) throw new Error('the view is not on the lock');
    await page.evaluate((w) => { const cur = __mk.escape.dial; [...w].forEach((d, i) => { for (let j = (+d - +cur[i] + 10) % 10; j > 0; j--) __mk.escape.turn(i, 1); }); }, code);
    if (await page.evaluate(() => __mk.escape.dial) !== code) throw new Error('the wheels read ' + await page.evaluate(() => __mk.escape.dial));
    await shot('lock-' + k);
    await page.click('.esc-panel .esc-btns .primary');
    await until(k);
  };
  const mins = (t) => { const [h, m] = t.split(':').map(Number); return (h >= 12 ? h - 24 : h) * 60 + m; };

  step = '0 terminal';
  for (const id of ['depart', 'cctv', 'kettle', 'ledger', 'sensor']) await look(id);
  let c = await clue();
  const led = c.ledger.map((x) => mins(x.t));
  let fast = 0; while (!led.every((m) => c.sensor.some((x) => mins(x.t) === m + fast))) fast += 1;
  await look('terminal');
  await lock(0, c.sensor.find((x) => !led.includes(mins(x.t) - fast)).rec);
  step = '1 steel box';
  for (const id of ['slip', 'shelf', 'steelbox']) await look(id);
  c = await clue();
  await lock(1, c.slip.filter((x) => !x.out).map((x) => c.tags[x.item]).join(''));
  step = '2 tapes';
  await look('recorder');
  const order = ['call', 'signal', 'platform', 'seal'].map((e) => Object.keys(c.tapes).find((k) => c.tapes[k] === e));
  for (const k of [...order].reverse()) await tap(`[data-tape="${k}"]`);
  await send();
  await undone(2, 'the tapes played in the wrong order');
  await page.waitForTimeout(3200);
  for (const k of order) await tap(`[data-tape="${k}"]`); // (out)
  for (const k of order) await tap(`[data-tape="${k}"]`); // (in)
  await shot('tapes');
  await send();
  await until(2);
  step = 'door 1';
  await look('door1');
  if (await page.locator('.esc-panel button:has-text("✋")').count()) throw new Error('the door offers the key by itself');
  await inHand('key');
  await look('door1');
  await useIt();
  await page.waitForFunction(() => __mk.escape.state.run.clue.d1, null, { timeout: 8000 });
  await page.evaluate(() => __mk.place(0, 4.6));
  await shot('door1-open');
  await page.evaluate(() => __mk.place(0, 1.6));
  await shot('signal-room');
  step = '3 relay';
  await page.evaluate(() => __mk.escape.close());
  await page.click('#bag-btn');
  await shot('bag-drawing');
  await look('relay');
  c = await clue();
  for (const i of c.drawing.map((x) => Math.floor(x / 4) * 4 + 3 - (x % 4))) await tap('.tr-grid button', i);
  await shot('relay');
  await send();
  await until(3);
  step = '4 power';
  await look('intercom');
  await look('door2');
  await look('power');
  const a = (c.manual.total - c.manual.more) / 4;
  for (const [i, n] of [a, a * 2, a + c.manual.more].entries()) for (let j = 0; j < n; j++) await page.locator('.esc-panel .tr-step').nth(i).locator('button').nth(1).click();
  await shot('power');
  await send();
  await until(4);
  step = '5 films';
  await look('lighttable');
  for (const f of [0, 1]) for (let i = (4 - c.turns[f]) % 4; i > 0; i--) await page.locator('.esc-panel .tr-row .tr-btn').nth(f).click();
  await shot('films');
  await look('filmsafe');
  await lock(5, c.red.filter((x) => c.blue.includes(x)).map((x) => c.nums[x]).join(''));
  step = 'door 2';
  await inHand('card');
  await look('door2');
  await useIt();
  await page.waitForFunction(() => __mk.escape.state.run.clue.d2, null, { timeout: 8000 });
  await page.evaluate(() => __mk.place(0.6, -8));
  await shot('platform');
  step = '6 cars';
  for (const id of ['screendoor', 'mic', 'repairlog', 'coupler']) await look(id);
  c = (await clue()).cars;
  const CARS = ['guide', 'medical', 'power', 'radio'];
  const perms = (x) => (x.length < 2 ? [x] : x.flatMap((y, i) => perms([...x.slice(0, i), ...x.slice(i + 1)]).map((r) => [y, ...r])));
  const cars = perms(CARS).find((o) => o[0] === c.first && o.indexOf(c.before[0]) < o.indexOf(c.before[1]) && o.indexOf(c.behind[0]) === o.indexOf(c.behind[1]) + 1);
  for (const id of cars) await tap(`[data-car="${id}"]`);
  await shot('cars');
  await send();
  await until(6);
  step = '7 name tags';
  await look('gatelog');
  await look('roster');
  c = await clue();
  const out = c.log.filter((x) => x.kind === 'out').map((x) => x.no);
  const inside = [...c.log.filter((x) => x.kind === 'in' && !out.includes(x.no)).map((x) => x.no), c.trainee];
  for (const no of inside) await tap(`[data-no="${no}"]`);
  await shot('roster');
  await send();
  await until(7);
  step = '8 dispatch';
  await look('dispatch');
  await tap(`[data-pick="line:${c.line}"]`);
  for (const ch of c.code) await page.locator('.esc-panel .tr-btn', { hasText: new RegExp(`^${ch}$`) }).click();
  await tap(`[data-pick="car:${cars[0]}"]`);
  await shot('dispatch');
  await send();
  await until(8);
  await page.evaluate(() => { __mk.escape.close(); __mk.place(1.4, -12.4); });
  await shot('train-in', 5000);
  step = '9 broadcast';
  await look('screendoor');
  await look('mic');
  for (const ch of c.train) await page.locator('.esc-panel .tr-btn', { hasText: new RegExp(`^${ch}$`) }).click();
  for (let i = 0; i < inside.length; i++) await page.locator('.esc-panel .tr-step button').nth(1).click();
  await tap('[data-pick="purpose:rescue"]');
  await shot('mic');
  await send();
  await shot('doors-open', 2400);
  await shot('walk-out', 1500);
  await page.waitForSelector('.esc-splash.end', { timeout: 15000 });
  if (await page.evaluate(() => __mk.me()[1]) <= L.walls[0]) throw new Error('not back in the hall');
  await shot('end', 1800);
  if (await page.evaluate(() => __mk.escape.state.run.state) !== 'clear') throw new Error('not out');
  step = 'home';
  await page.mouse.click(view ? 195 : 450, 350);
  await page.evaluate(() => __mk.escape.close());
  await actAt(0, 21, '🚪');
  await page.waitForFunction(() => __mk.subway().mode === 'store' && (__mk.action() || '').includes('🗺️'), null, { timeout: 15000 });
  if (errors.length) throw new Error('page errors: ' + errors.join(' | '));
  ok = true;
  console.log('last train: in by the route map, out alone, paid 8,000, ten steps, back in the station');
} catch (e) {
  console.error('FAILED at', step, ':', e.message, errors);
  if (shotDir) await page.screenshot({ path: `${shotDir}/train-failed.png` }).catch(() => {});
} finally {
  await browser.close();
}
process.exit(ok ? 0 : 1);
