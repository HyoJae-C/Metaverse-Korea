// End-to-end check: the Gangnam gallery escape room ("the night before the
// auction"), alone and with no server (the game's own keeper). Pay at the
// desk, then solve the eleven puzzles with the panels' own controls: the
// number pads, the climate dials, the strips, the mirrors, the rack's
// handles, the lot cards, the crate and the gavel. The answers are worked
// out from the clues the panels draw (the game's state), not read from the
// keeper's answers.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/escape-gangnam.mjs http://localhost:4173/ [screenshot dir]
import { chromium } from 'playwright';
import { noServer } from './no-server.mjs';
import { traceLight } from '../../src/core/escape-gangnam-rules.js';

const url = process.argv[2] || 'http://localhost:4173/';
const shotDir = process.argv[3] || null;
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 900, height: 640 } });
await noServer(page); // the game's own keeper, also in CI (no-server.mjs)
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const shot = async (name) => { if (shotDir) { await page.waitForTimeout(900); await page.screenshot({ path: `${shotDir}/gangnam-${name}.png` }); } };
const actAt = async (x, z, emoji) => {
  await page.evaluate(([px, pz]) => __mk.place(px, pz), [x, z]);
  await page.waitForFunction((e) => (__mk.action() || '').includes(e), emoji, { timeout: 10000 });
  await page.evaluate(() => __mk.act());
};
let ok = false;
try {
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=gangnam' + Date.now());
  await page.click('#next-btn');
  await page.fill('#nickname', 'Appraiser');
  await page.click('#start-btn', { timeout: 90000 });
  await page.waitForSelector('#hud:not([hidden])', { timeout: 90000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  await page.evaluate(() => __mk.wallet.add(20000, 'test'));
  const before = await page.evaluate(() => __mk.wallet.coins);
  await page.evaluate(() => __mk.enter('gangnam-gallery-escape'));
  await page.waitForFunction(() => __mk.escape.loaded && !!__mk.escape.layout && __mk.escape.roomId === 'gangnam', null, { timeout: 20000 });
  if (await page.evaluate(() => __mk.escape.splash)) throw new Error('a title on walking into the shop');
  await shot('lobby');
  const L = await page.evaluate(() => __mk.escape.layout);
  // The desk makes the team; the game starts at the door, paid there and opened by my own hand.
  await actAt(L.desk.x - 2.4, L.desk.z, '🗝️');
  await page.click('.esc-panel .primary', { timeout: 15000 });
  await page.waitForSelector('.esc-team', { timeout: 10000 });
  await page.click('.esc-panel .sheet-x');
  await actAt(0, L.walls[0] + 1.4, '🚪');
  await page.waitForTimeout(300);
  if (await page.isVisible('.spend-ask .primary').catch(() => false)) await page.click('.spend-ask .primary');
  await page.waitForSelector('.esc-hud:not([hidden])', { timeout: 10000 });
  const paid = before - await page.evaluate(() => __mk.wallet.coins);
  if (paid !== 5000) throw new Error('the game cost ' + paid);
  if (await page.locator('.esc-hud .dots i').count() !== 11) throw new Error('the hud does not show eleven puzzles');
  if (await page.evaluate(() => __mk.me()[1]) >= L.walls[0]) throw new Error('not through the door');
  await page.waitForFunction(() => !document.querySelector('.esc-splash'), null, { timeout: 9000 });
  const mins = await page.evaluate(() => Math.round((__mk.escape.state.run.ends_at - Date.now()) / 60000));
  if (mins !== 35) throw new Error('alone the game should last 35 minutes, not ' + mins);

  const clue = () => page.evaluate(() => __mk.escape.state.run.clue);
  const until = (bit) => page.waitForFunction((b) => (__mk.escape.state.run.done & b) === b, bit, { timeout: 10000 });
  const look = async (id) => {
    const q = L.props.find((x) => x.id === id);
    if (!q) throw new Error('no prop ' + id);
    await page.evaluate(() => __mk.escape.close());
    for (const [dx, dz] of [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6], [0.9, 0.9], [-0.9, 0.9], [0.9, -0.9], [-0.9, -0.9], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]]) {
      await page.evaluate(([px, pz]) => __mk.place(px, pz), [q.x + dx, q.z + dz]);
      await page.waitForTimeout(120);
      if (!/🔍|✨/.test(await page.evaluate(() => __mk.action() || ''))) continue;
      await page.evaluate(() => __mk.act());
      await page.waitForFunction(() => __mk.escape.open, null, { timeout: 5000 });
      await page.waitForTimeout(200);
      if (await page.evaluate(() => __mk.escape.viewing) === id) return;
      await page.evaluate(() => __mk.escape.close());
    }
    throw new Error('could not reach ' + id);
  };
  // A number lock: on a thing with a close-up its own wheels are turned, else the pad.
  const type = async (digits) => {
    const want = String(digits);
    if (await page.evaluate(() => __mk.escape.dial) == null) { for (const d of want) await page.click(`.esc-keys button:text-is("${d}")`); return; }
    await page.evaluate((w) => { const cur = __mk.escape.dial; [...w].forEach((d, i) => { for (let j = (+d - +cur[i] + 10) % 10; j > 0; j--) __mk.escape.turn(i, 1); }); }, want);
    if (await page.evaluate(() => __mk.escape.dial) !== want) throw new Error('the wheels do not read ' + want);
  };
  const closeShot = async (id) => { await page.waitForFunction((x) => (__mk.escape.closeup || '').startsWith(x), id, { timeout: 10000 }); await shot('close-' + id); if (shotDir && await page.isVisible('.esc-closeup button').catch(() => false) && (await page.textContent('.esc-closeup button')) === '↩') { await page.click('.esc-closeup button'); await shot('close-' + id + '-all'); await page.click('.esc-closeup button'); } };
  const open = () => page.click('.esc-panel .esc-btns .primary');
  // (WORLD=1: a picture of a thing in the room, from the middle of its room, the panels hidden)
  const zoneOf = (q) => Object.values(L.zones).find(([x1, x2, z1, z2]) => q.x >= x1 && q.x <= x2 && q.z >= Math.min(z1, z2) && q.z <= Math.max(z1, z2));
  const wshot = async (id, name = id, back = 2.0, dist = 3.2) => {
    if (!shotDir || !process.env.WORLD) return;
    const q = L.props.find((x) => x.id === id), [x1, x2, z1, z2] = zoneOf(q);
    let dx = (x1 + x2) / 2 - q.x, dz = (z1 + z2) / 2 - q.z; const n = Math.hypot(dx, dz) || 1; dx /= n; dz /= n;
    await page.evaluate(() => __mk.escape.close());
    await page.evaluate(([px, pz]) => __mk.place(px, pz), [q.x + dx * back, q.z + dz * back]);
    const hide = (h) => page.evaluate((v) => { for (const sel of ['#hud', '.esc-hud', '.keys-help', '#keys-help', '.esc-panel']) document.querySelectorAll(sel).forEach((e) => { e.style.visibility = v ? 'hidden' : ''; }); }, h);
    for (let i = 0; i < 2; i++) { await page.evaluate(([y, d]) => __mk.cam({ yaw: y, pitch: 0.5, dist: d }), [Math.atan2(dx, dz), dist]); await page.waitForTimeout(600); }
    await hide(true); await page.screenshot({ path: `${shotDir}/world-${name}.png` }); await hide(false);
  };
  const pool = (i) => page.locator('.esc-panel .gn-slots + .gn-row > *').nth(i).click();

  // The doors really shut and open (walked through, not jumped: their colliders follow the game).
  const D = L.doors;
  const shut = (d) => page.evaluate(([x, z]) => __mk.escape.blocked(x, z), [d.x, d.z]);
  // A thing from the bag, held (Yozi 2026-12-19: nothing is used by itself).
  const hold = async (k) => { await page.evaluate(() => __mk.escape.close()); await page.click('#bag-btn'); await page.click(`.esc-item [data-hand="${k}"]`); await page.waitForSelector('.esc-hand'); };
  const useAt = async (d) => {
    for (const [dx, dz] of [[0, 0.8], [0, -0.8], [0.8, 0], [-0.8, 0]]) {
      await page.evaluate(([px, pz]) => __mk.place(px, pz), [d.x + dx, d.z + dz]);
      await page.waitForTimeout(150);
      if ((await page.evaluate(() => __mk.action() || '')).includes('✋')) { await page.evaluate(() => __mk.act()); return; }
    }
    throw new Error('no ✋ at the door');
  };
  const opens = async (d, name) => { await page.waitForFunction(([x, z]) => !__mk.escape.blocked(x, z), [d.x, d.z], { timeout: 5000 }).catch(() => { throw new Error(`the ${name} door stays shut`); }); };
  for (const k of ['vault', 'lab', 'stage']) if (!await shut(D[k])) throw new Error(`the ${k} door is open before its puzzle`);
  // The show room: each picture and the bench can be looked at (Yozi 2026-12-14: only the peonies behind the wall answered there).
  for (const id of ['show-day', 'show-moon', 'show-dawn', 'show-night', 'show-abs1', 'show-abs2', 'show-abs3', 'show-bench']) await look(id);
  await shot('show-room');
  await page.evaluate(() => __mk.escape.close());
  // 0 The office: count what is in each small painting, in the sticky notes' order.
  let c = await clue();
  await look('paintings');
  await shot('paintings');
  await look('desk');
  await closeShot('desk');
  await type(c.notes.map((n) => c.frames.find((f) => f.color === n).count).join(''));
  await open();
  await until(1);
  await hold('keycard');
  await useAt(D.lab);
  await opens(D.lab, 'lab');
  // 1 The vault door: tomorrow's crate (the ★ lot) and the care card's humidity, on the two dials.
  c = await clue();
  const crate = c.crates.find((x) => x.lot === c.star);
  await look('dial-temp');
  for (let v = 18; v < crate.temp; v++) await page.click('.esc-panel .esc-btns button:text-is("▶")');
  await page.click('.esc-panel .esc-btns .primary');
  // (no seconds to beat: the pressed dial stays pressed while I walk to the other and set it)
  await page.waitForTimeout(16500);
  await look('dial-hum');
  for (let v = 40; v < c.hum; v += 5) await page.click('.esc-panel .esc-btns button:text-is("▶")');
  await page.click('.esc-panel .esc-btns .primary');
  await until(2);
  await opens(D.vault, 'vault');
  await wshot('grid', 'vault'); await wshot('racks', 'racks-shut'); await wshot('cctv');
  // 2 The shredded page: each strip's right edge meets the next one's left; white at the ends.
  c = await clue();
  await hold('loupe');
  await look('trash');
  await page.locator('.esc-panel button[data-use]').click();
  await shot('strips');
  const order = [c.strips.find((s) => s.l === 'white')];
  while (order.length < 6) order.push(c.strips.find((s) => s.l === order.at(-1).r && !order.includes(s)));
  for (const s of order) await pool(c.strips.indexOf(s));
  await open();
  await until(4);
  await look('trash');
  if (!await page.locator('.esc-panel .gn-paint canvas').count()) throw new Error('the photo is not shown behind the page');
  // 3 The mirrors: turn the gold ones until the light goes through the red glass onto the sensor.
  c = await clue();
  const b = c.board, free = b.mirrors.map((m, i) => (m.fixed ? -1 : i)).filter((i) => i >= 0);
  let want = null;
  for (let mask = 0; mask < 1 << free.length && !want; mask++) {
    const turns = b.mirrors.map((m) => m.m);
    free.forEach((i, j) => { if (mask >> j & 1) turns[i] = turns[i] === '/' ? '\\' : '/'; });
    if (traceLight(b, turns).hit) want = turns;
  }
  if (!want) throw new Error('no way to turn the mirrors');
  await look('grid');
  await shot('mirrors');
  const buttons = b.mirrors.map((m, i) => ({ ...m, i })).filter((m) => !m.fixed).sort((p, q) => p.y - q.y || p.x - q.x);
  for (const m of buttons) {
    if (want[m.i] === m.m) continue;
    await page.locator('.esc-panel .gn-grid button').nth(buttons.indexOf(m)).click();
    await page.waitForTimeout(150);
  }
  await until(8);
  await wshot('grid', 'light');
  // 4 The restoration: the blanks' colours in the mirrored photo, as palette numbers.
  c = await clue();
  await look('magnifier');
  await look('easel');
  await look('cabinet');
  await closeShot('cabinet');
  await type(c.restore.blanks.map((j) => c.restore.photo[j]).join(''));
  await open();
  await until(16);
  // 5 The forger: the one badge with the CCTV's lanyard, in the gallery at its time.
  c = await clue();
  const forger = c.badges.find((x) => x.color === c.cctv.color && x.in <= c.cctv.at && c.cctv.at <= x.out);
  await look('cctv');
  await look('terminal');
  await closeShot('terminal');
  await type(forger.paddle);
  await open();
  await until(32);
  await opens(D.stage, 'stage');
  // 6 The real one: the photo's detail, the crate's size and the boat under the mountain.
  c = await clue();
  const real = c.racks.findIndex((p, i) => p.detail === c.photo.value && p.size.join() === c.photo.size.join() && c.films[i].sketch);
  await look('racks');
  await closeShot('racks');
  // (the two handles pulled by hand: one drag on the picture, then the other)
  if (!await page.evaluate(() => __mk.escape.haul())) throw new Error('the rack\'s handles do not move by hand');
  await page.waitForFunction(() => Object.keys(__mk.escape.state.run.clue.state.p6).length === 1, null, { timeout: 5000 });
  // (the handle rests a moment, counted in drawn frames, before it can be pulled again)
  await page.waitForFunction(() => __mk.escape.haul(), null, { timeout: 8000 }).catch(() => { throw new Error('the second handle does not move'); });
  await page.waitForFunction(() => __mk.escape.state.run.clue.state.rackOpen, null, { timeout: 5000 });
  await shot('racks');
  await wshot('racks', 'racks-out'); await look('racks');
  const ends = await page.evaluate(() => __mk.escape.state.run.ends_at);
  const wrongOne = c.racks.findIndex((p, i) => i !== real);
  await page.locator('.esc-panel .gn-paint').nth(wrongOne).locator('.primary').click();
  await page.waitForFunction((e) => e - __mk.escape.state.run.ends_at === 60000, ends, { timeout: 5000 }); // (alone, a wrong one costs a minute)
  await page.waitForTimeout(10500);
  await look('racks');
  await page.locator('.esc-panel .gn-paint').nth(real).locator('.primary').click();
  await until(64);
  // 7 Under the UV lamp.
  await hold('painting');
  await look('uv');
  await page.locator('.esc-panel button[data-use]').click();
  await until(128);
  // 8 The lot cards, cheapest first.
  c = await clue();
  await look('lotboard');
  const byWon = [...c.cards].sort((p, q) => (p.bars * 100 + p.notes * 10 + p.coins) - (q.bars * 100 + q.notes * 10 + q.coins));
  for (const card of byWon) await pool(c.cards.indexOf(card));
  await open();
  await until(256);
  // 9 The safe: the four clock hands.
  c = await clue();
  await look('safe');
  await closeShot('safe');
  await type(c.hands.join(''));
  await open();
  await until(512);
  // 10 Crate it, cart it onto the stage, three strokes of the gavel.
  await look('crate');
  await page.click('.esc-panel button:has-text("📦")');
  await closeShot('crate');
  await page.locator('.esc-panel .gn-press button').nth(0).click();
  await page.locator('.esc-panel .gn-press button').nth(1).click();
  await page.waitForFunction(() => __mk.escape.state.run.clue.state.onStage, null, { timeout: 5000 });
  await wshot('crate', 'crate-on-stage', 3.5, 4.5); await wshot('lectern');
  await look('lectern');
  await closeShot('lectern');
  // The first stroke by hand (a drag down on the gavel), the rest with the button.
  if (!await page.evaluate(() => __mk.escape.haul())) throw new Error('the gavel does not move by hand');
  await page.waitForFunction(() => __mk.escape.state.run.clue.state.strikes === 1, null, { timeout: 5000 });
  for (let i = 0; i < 2; i++) { await page.click('.esc-panel button:has-text("🔨")'); await page.waitForTimeout(400); }
  if (shotDir && process.env.WORLD) { await page.waitForTimeout(800); await page.evaluate(() => { for (const sel of ['.esc-panel']) document.querySelectorAll(sel).forEach((e) => { e.style.visibility = 'hidden'; }); }); await page.screenshot({ path: `${shotDir}/world-finale.png` }); }
  await page.waitForSelector('.esc-splash.end', { timeout: 10000 });
  await shot('end');
  if (await page.evaluate(() => __mk.escape.state.run.state) !== 'clear') throw new Error('not out');
  if (errors.length) throw new Error('page errors: ' + errors.join(' | '));
  ok = true;
  console.log('gangnam escape room: out alone, paid 5,000, a wrong painting cost a minute');
} catch (e) {
  console.error('FAILED', e.message, errors);
  if (shotDir) await page.screenshot({ path: `${shotDir}/gangnam-failed.png` }).catch(() => {});
} finally {
  await browser.close();
}
process.exit(ok ? 0 : 1);
