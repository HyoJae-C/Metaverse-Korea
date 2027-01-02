// End-to-end check: the Gangnam gallery's second escape room ("the Moon of
// Seoul"), with no server (the game's own keeper). The room is for teams, so
// this plays it the one way a lone player can: as an operator in the test
// room, tiger and magpie both. Every puzzle is solved with the panels' own
// controls, the answers worked out from the clues, and the doors are checked
// shut before and open after (their colliders, not a jump).
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/escape-jewel.mjs http://localhost:4173/ [screenshot dir]
import { chromium } from 'playwright';
import { noServer } from './no-server.mjs';
import { GRID, TOP, START, GOAL, WEIGHTS, crossed, CRANKS } from '../../src/core/escape-jewel-rules.js';

const url = process.argv[2] || 'http://localhost:4173/';
const shotDir = process.argv[3] || null;
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 900, height: 640 } });
await noServer(page); // the game's own keeper, also in CI (no-server.mjs)
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const shot = async (name, world = false) => {
  if (!shotDir) return;
  await page.waitForTimeout(900);
  if (world) await page.evaluate(() => __mk.escape.close());
  await page.screenshot({ path: `${shotDir}/jewel-${name}.png` });
};
const actAt = async (x, z, emoji) => {
  await page.evaluate(([px, pz]) => __mk.place(px, pz), [x, z]);
  await page.waitForFunction((e) => (__mk.action() || '').includes(e), emoji, { timeout: 10000 });
  await page.evaluate(() => __mk.act());
};
let ok = false;
try {
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=jewel' + Date.now());
  await page.click('#next-btn');
  await page.fill('#nickname', 'Tiger');
  await page.click('#start-btn', { timeout: 90000 });
  await page.waitForSelector('#hud:not([hidden])', { timeout: 90000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  await page.evaluate(() => __mk.wallet.add(20000, 'test'));
  await page.evaluate(() => __mk.enter('gangnam-gallery-jewel'));
  await page.waitForFunction(() => __mk.escape.loaded && !!__mk.escape.layout && __mk.escape.roomId === 'jewel', null, { timeout: 20000 });
  await shot('lobby');
  const L = await page.evaluate(() => __mk.escape.layout);
  if (!await page.evaluate(([x, z]) => __mk.escape.blocked(x, z), [L.doors.entry.x, L.doors.entry.z])) throw new Error('the door from the ticket desk is open before the game');
  await actAt(L.desk.x - 2.4, L.desk.z, '🗝️');
  await page.click('.esc-panel .primary', { timeout: 15000 });
  await page.waitForSelector('.esc-team', { timeout: 10000 });
  await page.click('.esc-panel .sheet-x');
  await actAt(0, L.walls[0] + 1.4, '🚪');
  await page.waitForTimeout(300);
  if (await page.isVisible('.spend-ask .primary').catch(() => false)) await page.click('.spend-ask .primary');
  await page.waitForSelector('.esc-hud:not([hidden])', { timeout: 10000 });
  if (await page.locator('.esc-hud .dots i').count() !== 12) throw new Error('the hud does not show twelve puzzles');
  await page.waitForFunction(() => !document.querySelector('.esc-splash'), null, { timeout: 9000 });
  const mins = await page.evaluate(() => Math.round((__mk.escape.state.run.ends_at - Date.now()) / 60000));
  if (mins !== 30) throw new Error('the game should last 30 minutes, not ' + mins);
  const me = await page.evaluate(() => __mk.me());
  if (Math.hypot(me[0] - L.in.x, me[1] - L.in.z) > 1.5) throw new Error('not set down by the street door: ' + me);
  // Where I am set down, and a step each way, is free (a player was stuck at the old spot, by a seat).
  const blk = (x, z) => page.evaluate(([px, pz]) => __mk.escape.blocked(px, pz), [x, z]);
  for (const [dx, dz] of [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) if (await blk(L.in.x + dx, L.in.z + dz)) throw new Error('set down against something: ' + [dx, dz]);
  if (!await blk(L.doors.van.x, L.doors.van.z)) throw new Error('the van room is open to the gallery');
  for (const q of [L.vanIn, L.alleyAt, L.start]) if (await blk(q.x, q.z)) throw new Error('a landing spot is blocked: ' + JSON.stringify(q));
  // The other way to the van, walked (no teleport): through the staff room and its side door to the alley.
  for (const [[ax, az], [bx, bz]] of [[[L.in.x, L.in.z], [0, L.in.z]], [[0, L.in.z], [0, 12.5]], [[0, 12.5], [-8.6, 12.5]], [[-8.6, 12.5], [-8.6, 14.1]], [[-8.6, 14.1], [-11.2, 14.1]], [[-11.2, 14.1], [L.alleyAt.x, L.alleyAt.z]], [[L.alleyAt.x, L.alleyAt.z], [L.vanOut.x, L.vanOut.z]]]) {
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.25);
    for (let i = 0; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; if (await blk(x, z)) throw new Error(`the way to the alley is blocked at ${x.toFixed(2)}, ${z.toFixed(2)}`); }
  }
  // Out by the street door: the game comes along, the van pulls up at the yellow mark and takes me in.
  await page.evaluate(() => __mk.leave());
  await page.waitForTimeout(400);
  if (!await page.evaluate(() => __mk.escape.away)) throw new Error('walking out to the street ended the game');
  const mark = await page.evaluate(() => __mk.escape.ui.streetMark);
  if (!mark) throw new Error('no yellow mark on the street');
  // (The mark was once inside the building across the alley, 2027-01-02: this test jumped onto it and never noticed.)
  if (await page.evaluate(([x, z]) => __mk.gps().collision.blocked(x, z, 0.3), mark)) throw new Error('the yellow mark is inside a wall: ' + mark);
  if (!await page.$('.jw-go')) throw new Error('no lasting "go outside" on the screen');
  await shot('street-mark', true);
  await page.evaluate(([x, z]) => __mk.place(x, z), mark);
  // (The van drives 2.6 s of game time, and a frame counts at most 0.05 s: on
  // CI's software GPU the street draws a few frames a second, so allow 30 s.)
  await page.waitForFunction(() => /🚐 (?!…)/.test(__mk.action() || ''), null, { timeout: 30000 }).catch(() => { throw new Error('the van never came'); });
  await shot('street-van', true);
  await page.evaluate(() => __mk.act());
  await page.waitForFunction(() => __mk.escape.ui.boarded && !__mk.escape.away && !document.querySelector('.jw-ride'), null, { timeout: 12000 }).catch(() => { throw new Error('not taken into the van'); });
  await page.waitForTimeout(1500);
  const inVan = await page.evaluate(() => __mk.me());
  if (Math.hypot(inVan[0] - L.vanIn.x, inVan[1] - L.vanIn.z) > 0.6) throw new Error('not in the van: ' + inVan);
  await shot('van-inside');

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
  const press = (label) => page.click(`.esc-keys button:text-is("${label}")`);
  const open = () => page.click('.esc-panel .esc-btns .primary');
  const primary = (text) => page.click(`.esc-panel button.primary:has-text("${text}")`);
  const hold = async (it) => { await page.evaluate((x) => __mk.escape.ui.setHand(x), it); };
  const D = L.doors;
  const shut = (d) => page.evaluate(([x, z]) => __mk.escape.blocked(x, z), [d.x, d.z]);
  const opens = async (d, name) => { await page.waitForFunction(([x, z]) => !__mk.escape.blocked(x, z), [d.x, d.z], { timeout: 5000 }).catch(() => { throw new Error(`the ${name} door stays shut`); }); };
  for (const k of ['staff', 'security', 'lobby', 'hall', 'dock']) if (!await shut(D[k])) throw new Error(`the ${k} door is open before its puzzle`);

  let c = await clue();
  if (c.role !== 'both') throw new Error('alone I should be both sides, not ' + c.role);
  // The van: every seat has something to show.
  // The van's door lets the tiger (me, alone) off at the gallery; then back in for the magpies' side.
  await page.evaluate(([x, z]) => __mk.place(x, z), [D.van.x + 0.9, D.van.z]);
  await page.waitForTimeout(150);
  if (!/🐯/.test(await page.evaluate(() => __mk.action() || ''))) throw new Error('the van does not let the tiger off');
  await page.evaluate(() => __mk.act());
  await page.waitForTimeout(1500);
  const off = await page.evaluate(() => __mk.me());
  if (Math.hypot(off[0] - L.alleyAt.x, off[1] - L.alleyAt.z) > 0.6) throw new Error('not let off at the side door: ' + off);
  await page.evaluate(([x, z]) => __mk.place(x, z), [L.vanIn.x, L.vanIn.z]);
  for (const id of ['mask', 'terminal', 'book', 'monitors', 'plan', 'winch', 'scope']) { await look(id); if (id === 'terminal' || id === 'book') await shot('van-' + id); }
  await look('terminal');
  await page.fill('.jw-term input', 'help'); await page.press('.jw-term input', 'Enter');
  await page.fill('.jw-term input', 'hack cam1 00000000'); await page.press('.jw-term input', 'Enter');
  await page.waitForFunction(() => /not reachable/.test(document.querySelector('.jw-term pre').textContent), null, { timeout: 5000 });
  await shot('world-van', true);

  // 0 The roster's marks through the code book: the locker's shapes.
  await look('roster');
  await shot('roster');
  await look('locker');
  for (const g of c.roster) await press(['●', '▲', '■', '◆'][c.book[g]]);
  await shot('locker');
  await open();
  await until(1);
  await opens(D.staff, 'staff');
  c = await clue();
  if (!c.items.includes('card')) throw new Error('no staff card from the locker');
  await look('cart'); await primary('🧴');
  await page.waitForFunction(() => __mk.escape.state.run.clue.items.includes('spray'), null, { timeout: 5000 });
  await shot('world-staff', true);

  // 1 The corridor: caught in the torch's light, then a cut light, then the security door.
  await page.evaluate(() => __mk.escape.close());
  await page.evaluate(() => { window.__gx = () => { const u = (Date.now() % 16000) / 16000; return -8.5 + 17 * (u < 0.5 ? u * 2 : 2 - u * 2); }; });
  const left0 = await page.evaluate(() => __mk.escape.state.run.ends_at);
  await page.waitForFunction(() => { const r = __mk.escape.state.run; return Math.abs(__gx() - 3) < 0.5 && !(r.clue.dark > Date.now()); }, null, { timeout: 20000 });
  for (let i = 0; i < 16; i++) { await page.evaluate(() => __mk.place(__gx(), 5)); await page.waitForTimeout(100); }
  await page.waitForFunction((t) => __mk.escape.state.run.ends_at < t, left0, { timeout: 8000 }).catch(() => { throw new Error('the torch did not catch me'); });
  await shot('world-corridor', true);
  await actAt(D.security.x, D.security.z + 0.8, '🚪');
  await until(2);
  for (const k of ['security', 'lobby', 'hall']) await opens(D[k], k);

  // 2 The camera: three cables in the book's order (alone that is the loop).
  c = await clue();
  await look('rack'); await shot('rack');
  await look('wirebox');
  for (const w of c.wires) await page.click(`.esc-panel [data-wire="${w}"]`);
  await shot('wirebox');
  await primary('🔌');
  await until(4);

  // 3 The lift: the staff card, held in the hand, on the pad.
  await look('lift');
  if (await page.locator('.esc-panel button.primary:has-text("💳")').count()) throw new Error('the card works without being held');
  await page.evaluate(() => { __mk.escape.close(); __mk.escape.bag(); });
  await shot('bag');
  await page.click('.esc-item:has-text("💳") button');
  await look('lift');
  if (await page.locator('.esc-panel button.primary:has-text("💳")').count()) throw new Error('the card works in black tights');
  // (the uniform from the locker, put on from the bag: seen on me, and the tights come back later)
  await page.evaluate(() => { __mk.escape.close(); __mk.escape.bag(); });
  await page.click('.esc-item:has-text("🧥") button');
  await page.waitForFunction(() => __mk.escape.worn?.head === 'cap-sky', null, { timeout: 3000 }).catch(() => { throw new Error('the uniform is not on me'); });
  await shot('uniform');
  await look('lift'); await primary('💳');
  await until(8);
  await page.waitForFunction(() => __mk.escape.ui.level === 2 && __mk.escape.y > 3, null, { timeout: 5000 }).catch(() => { throw new Error('the lift did not take me up'); });
  await shot('world-balcony', true);
  await look('closet'); await primary('🪢');
  await page.waitForFunction(() => __mk.escape.state.run.clue.items.includes('rope'), null, { timeout: 5000 });

  // 4 The four marked tiles from the rail, their arrows on the plan: the curator's door.
  c = await clue();
  if (!await shut(D.cur)) throw new Error('the curator\'s door is open before its puzzle');
  await look('rail'); await shot('rail-tiles');
  await page.evaluate(() => { __mk.escape.close(); __mk.place(-1.3, -3.6); __mk.cam?.({ dist: 3.4, pitch: 1.05, yaw: Math.PI }); }); await page.waitForTimeout(500); await shot('world-rail', true); await look('rail');
  await look('curdoor');
  for (const cell of c.cells) await press({ u: '⬆', r: '➡', d: '⬇', l: '⬅' }[c.arrows[cell]]);
  await open();
  await until(16);
  await opens(D.cur, 'curator');

  // 5 The stone's weight on the scale.
  c = await clue();
  await look('poster');
  const want = c.cat[c.no - 1];
  let set = null;
  for (let m = 0; m < 64 && !set; m++) { const s = WEIGHTS.filter((_, i) => (m >> i) & 1); if (s.reduce((a, b) => a + b, 0) === want) set = s; }
  await look('scale');
  for (const w of set) await page.click(`.esc-panel [data-w="${w}"]`);
  await shot('scale');
  await primary('👝');
  await until(32);

  // 6 Smoke, then the three beams at rail height: their switches.
  await look('rail');
  await hold('spray');
  await look('rail'); await primary('🧴');
  await page.waitForFunction(() => __mk.escape.state.run.clue.smoke, null, { timeout: 5000 });
  await shot('world-beams', true);
  c = await clue();
  await look('rail'); await shot('rail-beams');
  await look('breakers');
  for (const b of c.beams.filter((x) => x.h === TOP)) await page.click(`.esc-panel [data-sw="${b.sw}"]`);
  await shot('breakers');
  await primary('⚡');
  await until(64);

  // 7 The rope: hooked on, then the winch a cell at a time, under and over the low beams.
  c = await clue();
  const low = c.beams.filter((b) => b.h !== TOP);
  await look('hook');
  await hold('rope');
  await look('hook');
  if (await page.locator('.esc-panel button.primary:has-text("🪢")').count()) throw new Error('the rope hooks on over the uniform');
  await page.evaluate(() => { __mk.escape.close(); __mk.escape.bag(); });
  await page.click('.esc-item:has-text("🧥") button');
  await page.waitForFunction(() => __mk.escape.worn?.head === 'ears-tiger', null, { timeout: 3000 }).catch(() => { throw new Error('not back in tights'); });
  await shot('tights');
  await look('hook'); await primary('🪢');
  await page.waitForFunction(() => !!__mk.escape.state.run.clue.w, null, { timeout: 5000 });
  const MOVES = { l: [-1, 0, 0], r: [1, 0, 0], u: [0, -1, 0], d: [0, 1, 0], down: [0, 0, -1], up: [0, 0, 1] };
  const key = (w) => `${w.x},${w.z},${w.h}`, seen = new Map([[key(START), null]]), queue = [START];
  let end = null;
  while (queue.length && !end) {
    const w = queue.shift();
    for (const [d, [dx, dz, dh]] of Object.entries(MOVES)) {
      const n = { x: w.x + dx, z: w.z + dz, h: w.h + dh };
      if (n.x < 0 || n.x >= GRID || n.z < 0 || n.z >= GRID || n.h < 0 || n.h > TOP || seen.has(key(n)) || crossed(low, n.x, n.z, n.h)) continue;
      seen.set(key(n), [w, d]);
      if (n.x === GOAL.x && n.z === GOAL.z && n.h === GOAL.h) { end = n; break; }
      queue.push(n);
    }
  }
  if (!end) throw new Error('no way down through the beams');
  const path = [];
  for (let w = end; seen.get(key(w)); w = seen.get(key(w))[0]) path.unshift(seen.get(key(w))[1]);
  await page.waitForFunction(() => (__mk.action() || '').includes('📡'), null, { timeout: 5000 });
  await page.evaluate(() => __mk.act());
  await page.waitForSelector('.jw-pad', { timeout: 5000 });
  await shot('gauge');
  await page.click('.esc-panel button.primary:has-text("🔦")');
  await page.waitForFunction(() => { const c = __mk.escape.state.run.clue; return (c.map || []).some((x) => x.h != null) || !(c.map || []).some((x) => Math.abs(+x.line[1] - (x.line[0] === 'r' ? c.w.z : c.w.x)) <= 1); }, null, { timeout: 5000 }).catch(() => { throw new Error('the torch found no beam for the plan'); });
  let step = 0;
  for (const d of path) {
    const before = await page.evaluate(() => JSON.stringify(__mk.escape.state.run.clue.w));
    await page.click(`.esc-panel [data-winch="${d}"]`);
    await page.waitForFunction((b) => JSON.stringify(__mk.escape.state.run.clue.w) !== b, before, { timeout: 5000 });
    if (++step === 4) await shot('world-hanging', true), await page.evaluate(() => __mk.act()), await page.waitForSelector('.jw-pad');
  }
  await until(128);
  const y = await page.evaluate(() => __mk.escape.y);
  if (!(y > 1 && y < 2.6)) throw new Error('I do not hang over the case: y ' + y);

  // 8 The glass: one round circle.
  await page.evaluate(() => __mk.escape.close());
  await page.waitForFunction(() => (__mk.action() || '').includes('🔪'), null, { timeout: 5000 });
  await page.evaluate(() => __mk.act());
  await page.waitForSelector('[data-cut]', { timeout: 5000 });
  await page.locator('[data-cut]').scrollIntoViewIfNeeded();
  const box = await page.locator('[data-cut]').boundingBox();
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2, R = box.width / 3;
  await page.mouse.move(cx + R, cy); await page.mouse.down();
  for (let i = 1; i <= 40; i++) await page.mouse.move(cx + R * Math.cos(i / 40 * Math.PI * 2), cy + R * Math.sin(i / 40 * Math.PI * 2));
  await shot('cut');
  await page.mouse.up();
  await until(256);

  // 9 The swap while the guard is away, inside three seconds; then the scroll.
  // (while the guard is away, the seconds he stays away are counted down on the screen)
  await page.waitForFunction(() => /📞 \d+s/.test(document.querySelector('.jw-chips')?.textContent || ''), null, { timeout: 30000 }).catch(() => { throw new Error('no countdown while the guard is away'); });
  await shot('lure-count');
  // (the guard's being away is read from the last poll, so it can end under my hand: caught costs 30 s, then again)
  for (let go = 0; ; go++) {
    await page.waitForFunction(() => { const r = __mk.escape.state.run; return r.clue.lured && (Date.now() % 10000) < 4000; }, null, { timeout: 60000 });
    await page.evaluate(() => { __mk.escape.close(); __mk.act(); });
    await primary('💎');
    await primary('👝').catch(() => {});
    if (await page.waitForFunction(() => __mk.escape.state.run.clue.swapped, null, { timeout: 4000 }).then(() => true, () => false)) break;
    if (go === 2) throw new Error('the swap did not take');
    await page.waitForTimeout(4000);
  }
  await hold('scroll');
  await page.evaluate(() => { __mk.escape.close(); __mk.act(); });
  await primary('📜');
  if (await page.evaluate(() => __mk.escape.state.run.done & 512)) throw new Error('the scroll alone told the server');
  await primary('⬆');
  await until(512);
  // The alarm: the camera's loop runs out (three seconds), then red light and five minutes on the clock.
  await page.waitForFunction(() => __mk.escape.ui.cuts === 1, null, { timeout: 6000 }).catch(() => { throw new Error('no scene of the camera after the scroll'); });
  if (await page.$('.jw-cut')) { await page.waitForTimeout(1500); await shot('alarm-cut'); }
  await page.waitForFunction(() => __mk.escape.ui.alarm && !document.querySelector('.jw-cut'), null, { timeout: 8000 }).catch(() => { throw new Error('no alarm after the scroll'); });
  { const left = await page.evaluate(() => __mk.escape.state.run.ends_at - Date.now()); if (left > 5 * 60000 + 2000 || left < 4 * 60000) throw new Error('the clock does not read five minutes after the alarm: ' + left); }
  await page.waitForFunction(() => __mk.escape.ui.level === 2 && __mk.escape.y > 3, null, { timeout: 5000 }).catch(() => { throw new Error('not reeled back up to the balcony'); });
  await shot('world-scroll', true);

  if (await page.evaluate(() => __mk.escape.worn?.head) !== 'ears-tiger') throw new Error('not dressed as the tiger during the game');
  // 10 Down the lift, through the dock: the time the guard next leaves, on the shutter.
  await actAt(L.lift[1].x, L.lift[1].z, '🛗');
  await page.waitForFunction(() => __mk.escape.ui.level === 1 && __mk.escape.y < 1, null, { timeout: 5000 });
  await opens(D.dock, 'dock');
  for (const k of ['staff', 'security', 'hall']) if (!await shut(D[k])) throw new Error(`the ${k} door is open after the alarm`);
  c = await clue();
  if (!await page.evaluate(() => __mk.escape.blocked(9.95, 0.2))) throw new Error('the shutter is open before its code');
  await look('shutter');
  await shot('shutter');
  if (c.marks?.length !== 4 || c.gcode?.length !== 8) throw new Error('no marks on the shutter, or no code table');
  await page.fill('input[data-shut]', c.marks.map((g) => c.gcode[g]).join(''));
  await page.click('.esc-panel button:has-text("shutter open")');
  await page.waitForFunction(() => __mk.escape.state.run.clue.unlocked, null, { timeout: 6000 }).catch(() => { throw new Error('the shutter\'s lock is not released'); });
  if (!await page.evaluate(() => __mk.escape.blocked(9.95, 0.2))) throw new Error('the shutter is open before it is cranked');
  await page.waitForSelector('button[data-crank]', { timeout: 5000 });
  await shot('shutter-crank');
  // (three lifts, each latched; left alone it slips back, but not below a latch)
  for (let i = 0; i < CRANKS; i++) { await page.click('button[data-crank="turn"]'); await page.waitForTimeout(60); }
  await page.click('button[data-crank="latch"]');
  for (let i = 0; i < 3; i++) { await page.click('button[data-crank="turn"]'); await page.waitForTimeout(60); }
  await page.waitForTimeout(3500);
  if (!/2 \/ 3 · 0 \/ 8/.test(await page.textContent('.jw-left'))) throw new Error('the crank did not slip back to its latch: ' + await page.textContent('.jw-left'));
  if (!await page.evaluate(() => __mk.escape.blocked(9.95, 0.2))) throw new Error('the shutter is a way through after one lift');
  for (let k = 1; k < 3; k++) { for (let i = 0; i < CRANKS; i++) { await page.click('button[data-crank="turn"]'); await page.waitForTimeout(60); } await page.click('button[data-crank="latch"]'); }
  await until(1024);
  // The way out: under the shutter (walked, not jumped), to the yellow mark, into the van; then the news.
  await page.waitForFunction(() => !__mk.escape.blocked(9.95, 0.2), null, { timeout: 8000 }).catch(() => { throw new Error('the shutter stays shut'); });
  for (let i = 0; i <= 16; i++) { const x = 8.4 + (L.getaway.x - 8.4) * i / 16; if (await page.evaluate(([px, pz]) => __mk.escape.blocked(px, pz), [x, L.getaway.z])) throw new Error('the way out to the van is blocked at x ' + x.toFixed(2)); }
  await page.waitForTimeout(1500);
  if (await page.$('.jw-news') || await page.evaluate(() => __mk.escape.state.run.state) !== 'playing') throw new Error('out before the tiger was in the van');
  await page.evaluate(([x, z]) => __mk.place(x - 2, z), [L.getaway.x, L.getaway.z]);
  await shot('getaway', true);
  await page.evaluate(([x, z]) => __mk.place(x, z), [L.getaway.x, L.getaway.z]);
  await page.waitForSelector('.jw-news', { timeout: 10000 });
  if (!await page.evaluate(() => __mk.escape.ui.inVan)) throw new Error('the news came on without the tiger in the van');
  await shot('news');
  await page.click('.jw-news');
  await page.waitForSelector('.esc-splash.end', { timeout: 10000 });
  await shot('end');
  if (await page.evaluate(() => __mk.escape.state.run.state) !== 'clear') throw new Error('not out');
  await page.waitForFunction(() => !__mk.escape.worn, null, { timeout: 3000 }).catch(() => { throw new Error('still in costume after the game'); });
  if (errors.length) throw new Error('page errors: ' + errors.join(' | '));
  ok = true;
  console.log('jewel escape room: out as tiger and magpie both, the torch cost 30 s, every door walked');
} catch (e) {
  console.error('FAILED', e.message, errors);
  if (shotDir) await page.screenshot({ path: `${shotDir}/jewel-failed.png` }).catch(() => {});
} finally {
  await browser.close();
}
process.exit(ok ? 0 : 1);
