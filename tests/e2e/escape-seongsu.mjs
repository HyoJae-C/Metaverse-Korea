// End-to-end check: the Seongsu escape room 「팝업 오픈 전야」, alone and with
// no server (the game's own keeper). Walk into the shop on Yeonmujang-gil,
// pay, and play the nine steps with the hands a player has: drag the
// plushies, flip the tags, tape the boxes, turn the gacha, cut the box, plug
// the neon, pull the lever, put BORI in the case, hold the shutter up.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/escape-seongsu.mjs http://localhost:4173/ [screenshot dir]
import { chromium } from 'playwright';
import { noServer } from './no-server.mjs';

const url = process.argv[2] || 'http://localhost:4173/';
const shotDir = process.argv[3] || null;
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
await noServer(page); // the game's own keeper, also in CI (no-server.mjs)
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const shot = async (name) => { if (shotDir) { await page.waitForTimeout(700); await page.screenshot({ path: `${shotDir}/seongsu-${name}.png` }); } };
const actAt = async (x, z, emoji) => {
  await page.evaluate(([px, pz]) => __mk.place(px, pz), [x, z]);
  await page.waitForFunction((e) => (__mk.action() || '').includes(e), emoji, { timeout: 10000 });
  await page.evaluate(() => __mk.act());
};
// Drag one thing onto another with the mouse, the way a finger would.
const drag = async (from, to) => {
  await page.locator(to).first().scrollIntoViewIfNeeded();
  await page.locator(from).first().scrollIntoViewIfNeeded();
  const a = await page.locator(from).first().boundingBox(), b = await page.locator(to).first().boundingBox();
  if (!a || !b) throw new Error(`nothing to drag: ${from} → ${to}`);
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  for (let i = 1; i <= 6; i++) await page.mouse.move(a.x + a.width / 2 + (b.x + b.width / 2 - a.x - a.width / 2) * i / 6, a.y + a.height / 2 + (b.y + b.height / 2 - a.y - a.height / 2) * i / 6);
  await page.mouse.up();
  await page.waitForTimeout(150);
};
const swipe = async (sel = '.ss-swipe') => {
  await page.locator(sel).first().scrollIntoViewIfNeeded();
  const r = await page.locator(sel).first().boundingBox();
  await page.mouse.move(r.x + 4, r.y + r.height / 2);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(r.x + 4 + (r.width - 6) * i / 10, r.y + r.height / 2);
  await page.mouse.up();
};
const holdDown = async (sel, ms) => {
  await page.locator(sel).first().scrollIntoViewIfNeeded();
  const r = await page.locator(sel).first().boundingBox();
  await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(ms);
  await page.mouse.up();
};
let ok = false;
try {
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=seongsu' + Date.now());
  await page.click('#next-btn');
  await page.fill('#nickname', 'Popper');
  await page.click('#start-btn', { timeout: 90000 });
  await page.waitForSelector('#hud:not([hidden])', { timeout: 90000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  await page.evaluate(() => __mk.wallet.add(20000, 'test'));
  const before = await page.evaluate(() => __mk.wallet.coins);
  await page.evaluate(() => __mk.enter('seongsu-popup-escape'));
  await page.waitForFunction(() => !!__mk.clerkAt(), null, { timeout: 20000 });
  await page.waitForFunction(() => __mk.escape.loaded && __mk.escape.roomId === 'seongsu' && !!__mk.escape.layout, null, { timeout: 20000 });
  if (await page.evaluate(() => __mk.escape.splash)) throw new Error('a title on walking into the shop');
  await shot('lobby');
  const L = await page.evaluate(() => __mk.escape.layout);
  // The record board in the lobby: the fastest teams (offline: says so).
  {
    const q = L.props.find((x) => x.id === 'board');
    await page.evaluate(([px, pz]) => __mk.place(px, pz), [q.x + 1.1, q.z]);
    await page.waitForFunction(() => /🔍/.test(__mk.action() || ''), null, { timeout: 5000 });
    await page.evaluate(() => __mk.act());
    await page.waitForSelector('.esc-rank', { timeout: 5000 });
    // (its words came with the room, not with the first download)
    if (!(await page.textContent('.esc-panel')).includes('record board')) throw new Error('the room\'s words did not come with it');
    await shot('board');
    await page.evaluate(() => __mk.escape.close());
  }
  // The desk: make a team (of one), start, pay.
  await actAt(L.desk.x - 2.4, L.desk.z, '🗝️');
  await page.click('.esc-panel .primary', { timeout: 15000 });
  await page.waitForSelector('.esc-team', { timeout: 10000 });
  await page.click('.esc-panel .sheet-x');
  // The game starts at the door: paid there, opened by my own hand.
  await actAt(0, L.walls[0] + 1.4, '🚪');
  await page.waitForTimeout(300);
  if (await page.isVisible('.spend-ask .primary').catch(() => false)) await page.click('.spend-ask .primary');
  await page.waitForSelector('.esc-hud:not([hidden])', { timeout: 10000 });
  const paid = before - await page.evaluate(() => __mk.wallet.coins);
  if (paid !== 5000) throw new Error('the game cost ' + paid);
  if (await page.locator('.esc-hud .dots i').count() !== 9) throw new Error('the hud does not show nine steps');
  if (await page.evaluate(() => __mk.escape.splash) !== 'title') throw new Error('no title at the door');
  await shot('title');
  if (await page.evaluate(() => __mk.me()[1]) >= L.walls[0]) throw new Error('not through the door');
  await page.waitForFunction(() => !document.querySelector('.esc-splash'), null, { timeout: 12000 });
  // The manager's messages: the story, once the title is gone (Yozi 2026-12-12); a tap closes them.
  await page.waitForSelector('.ss-brief', { timeout: 5000 });
  if (!/09:40/.test(await page.textContent('.ss-brief'))) throw new Error('no 9:40 in the story');
  await shot('brief');
  await page.click('.ss-brief');
  if (await page.$('.ss-brief')) throw new Error('the story did not close');
  await page.evaluate(() => __mk.escape.close());
  // The room's own music (when music is on).
  if (!await page.evaluate(() => __mk.music().on)) await page.evaluate(() => document.getElementById('music-btn').click());
  await page.waitForFunction(() => __mk.escape.tune === 'escape-seongsu', null, { timeout: 5000 });
  const clue = () => page.evaluate(() => __mk.escape.state.run.clue);
  const until = (bit) => page.waitForFunction((b) => (__mk.escape.state.run.done & b) === b, bit, { timeout: 10000 });
  const CLOSE = ['shelf', 'register', 'booth', 'gacha', 'stock', 'panel', 'case', 'shutter', 'door1', 'door2'];
  const closeShots = new Set();
  // Look into a thing: stand by it (wherever it is the nearest) and press the button.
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
      await page.waitForTimeout(250);
      if (await page.evaluate(() => __mk.escape.viewing) === id) {
        // A thing with a puzzle is drawn alone and large at the top of its panel.
        if (CLOSE.includes(id)) {
          await page.waitForFunction((x) => (__mk.escape.closeup || '').startsWith(x), id, { timeout: 10000 });
          if (!closeShots.has(id)) { closeShots.add(id); await shot('close-' + id); }
        }
        return;
      }
      await page.evaluate(() => __mk.escape.close());
    }
    throw new Error('could not reach ' + id);
  };
  // A door's number lock: its own wheels in the close-up.
  const type = async (digits) => {
    const want = String(digits);
    await page.waitForFunction(() => __mk.escape.dial != null, null, { timeout: 5000 });
    await page.evaluate((w) => { const cur = __mk.escape.dial; [...w].forEach((d, i) => { for (let j = (+d - +cur[i] + 10) % 10; j > 0; j--) __mk.escape.turn(i, 1); }); }, want);
    if (await page.evaluate(() => __mk.escape.dial) !== want) throw new Error('the wheels do not read ' + want);
  };
  const open = () => page.click('.esc-panel .esc-btns .primary');
  // A found thing: taken in hand from the bag, then used on what I look into.
  const inHand = async (k) => {
    await page.evaluate(() => __mk.escape.close());
    await page.click('#bag-btn');
    await page.click(`.esc-panel button[data-hand="${k}"]`, { timeout: 5000 });
    await page.waitForSelector(`.ss-hand[data-k="${k}"]`, { timeout: 5000 });
  };
  const useIt = () => page.click('.esc-panel button:has-text("✋")', { timeout: 5000 });

  // 0 The shelf: the planogram's four colours, dragged in order (a wrong order first).
  await look('shelf');
  const plan = (await clue()).shelf;
  const wrongOrder = [plan[1], plan[0], plan[2], plan[3]];
  for (const [i, c] of wrongOrder.entries()) await drag(`.ss-chip[data-c="${c}"]`, `.ss-slot[data-i="${i}"]`);
  await page.waitForFunction(() => __mk.escape.state.run.tries === 1, null, { timeout: 5000 });
  if ((await page.evaluate(() => __mk.escape.state.run.done)) & 1) throw new Error('a wrong order filled the shelf');
  await page.waitForTimeout(3300);
  await look('shelf');
  for (const [i, c] of plan.entries()) await drag(`.ss-chip[data-c="${c}"]`, `.ss-slot[data-i="${i}"]`);
  await shot('shelf');
  await until(1);
  // 1 The register key, the receipt, the tags turned over, the door to B.
  // (nothing says where the key goes: on the wrong thing it does nothing)
  if (await page.locator('.esc-panel button:has-text("🔑")').count()) throw new Error('a "use the key" button on its own');
  await inHand('key');
  await look('table1');
  await useIt();
  await page.waitForTimeout(400);
  if ((await clue()).receipt) throw new Error('the key worked on a table');
  await inHand('key');
  await look('register');
  await useIt();
  await page.waitForFunction(() => !!__mk.escape.state.run.clue.receipt, null, { timeout: 5000 });
  const c1 = await clue();
  await look('table1');
  await page.locator('.ss-tag').first().click();
  if (!await page.locator('.ss-tag.flip').count()) throw new Error('a tag does not turn over');
  await shot('tags');
  await look('door1');
  await type(c1.receipt.map((p) => c1.tags[p].d).join(''));
  await open();
  await until(2);
  // 2 Packing: each product into the box with its pattern, then the tape.
  // (which box each goes in: tonight's orders on the staff board)
  await look('staffboard');
  if (await page.locator('.esc-panel .ss-card:has-text("ORDER")').count() !== 4) throw new Error('no order slips on the staff board');
  await shot('orders');
  await look('packing');
  if (await page.locator('.esc-panel .ss-card').count()) throw new Error('the pairing is told at the packing table');
  const c2 = await clue();
  for (const [i, p] of c2.pack.entries()) await drag(`.ss-chip[data-p="${p}"]`, `.ss-pack[data-s="${c2.order[i]}"]`);
  await shot('pack');
  await swipe();
  await until(4);
  // 3 The photo booth: three, two, one, flash.
  await look('booth');
  await page.click('.esc-panel button:has-text("📸")');
  await until(8);
  // 4 The coins (looked for where they may be), into the gacha, the handle turned.
  const c3 = await clue();
  let coinShot = false;
  const coinSpots = ['mannequin', 'fitting1', 'fitting2', 'plant', 'bags', 'lockers', 'aprons'];
  for (const id of coinSpots) {
    if ((await clue()).found.length >= 3) break;
    await look(id);
    await page.waitForTimeout(300);
    if ((await clue()).found.length === 1 && !coinShot) { coinShot = true; await shot('coin-found'); }
  }
  if ((await clue()).found.length !== 3) throw new Error('three coins not found: ' + JSON.stringify((await clue()).found));
  // The coins are drawn, not written as ₩ (Yozi 2026-12-12).
  await page.evaluate(() => __mk.escape.close());
  await page.click('#bag-btn');
  await page.waitForSelector('.esc-panel .ss-coin', { timeout: 5000 });
  await shot('coin-bag');
  await page.evaluate(() => __mk.escape.close());
  await inHand('coins');
  if (!await page.$('.ss-hand .ss-coin')) throw new Error('no coin drawn in the hand');
  await look('gacha');
  await shot('coin-hand');
  await useIt();
  if (await page.locator('.esc-panel .ss-slot .ss-coin').count() !== 3) throw new Error('three coins not drawn in the slots');
  await page.waitForSelector('.esc-panel .ss-knob', { timeout: 5000 });
  await page.locator('.ss-knob').scrollIntoViewIfNeeded();
  const knob = await page.locator('.ss-knob').boundingBox();
  const cx = knob.x + knob.width / 2, cy = knob.y + knob.height / 2, rad = knob.width / 2 - 4;
  await page.mouse.move(cx + rad, cy);
  await page.mouse.down();
  for (let a = 0; a <= Math.PI * 2.2; a += 0.25) await page.mouse.move(cx + rad * Math.cos(a), cy + rad * Math.sin(a));
  await page.mouse.up();
  await until(16);
  await shot('gacha');
  // 5 The stock room door: red, green, blue.
  const c5 = await clue();
  if (c5.red == null || c5.green == null || c5.blue == null) throw new Error('alone, all three digits should show');
  if (c3.green == null) throw new Error('the photo strip shows no digit');
  await look('door2');
  await type(`${c5.red}${c5.green}${c5.blue}`);
  await open();
  await until(32);
  // 6 The box whose three stickers match the note; a top one needs the hand truck.
  const c6 = await clue();
  const want = JSON.stringify(c6.slip);
  const at = c6.boxes.findIndex((b) => JSON.stringify(b) === want);
  if (at < 0) throw new Error('no box matches the note');
  if (at < 4) { await look('truck'); await page.click('.esc-panel button:has-text("🛒")'); await page.waitForFunction(() => __mk.escape.state.run.clue.truck, null, { timeout: 5000 }); }
  if (at < 4) { await inHand('truck'); await look('stock'); await useIt(); } else await look('stock');
  await shot('stock');
  await page.locator('.esc-panel .ss-box').nth(at).click();
  if (at < 4) { // (the cart rolls to the shelf, the box comes down onto it)
    await swipe();
    await page.waitForTimeout(1700);
    await page.evaluate(() => __mk.escape.close());
    await page.evaluate(([x, z]) => __mk.place(x, z), [L.props.find((q) => q.id === 'stock').x + 2.2, -12.4]);
    await shot('cart');
    await look('stock'); // (the box is down: straight to cutting it open)
  }
  await page.waitForSelector('.esc-panel .ss-swipe', { timeout: 5000 });
  await swipe();
  await until(64);
  // 7 The neon: plugs by the wiring card, then the lever.
  await look('panel');
  const c7 = await clue();
  for (const [i, p] of c7.wiring.entries()) await drag(`.ss-chip[data-p="${p}"]`, `.ss-slot[data-i="${i}"]`);
  await page.waitForFunction(() => __mk.escape.state.run.clue.wired, null, { timeout: 5000 });
  await page.evaluate(() => __mk.escape.close());
  await actAt(L.levers[0].x + 0.6, L.levers[0].z, '🕹️');
  await until(128);
  await shot('neon');
  // 8 BORI into the case, then the shutter held up.
  await inHand('bori');
  await look('case');
  await useIt();
  await page.waitForFunction(() => __mk.escape.state.run.clue.placed, null, { timeout: 5000 });
  await look('shutter');
  await holdDown('.ss-ring', 3400);
  // Out: the shutter rolls up on the morning street first, then the result, back in the lobby.
  await page.waitForTimeout(800);
  if (await page.evaluate(() => __mk.escape.splash)) throw new Error('the result before the shutter scene');
  await shot('morning');
  await page.waitForSelector('.esc-splash.end', { timeout: 10000 });
  if (await page.evaluate(() => __mk.me()[1]) <= L.walls[0]) throw new Error('not back in the lobby');
  await page.waitForTimeout(1800);
  await shot('end');
  if (await page.evaluate(() => __mk.escape.state.run.state) !== 'clear') throw new Error('not out');
  await page.waitForFunction(() => !document.querySelector('.esc-splash'), null, { timeout: 15000 }).catch(() => {});
  if (errors.length) throw new Error('page errors: ' + errors.join(' | '));
  ok = true;
  console.log('seongsu escape room: out alone, paid 5,000, every step by hand');
} catch (e) {
  console.error('FAILED', e.message, errors);
  if (shotDir) await page.screenshot({ path: `${shotDir}/seongsu-failed.png` }).catch(() => {});
} finally {
  await browser.close();
}
process.exit(ok ? 0 : 1);
