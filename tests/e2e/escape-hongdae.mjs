// End-to-end check: the Hongdae live-club escape room, alone and with no
// server (the game's own keeper). Pay at the bar, then play the ten puzzles
// through the room's own screens: the keypad, the keys, the knobs, the
// faders, the cues, the drums, the light switches, the monitors and the encore.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/escape-hongdae.mjs http://localhost:4173/ [screenshot dir]
import { chromium } from 'playwright';
import { noServer } from './no-server.mjs';
import { lightsFor } from '../../src/core/escape-hongdae-rules.js';

const url = process.argv[2] || 'http://localhost:4173/';
const shotDir = process.argv[3] || null;
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 900, height: 640 } });
await noServer(page); // the game's own keeper, also in CI (no-server.mjs)
const errors = [];
page.on('pageerror', (e) => { if (!errors.length) console.error(e.stack); errors.push(e.message); });
const shot = async (name) => { if (shotDir) { await page.waitForTimeout(900); await page.screenshot({ path: `${shotDir}/hongdae-${name}.png` }); } };
const actAt = async (x, z, emoji) => {
  await page.evaluate(([px, pz]) => __mk.place(px, pz), [x, z]);
  await page.waitForFunction((e) => (__mk.action() || '').includes(e), emoji, { timeout: 10000 });
  await page.evaluate(() => __mk.act());
};
let ok = false;
try {
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=hd' + Date.now());
  await page.click('#next-btn');
  await page.fill('#nickname', 'Roadie');
  await page.click('#start-btn', { timeout: 90000 });
  await page.waitForSelector('#hud:not([hidden])', { timeout: 90000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  // The way in, on the street.
  const at = await page.evaluate(() => __mk.storeAt?.('hongdae-club-escape') || null);
  if (at) { await page.evaluate(([x, z]) => __mk.goto(x + 4, z + 4, Math.PI * 0.75), at); await shot('street'); }
  await page.evaluate(() => __mk.wallet.add(20000, 'test'));
  const before = await page.evaluate(() => __mk.wallet.coins);
  await page.evaluate(() => __mk.enter('hongdae-club-escape'));
  await page.waitForFunction(() => !!__mk.clerkAt(), null, { timeout: 20000 });
  await page.waitForFunction(() => __mk.escape.ready && !!__mk.escape.layout && __mk.escape.roomId === 'hongdae', null, { timeout: 20000 });
  if (await page.evaluate(() => __mk.escape.splash)) throw new Error('a title on walking into the club');
  await shot('bar');
  const L = await page.evaluate(() => __mk.escape.layout);
  // The bar: make a team. The game starts at the door to the green room, paid there.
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
  if (await page.evaluate(() => __mk.escape.splash) !== 'title') throw new Error('no title at the door');
  await shot('title');
  if (await page.locator('.esc-hud .dots i').count() !== 10) throw new Error('not ten puzzles on the bar');
  await page.waitForFunction(() => !document.querySelector('.esc-splash'), null, { timeout: 12000 });
  await shot('green-room');

  const clue = () => page.evaluate(() => __mk.escape.state.run.clue);
  const until = (bit) => page.waitForFunction((b) => (__mk.escape.state.run.done & b) === b, bit, { timeout: 10000 });
  const shots = new Set();
  const look = async (id) => {
    const q = L.props.find((x) => x.id === id);
    await page.evaluate(() => __mk.escape.close());
    for (const [dx, dz] of [[0, 0.9], [0, -0.9], [0.9, 0], [-0.9, 0], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7], [0, 1.3], [0, -1.3], [1.3, 0], [-1.3, 0]]) {
      await page.evaluate(([px, pz]) => __mk.place(px, pz), [q.x + dx, q.z + dz]);
      await page.waitForTimeout(80);
      if (!/🔍|✨/.test(await page.evaluate(() => __mk.action() || ''))) continue;
      await page.evaluate(() => __mk.act());
      await page.waitForFunction(() => __mk.escape.open, null, { timeout: 5000 });
      if (await page.evaluate(() => __mk.escape.viewing) === id) {
        if (['lockers', 'stagedoor', 'walkman', 'warmkeys', 'amp', 'mixer', 'console', 'drums', 'lightboard'].includes(id)) await page.waitForFunction((x) => (__mk.escape.closeup || '').startsWith(x), id, { timeout: 10000 });
        if (!shots.has(id)) { shots.add(id); await shot('look-' + id); }
        return;
      }
      await page.evaluate(() => __mk.escape.close());
    }
    throw new Error('could not reach ' + id);
  };
  // A number lock: on a thing with a close-up its own wheels are turned, else the pad.
  const keypad = async (digits) => {
    const want = String(digits);
    await page.waitForTimeout(300);
    if (await page.evaluate(() => __mk.escape.dial) == null) { for (const d of want) await page.click(`.esc-keys button:text-is("${d}")`); }
    else {
      await page.evaluate((w) => { const cur = __mk.escape.dial; [...w].forEach((d, i) => { for (let j = (+d - +cur[i] + 10) % 10; j > 0; j--) __mk.escape.turn(i, 1); }); }, want);
      if (await page.evaluate(() => __mk.escape.dial) !== want) throw new Error('the wheels read ' + await page.evaluate(() => __mk.escape.dial));
    }
    await page.click('.esc-panel .esc-btns .primary');
  };
  const ok1 = (label) => page.click(`.esc-panel button.primary:has-text("${label}")`);
  const pointer = (sel, n) => page.locator(sel).nth(n).dispatchEvent('pointerdown');

  // Something to look at by the door, and the band's posters in the green room.
  await look('flyers');
  await page.waitForSelector('.esc-story', { timeout: 5000 });
  // 0. The posters and the polaroids' three corners: the date opens the locker.
  let c = await clue();
  await look('posters');
  await page.waitForFunction(() => document.querySelectorAll('.hd-poster').length === 6, null, { timeout: 5000 }).catch(async () => { throw new Error('six posters are not shown: ' + await page.evaluate(() => [__mk.escape.viewing, JSON.stringify(__mk.escape.state.run.clue).slice(0, 200), document.querySelector('.esc-panel')?.innerText.slice(0, 300)].join(' / '))); });
  const pick = c.posters.find((q) => q.color === c.corners[0] && q.icon === c.corners[1] && q.border === c.corners[2]);
  await look('mirror');
  await look('lockers');
  await keypad('0000');
  await page.waitForTimeout(2300); // (a wrong try locks the pad for a moment)
  await keypad(pick.date);
  await until(1);
  // 1. The walkman's melody, played on the warm-up keys.
  c = await clue();
  await look('walkman');
  if (!await page.isVisible('.hd-bars')) throw new Error('alone, the walkman plays without putting it on');
  await look('warmkeys');
  for (const n of c.melody) await pointer('.hd-keys button', n - 1);
  if ((await page.textContent('.hd-typed')).trim() !== c.melody.join(' ')) throw new Error('the keys typed ' + await page.textContent('.hd-typed'));
  await ok1('✔');
  await until(2);
  // The door to backstage opens by the pass, held (Yozi 2026-12-19).
  await page.evaluate(() => __mk.escape.close());
  await page.click('#bag-btn');
  await page.click('.esc-item [data-hand="pass"]');
  await page.evaluate(([z]) => __mk.place(0, z + 0.8), [L.walls[1]]);
  await page.waitForFunction(() => (__mk.action() || '').includes('✋'), null, { timeout: 10000 });
  await page.evaluate(() => __mk.act());
  await page.evaluate(([z]) => __mk.goto(0, z - 2, Math.PI), [L.walls[1]]);
  await shot('backstage');
  c = await clue();
  // 2. The amp: each knob as many as the dots on the tape of its colour.
  for (let i = 0; i < 4; i++) { await look('tape' + i); if (!await page.isVisible('.hd-tape')) throw new Error('tape ' + i + ' shows nothing'); }
  await look('amp');
  for (let i = 0; i < 4; i++) {
    const knob = page.locator('.hd-knob').nth(i);
    const d = c.tapes[i] - 5;
    for (let j = 0; j < Math.abs(d); j++) await knob.locator(`button:text-is("${d > 0 ? '+' : '−'}")`).click();
  }
  await ok1('🔌');
  await until(4);
  // 3. The faders: the three the singer wants, through the tangled cables.
  await look('patch');
  await look('cueboard');
  await look('mixer');
  for (const i of c.want) await page.locator('.hd-fader button').nth(c.patch[i]).click();
  await ok1('✔');
  await until(8);
  // 4. The cues: the six songs by their tempo, the setlist's way.
  await look('records');
  await look('console');
  const order = [...c.songs].sort((a, b) => (c.slowFirst ? a.bpm - b.bpm : b.bpm - a.bpm)).map((x) => x.icon);
  for (const ic of order) await page.locator('.esc-panel .hd-icons button').nth(c.icons.indexOf(ic)).click();
  await ok1('✔');
  await until(16);
  // 5. The pass's four digits, the last off the drum pad.
  await page.evaluate(() => __mk.escape.close());
  await page.click('#bag-btn');
  await page.click('.esc-item [data-hand="sticks"]');
  await look('drumpad');
  await page.locator('.esc-panel button[data-use]').click();
  c = await clue();
  await page.click('#bag-btn');
  await page.waitForSelector('.esc-panel .hd-icons', { timeout: 5000 });
  await shot('bag');
  await look('stagedoor');
  await keypad(c.pass.map((i) => c.digits[i]).join(''));
  await until(32);
  // Through the open doors from the green room: the rooms beyond have their walls (Yozi 2026-12-11).
  await page.evaluate(() => __mk.escape.close());
  await page.evaluate(([z]) => __mk.goto(0, z + 3, Math.PI), [L.walls[1]]);
  await shot('through-doors');
  await page.evaluate(([z]) => __mk.goto(0, z + 1.5, Math.PI), [L.walls[2]]);
  await shot('stage-door');
  await page.evaluate(([z]) => __mk.goto(0, z - 1.5, Math.PI), [L.walls[2]]);
  await shot('stage');
  c = await clue();
  // 6. The drums: the in-ear's six hits, backwards if the stick says so.
  await look('iem');
  await look('stickbag');
  await look('drums');
  for (const h of c.back ? [...c.beat].reverse() : c.beat) await pointer('.esc-panel .hd-icons .hd-pad', h);
  await ok1('✔');
  await until(64);
  // 7. The lights: the plot mirrored, each spot its player's shirt colour.
  await look('plot');
  await look('lightboard');
  const want = lightsFor(c.plot, c.colors);
  for (let i = 0; i < 4; i++) for (const [name, bit] of [['R', 4], ['G', 2], ['B', 1]]) if (want[i] & bit) await page.locator('.hd-lamp').nth(i).locator(`button:text-is("${name}")`).click();
  await shot('lights-set');
  await ok1('💡');
  await until(128);
  // 8. The monitor that howls.
  c = await clue();
  await look('mon' + ((c.howl + 1) % 6));
  await ok1('🔉');
  await page.waitForTimeout(1300);
  await look('mon' + c.howl);
  await ok1('🔉');
  await until(256);
  // 9. The encore: the score one hit at a time at its four places, then the last chord at all four.
  c = await clue();
  const places = ['keys', 'drums', 'guitar', 'mic'];
  for (const part of c.encore) { await look(places[part]); await page.click('.esc-panel button.primary'); await page.waitForTimeout(150); }
  if ((await clue()).enc !== c.encore.length) throw new Error('the score did not take every hit');
  await shot('encore');
  for (const p of places) { await look(p); await ok1('💥'); }
  // The way out is the show: on the stage, the curtain up, the crowd; then the result.
  await page.waitForFunction(() => __mk.escape.state.run.state === 'clear', null, { timeout: 5000 });
  await page.waitForTimeout(1500);
  if (await page.evaluate(() => !!document.querySelector('.esc-splash.end'))) throw new Error('the result came before the show');
  if (await page.evaluate(() => __mk.me()[1]) > L.walls[2]) throw new Error('not on the stage for the show');
  await shot('finale');
  await page.waitForSelector('.esc-splash.end', { timeout: 12000 });
  await shot('end');
  const end = await page.evaluate(() => __mk.escape.state.run);
  if (end.state !== 'clear' || end.done !== 1023) throw new Error('not out: ' + end.state + ' ' + end.done);
  await page.click('.esc-splash.end button');
  await page.waitForFunction(() => !document.querySelector('.esc-splash'), null, { timeout: 5000 });
  await page.waitForFunction((z) => __mk.me()[1] > z, L.walls[0], { timeout: 5000 });
  if (errors.length) throw new Error('page errors: ' + errors.join(' | '));
  ok = true;
  console.log('hongdae escape room: out, alone, paid 5,000');
} catch (e) {
  console.error('FAILED', e.message, errors);
  if (shotDir) await page.screenshot({ path: `${shotDir}/hongdae-failed.png` }).catch(() => {});
} finally {
  await browser.close();
}
process.exit(ok ? 0 : 1);
