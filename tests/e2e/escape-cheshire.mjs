// End-to-end check: 「웃음이 남은 자리」 from end to end, alone and with no server,
// played with what a player has: walking with the arrow keys, the action
// button and the panels. The wrong ways are tried first.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/escape-cheshire.mjs http://localhost:4173/ [screenshot dir]
// VIEW=390x800 plays at a phone's size.
import { chromium } from 'playwright';
import { noServer } from './no-server.mjs';
import { part2 } from './escape-cheshire-garden.mjs';
import { part3 } from './escape-cheshire-court.mjs';
import en from '../../src/i18n/escape/cheshire/en.js';
import ko from '../../src/i18n/escape/cheshire/ko.js';

const KO = (process.env.LOCALE || '').startsWith('ko');
const W = (key) => (KO ? ko : en)['escape.cheshire.ui.' + key]; // (a button's words, in the language played)

const url = process.argv[2] || 'http://localhost:4173/';
const shotDir = process.argv[3] || null;
const view = process.env.VIEW ? process.env.VIEW.split('x').map(Number) : [1000, 700];
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: process.env.GPU ? ['--use-angle=d3d11'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1000, height: 700 }, locale: process.env.LOCALE || 'en-US' });
await noServer(page);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const shot = async (name, wait = 500) => { if (shotDir) { await page.waitForTimeout(wait); await page.screenshot({ path: `${shotDir}/cheshire-${name}.png` }); } };
let ok = false, step = 'start';
try {
  await page.goto(url + '?debug&weather=clear&escape=cheshire&room=cheshire' + Date.now());
  await page.click('#next-btn', { timeout: 120000 });
  await page.fill('#nickname', 'Guest');
  await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0));
  await page.waitForFunction(() => window.__mk?.escape?.loaded && __mk.escape.roomId === 'cheshire' && !!__mk.escape.layout && !!__mk.escape.ui, null, { timeout: 180000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  await page.setViewportSize({ width: view[0], height: view[1] });
  const L = await page.evaluate(() => JSON.parse(JSON.stringify(__mk.escape.layout)));
  const S = () => page.evaluate(() => { const b = __mk.escape.ui.scene; return { ...b.S, zone: b.zone, catOn: b.catOn, busy: b.busy, carrying: b.carrying }; });
  const me = () => page.evaluate(() => { const [, x, z] = __mk.pose(); return { x, z, y: __mk.escape.y }; });
  const actWhen = async (text) => {
    await page.waitForFunction((e) => (__mk.action() || '').includes(e), text, { timeout: 20000 });
    await page.evaluate(() => __mk.act());
  };
  const at = async (x, z, text) => { await page.evaluate(([px, pz]) => __mk.place(px, pz), [x, z]); await actWhen(text); };
  const zone = (z) => page.waitForFunction((q) => __mk.escape.ui.scene.zone === q && !document.querySelector('.ch-iris'), z, { timeout: 15000 });
  const panel = (text) => page.locator('.esc-panel button', { hasText: text }).first().click({ timeout: 5000 });
  const doneBit = (k) => page.waitForFunction((b) => __mk.escape.state.run.done & b, 1 << k, { timeout: 10000 });
  // Walk with the keys until a test of where I am is true.
  const walk = async (key, until, ms = 12000) => { await page.keyboard.down(key); try { await page.waitForFunction(until, null, { timeout: ms, polling: 50 }); return true; } catch { return false; } finally { await page.keyboard.up(key); } };

  step = 'desk';
  await shot('hall', 1500);
  await at(L.desk.x - 2.4, L.desk.z, '🗝️');
  await page.click('.esc-panel .primary', { timeout: 15000 });
  await page.waitForSelector('.esc-team', { timeout: 10000 });
  await page.click('.esc-panel .sheet-x');
  await at(0, L.walls[0] + 1.4, '🚪');
  await page.waitForSelector('.esc-hud:not([hidden])', { timeout: 10000 });
  await shot('title', 700);
  await page.waitForFunction(() => !document.querySelector('.esc-splash'), null, { timeout: 12000 });
  await shot('tea', 1500);
  await page.evaluate(() => document.querySelector('.esc-brief')?.click());
  await shot('tea2');

  step = 'dressed for the game';
  await page.waitForFunction(() => __mk.look().model === 'dress-teahouse' && __mk.look().dye === 'team-yellow', null, { timeout: 5000 });
  step = 'the rabbit';
  await page.waitForFunction(() => __mk.escape.ui.scene.rabbitOn, null, { timeout: 8000 });
  await shot('rabbit', 2300);
  await page.waitForFunction(() => !__mk.escape.ui.scene.rabbitOn, null, { timeout: 15000 });
  step = 'the chair is asked for';
  await at(L.chair.x + 0.9, L.chair.z + 0.4, '🪑');
  await page.waitForFunction(() => __mk.escape.ui.scene.S.held, null, { timeout: 4000 });
  await shot('carry');
  // by hand: the chair goes before me over the floor, and stops at what stands in the way
  await walk('ArrowDown', () => __mk.pose()[2] > 49, 6000);
  const c1 = await S();
  if (Math.hypot(c1.chairX - L.chair.x, c1.chairZ - L.chair.z) < 2) throw new Error('the chair was not carried: ' + JSON.stringify([c1.chairX, c1.chairZ]));
  await shot('carry2');
  // the opening words again, from the bar
  await page.click('.esc-hud .esc-again');
  await page.waitForSelector('.esc-brief', { timeout: 3000 });
  await shot('brief-again', 300);
  await page.click('.esc-hud .esc-again');
  if (await page.locator('.esc-brief').count()) throw new Error('the opening words stay');
  // any side of the table will do: here the near one, behind the other chairs
  await page.evaluate(() => __mk.goto(2.7, 51.6, Math.PI));
  await page.waitForTimeout(700);
  await shot('slot');
  await actWhen(W('pushIn'));
  await page.waitForFunction(() => __mk.escape.state.run.clue.tidy, null, { timeout: 5000 });
  step = 'the cat';
  await page.waitForFunction(() => __mk.escape.ui.scene.catOn, null, { timeout: 8000 });
  await page.evaluate(() => __mk.place(0.9, 47));
  await shot('cat1', 700);
  await shot('cat2', 5200);
  await page.waitForFunction(() => __mk.escape.ui.draft.smile1, null, { timeout: 30000 });
  await shot('cat3', 200);
  await page.waitForFunction(() => !__mk.escape.ui.scene.catOn, null, { timeout: 10000 });
  await at(-0.7, 44.5, '🔍');
  await shot('smile');
  await panel(W('again'));
  await page.waitForTimeout(1500);

  step = 'the chair goes back';
  await page.waitForFunction(() => !__mk.escape.ui.scene.catOn, null, { timeout: 30000 });
  await at(0.5, 49.9, W('grab'));
  await page.evaluate(() => __mk.goto(-2.2, 45.3, Math.PI));
  await page.waitForTimeout(900);
  await actWhen(W('drop'));
  await actWhen(W('climb'));
  await doneBit(0);
  await page.waitForFunction(() => __mk.escape.y > 0.4, null, { timeout: 3000 }); // (up on it)
  await shot('climbed', 1200);

  step = 'the little door';
  await actWhen(W('shelf'));
  await page.waitForTimeout(1200);
  await shot('shelf');
  await panel(W('liftCup')); await shot('shelf-hand', 500); await panel(W('at.tea')); // (tried on something else: nothing comes of it)
  if (await page.evaluate(() => __mk.escape.state.run.clue.prop)) throw new Error('the cup in the tea held the door');
  await panel(W('at.sill')); // (no room: the door is not held)
  await page.waitForTimeout(300);
  if (await page.evaluate(() => __mk.escape.state.run.clue.prop)) throw new Error('the cup went into a shut door');
  await panel(W('push'));
  await shot('shelf-wide', 700);
  await panel(W('putBack'));
  await panel(W('liftSaucer')); await panel(W('at.sill'));
  await page.waitForTimeout(500);
  if ((await S()).door !== 'ajar' || await page.evaluate(() => __mk.escape.state.run.clue.prop)) throw new Error('the saucer held the door');
  // small with the door shut: it cannot be pushed
  await panel(W('drink'));
  await page.waitForTimeout(500); await shot('shrink-1', 0); await page.waitForTimeout(350); await shot('shrink-2', 0); await page.waitForTimeout(500); await shot('shrink-3', 0);
  await zone('shelf');
  await shot('on-shelf', 1200);
  await at(L.door.x, L.door.z + 0.8, W('push'));
  await page.waitForTimeout(300);
  if ((await S()).zone !== 'shelf') throw new Error('through a shut door');
  await at(L.shelfTea.x + 1.2, L.shelfTea.z + 1.2, W('eat'));
  await zone('tea');
  await page.waitForFunction(() => __mk.escape.y > 0.4, null, { timeout: 3000 }); // (large again, on the chair)
  await actWhen(W('shelf'));
  await panel(W('push'));
  await panel(W('liftCup')); await panel(W('at.sill'));
  await page.waitForFunction(() => __mk.escape.state.run.clue.prop, null, { timeout: 5000 });
  await shot('shelf-cup', 900);
  await panel(W('drink'));
  await zone('shelf');
  await shot('on-shelf2', 1200);
  await at(L.door.x, L.door.z + 0.9, W('through'));
  await doneBit(1);
  await zone('way');
  await shot('inside', 1300);
  await page.keyboard.down('w'); // (on foot, straight on to the light)
  await shot('inside-far', 900);
  await page.waitForFunction(() => __mk.escape.ui.scene.zone === 'table', null, { timeout: 15000 }).finally(() => page.keyboard.up('w'));
  await zone('table');
  await shot('came-out', 1300);
  const stride = (to) => page.keyboard.down('w').then(() => page.waitForFunction((q) => (__mk.action() || '').includes(q), to, { timeout: 9000 })).finally(() => page.keyboard.up('w'));
  await stride(W('ladderDown')); // (on foot to the shelf's edge, down, over the floor, up)
  await page.evaluate(() => __mk.act());
  await shot('ladder-down', 1400);
  await page.waitForFunction(() => !__mk.escape.ui.scene.S.rung && __mk.escape.y < -5, null, { timeout: 8000 });
  await shot('floor', 1100); // (the view is behind me again)
  await stride(W('ladderUp'));
  await page.evaluate(() => __mk.act());
  await shot('ladder-up', 1400);
  await page.waitForFunction(() => !__mk.escape.ui.scene.S.rung && Math.abs(__mk.escape.y) < 0.1, null, { timeout: 8000 });

  step = 'the cat on the tray';
  await page.waitForFunction(() => __mk.escape.ui.scene.busy, null, { timeout: 5000 });
  await shot('table', 800);
  await shot('table-cat', 4200);
  await page.waitForFunction(() => __mk.escape.ui.draft.smile2, null, { timeout: 30000 });
  await shot('table-pour', 1800);
  await page.waitForFunction(() => !__mk.escape.ui.scene.busy, null, { timeout: 30000 });
  await shot('table-after', 300);

  step = 'the dormouse';
  await at(L.mouse.x - 2.1, L.mouse.z, W('wake'));
  await shot('mouse', 900);
  step = 'the cracked bowl';
  const upTray = async () => {
    await page.evaluate((z) => __mk.goto(0, z, Math.PI), L.cord.z + 8.6);
    await page.waitForFunction(() => __mk.escape.ui.scene.S.angle > 0.18, null, { timeout: 15000 });
    return walk('ArrowUp', () => Math.abs(__mk.pose()[2] - __mk.escape.layout.cord.z) < 0.6, 8000);
  };
  if (!await upTray()) throw new Error('could not walk up the tray: ' + JSON.stringify(await me()));
  if ((await me()).y < 1) throw new Error('not on the tray');
  await shot('on-tray');
  await actWhen(W('pull'));
  await walk('ArrowUp', () => __mk.pose()[2] < __mk.escape.layout.cord.z - 7.6, 6000);
  if ((await me()).z < L.cord.z - 7) throw new Error('crossed with the cracked bowl');
  await page.waitForTimeout(6000);

  step = 'large: the basin full first';
  await at(L.tableTea.x - 1.8, L.tableTea.z + 1, W('eat'));
  await zone('party');
  await shot('party', 1300);
  await at(L.hatter.x + 0.5, L.hatter.z + 2.2, W('talk'));
  await shot('hatter', 900);
  await page.evaluate(() => __mk.act());
  await shot('hare', 700);
  await at(L.rack.x + 1.1, L.rack.z, '🔍');
  await shot('rack', 1200);
  await page.click('.esc-panel button[data-bowl="brass"]');
  await shot('carry-bowl', 600);
  await page.evaluate(() => __mk.place(0, 0));
  await page.waitForTimeout(350);
  if ((await page.evaluate(() => __mk.action() || '')).includes(W('setBowl'))) { await page.evaluate(() => __mk.act()); await page.waitForTimeout(300); }
  if (await page.evaluate(() => __mk.escape.state.run.clue.bowl) !== 'cracked') throw new Error('the bowl was set down in the wrong place');
  await page.evaluate(([x, z]) => __mk.place(x, z), [L.bowl.x + 0.1, -5.1]);
  await page.waitForTimeout(350);
  await actWhen(W('setBowl'));
  await page.waitForFunction(() => __mk.escape.state.run.clue.bowl === 'brass', null, { timeout: 5000 });
  await shot('bowl-set', 900);
  await at(-0.1, -5.5, W('pull'));
  await page.waitForFunction(() => __mk.escape.ui.scene.S.angle < -0.18, null, { timeout: 12000 });
  await shot('party-full');
  await at(L.realTea.x, -5.1, W('drink'));
  await zone('table');
  await page.evaluate((z) => __mk.goto(0, z, Math.PI), L.cord.z + 8.6);
  await walk('ArrowUp', () => __mk.pose()[2] < __mk.escape.layout.cord.z + 3, 2500);
  if ((await me()).z < L.cord.z + 4) throw new Error('boarded a raised tray');
  await shot('raised');

  step = 'emptied, and across';
  await at(L.tableTea.x - 1.8, L.tableTea.z + 1, W('eat'));
  await zone('party');
  await at(L.bowl.x + 0.1, -5.1, W('empty'));
  await page.waitForTimeout(800);
  await at(L.realTea.x, -5.1, W('drink'));
  await zone('table');
  if (!await upTray()) throw new Error('could not walk up the second time');
  await actWhen(W('pull'));
  await page.waitForFunction(() => __mk.escape.ui.scene.S.angle < -0.17, null, { timeout: 12000 });
  await shot('tipped', 0);
  await walk('ArrowUp', () => __mk.escape.ui.draft?.arrived, 10000);
  await doneBit(2);
  await shot('over', 4200);
  for (const part of [part2, part3]) await part({ page, W: (k) => (KO ? ko : en)['escape.cheshire.' + k], shot, say: (s) => { step = s; } });
  await shot('end', 1500);
  step = 'my own clothes again';
  await page.waitForFunction(() => __mk.look().model !== 'dress-teahouse' && __mk.look().dye !== 'team-yellow', null, { timeout: 5000 });
  step = 'again';
  await page.click('.esc-splash button');
  await at(L.desk.x - 2.4, L.desk.z, '🗝️');
  await page.click('.esc-panel .primary');
  const s = await S();
  if (s.bowl !== 'cracked' || s.out || s.prop) throw new Error('not set back: ' + JSON.stringify(s));
  if (errors.length) throw new Error('page errors');
  ok = true;
  console.log('OK');
} catch (e) {
  console.log('FAILED at', step, '-', e.message.split('\n')[0]);
  try { console.log(JSON.stringify(await page.evaluate(() => [__mk.pose(), __mk.action(), __mk.escape.ui.scene && { ...__mk.escape.ui.scene.S, zone: __mk.escape.ui.scene.zone }]))); await page.screenshot({ path: `${shotDir || '.'}/cheshire-failed.png` }); } catch { /* the page is gone */ }
}
if (errors.length) console.log('errors:', [...new Set(errors)].slice(0, 5).join('\n'));
await browser.close();
process.exit(ok ? 0 : 1);
