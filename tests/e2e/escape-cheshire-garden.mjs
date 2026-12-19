// End-to-end check of 「웃음이 남은 자리」's chapter 2, with what a player has:
// the moving seats, the painted peonies, the mushroom. The wrong ways first.
// escape-cheshire.mjs plays it on from chapter 1; run by itself it comes here
// by the master key.
//   node tests/e2e/escape-cheshire-garden.mjs http://localhost:4173/ [screenshot dir]
import { pathToFileURL } from 'node:url';

// From the table's far side to the end. W(key): a button's words; shot(name, wait).
// also(what): a moment for a teammate's own checks.
export async function part2({ page, W, shot, say = () => {}, also = async () => {} }) {
  const L = await page.evaluate(() => JSON.parse(JSON.stringify(__mk.escape.layout)));
  const wait = (f, arg = null, ms = 20000) => page.waitForFunction(f, arg, { timeout: ms });
  const must = async (what, f, arg, ms) => { try { await wait(f, arg, ms); } catch { throw new Error(what); } };
  const clue = () => page.evaluate(() => __mk.escape.state.run.clue);
  const me = () => page.evaluate(() => { const [, x, z] = __mk.pose(); return { x, z, y: __mk.escape.y }; });
  const actWhen = async (text) => { await must('no button: ' + text, (e) => (__mk.action() || '').includes(e), text); await page.evaluate(() => __mk.act()); };
  const go = async (x, z, text) => { await page.evaluate(([a, b]) => __mk.place(a, b), [x, z]); await page.waitForTimeout(350); await actWhen(text); }; // (the button of the last place may have the same words)
  const zone = (z) => must('not in ' + z, (q) => __mk.escape.ui.scene.zone === q && !document.querySelector('.ch-iris'), z);
  const walk = async (key, f, arg, ms) => { await page.keyboard.down(key); try { await wait(f, arg, ms); return true; } catch { return false; } finally { await page.keyboard.up(key); } };
  const bite = async (side) => { await page.click('#bag-btn'); await page.locator('.esc-item', { hasText: W('item.' + side) }).locator('button').click({ timeout: 5000 }); };

  say('into the painting');
  await must('the cat has not spoken', () => __mk.escape.ui.draft.arrived && !__mk.escape.ui.scene.catOn, null, 40000);
  await page.waitForTimeout(6000);
  await shot('p2-screen');
  await go(L.into.x, L.into.z + 0.6, W('ui.into'));
  await zone('yard');
  await shot('p2-yard', 1200);
  await must('the cat does not come', () => __mk.escape.ui.scene.catOn);
  await shot('p2-cat', 4200);
  await must('the cat never went in', () => __mk.escape.ui.draft.yardSeen, null, 45000);
  await shot('p2-yard2', 1500);

  say('the gong alone');
  const strike = async () => { const n = JSON.stringify((await clue()).tea); await go(L.gong.x, L.gong.z + 1.1, W('ui.strike')); await must('the gong did nothing', (q) => !__mk.escape.state.run.clue?.tea || JSON.stringify(__mk.escape.state.run.clue.tea) !== q || __mk.escape.state.run.done & 8, n); await page.waitForTimeout(1500); };
  for (let i = 0; i < 5; i++) await strike();
  if ((await page.evaluate(() => __mk.escape.state.run.done)) & 8) throw new Error('opened by the gong alone');
  await shot('p2-seats');
  say('the wrong cup');
  let t = (await clue()).tea;
  const seat = (i) => { const q = L.seats[i], r = Math.hypot(q.x, q.z + 80.2); return [q.x * (1 + 0.75 / r), -80.2 + (q.z + 80.2) * (1 + 0.75 / r)]; };
  const spot = [0, 1, 3, 4].find((i) => !t.at.includes(i));
  await go(...seat(spot), W('ui.cupTake'));
  await must('the cup was not taken', (i) => !__mk.escape.state.run.clue.tea.cups[i], spot);
  await go(...seat(spot), W('ui.cupPut'));
  await must('the cup was not put back', () => !__mk.escape.state.run.clue.tea.cups.includes(false));
  say('the right cup');
  for (let i = 0; i < 6 && (await clue()).tea.at.includes(2); i++) await strike();
  await go(1.15, -82.15, W('ui.cupTake'));
  await must('the cup is still there', () => !__mk.escape.state.run.clue.tea.cups[2]);
  await shot('p2-cup', 600);
  for (let i = 0; i < 3 && !((await page.evaluate(() => __mk.escape.state.run.done)) & 8); i++) await strike();
  await must('the screen did not fold', () => __mk.escape.state.run.done & 8);
  await shot('p2-fold', 1200);
  await also('folded');
  await go(1.15, -82.15, W('ui.pass'));
  await zone('garden');

  say('the peonies');
  await shot('p2-garden', 1500);
  await walk('ArrowUp', () => __mk.pose()[2] < __mk.escape.layout.rowZ - 1, null, 5000);
  if ((await me()).z < L.rowZ) throw new Error('through the hedge: ' + JSON.stringify(await me()));
  let white = null;
  for (let i = 0; i < 5; i++) {
    await go(L.well.x - 1.3, L.well.z + 0.6, W('ui.scoop'));
    await go(L.trees[i].x, L.rowZ + 0.95, W('ui.wash'));
    await must('not washed: ' + i, (k) => __mk.escape.state.run.clue.wet.includes(k), i);
    if (i === 0) await shot('p2-wash', 900);
    if ((await clue()).white === i) { white = i; await shot('p2-white', 1500); break; }
  }
  if (white == null) throw new Error('no white peony');
  await actWhen(W('ui.dipDown')).catch(async () => { await go(0, L.rowZ + 4.5, W('ui.dipDown')); });
  const wrong = white === 0 ? 1 : white - 1;
  const ends = await page.evaluate(() => __mk.escape.state.run.ends_at);
  await go(L.trees[wrong].x, L.rowZ + 0.95, W('ui.shove'));
  await must('no time off for the wrong one', (e) => __mk.escape.state.run.ends_at < e, ends);
  await go(L.trees[white].x, L.rowZ + 0.95, W('ui.shove'));
  await must('it was not pushed', () => __mk.escape.state.run.done & 16);
  await shot('p2-open', 1800);
  await also('pushed');
  await page.evaluate((x) => __mk.goto(x, __mk.escape.layout.rowZ + 1.6, Math.PI), L.trees[white].x);
  await page.waitForTimeout(600);
  if (!await walk('ArrowUp', () => __mk.pose()[2] < __mk.escape.layout.rowZ - 2.4, null, 8000)) {
    await walk('ArrowLeft', () => false, null, 500);
    if (!await walk('ArrowUp', () => __mk.pose()[2] < __mk.escape.layout.rowZ - 2.4, null, 6000)) throw new Error('cannot walk through the gap: ' + JSON.stringify(await me()));
  }

  say('the cat on the wall');
  await must('the cat is not on the wall', () => __mk.escape.ui.scene.catOn);
  await shot('p2-wall', 5200);
  await must('the cat stays', () => !__mk.escape.ui.scene.catOn, null, 30000);
  await shot('p2-back');

  say('small on the ground');
  await go(L.mushroom.x - 0.6, L.mushroom.z + 1.4, W('ui.breakLeft'));
  await bite('left');
  await zone('grass');
  await shot('p2-grass', 1500);
  await go(L.worm.x, L.worm.z + 2.4, W('ui.talkWorm'));
  await shot('p2-worm', 700);
  await go(L.stem.x - 1.6, L.stem.z + 2, W('ui.breakRight'));
  await bite('right');
  await zone('garden');

  say('up the wall');
  await go(L.jars.x + 1.2, L.jars.z + 1.2, W('ui.up'));
  await page.waitForTimeout(700);
  if ((await me()).y < 1.2) throw new Error('not up on the wall: ' + JSON.stringify(await me()));
  await shot('p2-top');
  await page.evaluate((z) => __mk.goto(-5, z, Math.PI / 2), L.wallTop.z);
  await page.evaluate((z) => __mk.place(6, z), L.wallTop.z);
  await actWhen(W('ui.hole'));
  await shot('p2-hole', 500);
  await bite('left');
  await zone('wall');
  await shot('p2-small', 1500);
  if (!await walk('ArrowUp', () => __mk.pose()[2] < __mk.escape.layout.gate.z + 2.5, null, 14000)) throw new Error('cannot walk along the wall: ' + JSON.stringify(await me()));
  await actWhen(W('ui.gate'));
  await must('not cleared', () => __mk.escape.state.run?.state === 'clear');
  await shot('p2-finale', 4500);
  await shot('p2-rabbit', 5500);
  await wait(() => __mk.escape.splash === 'end', null, 25000);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { chromium } = await import('playwright');
  const { noServer } = await import('./no-server.mjs');
  const url = process.argv[2] || 'http://localhost:4173/', shotDir = process.argv[3] || null, KO = (process.env.LOCALE || '').startsWith('ko');
  const words = (await import(`../../src/i18n/escape/cheshire/${KO ? 'ko' : 'en'}.js`)).default;
  const view = process.env.VIEW ? process.env.VIEW.split('x').map(Number) : [1000, 700];
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: process.env.GPU ? ['--use-angle=d3d11'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1000, height: 700 }, locale: process.env.LOCALE || 'en-US' });
  await noServer(page);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const shot = async (name, ms = 500) => { if (shotDir) { await page.waitForTimeout(ms); await page.screenshot({ path: `${shotDir}/cheshire-${name}.png` }); } };
  let ok = false, step = 'start';
  try {
    await page.goto(url + '?debug&weather=clear&escape=cheshire&room=garden' + Date.now());
    await page.click('#next-btn', { timeout: 120000 });
    await page.fill('#nickname', 'Guest');
    await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0));
    await page.waitForFunction(() => window.__mk?.escape?.loaded && !!__mk.escape.layout && !!__mk.escape.ui, null, { timeout: 180000 });
    if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
    await page.setViewportSize({ width: view[0], height: view[1] });
    const L = await page.evaluate(() => JSON.parse(JSON.stringify(__mk.escape.layout)));
    const at = async (x, z, text) => { await page.evaluate(([a, b]) => __mk.place(a, b), [x, z]); await page.waitForFunction((e) => (__mk.action() || '').includes(e), text, { timeout: 20000 }); await page.evaluate(() => __mk.act()); };
    await at(L.desk.x - 2.4, L.desk.z, '🗝️');
    await page.click('.esc-panel .primary', { timeout: 15000 });
    await page.waitForSelector('.esc-team', { timeout: 10000 });
    await page.click('.esc-panel .sheet-x');
    await at(0, L.walls[0] + 1.4, '🚪');
    await page.waitForFunction(() => document.querySelector('.esc-hud:not([hidden])') && !document.querySelector('.esc-splash'), null, { timeout: 20000 });
    await page.waitForTimeout(2200);
    await page.evaluate(() => document.querySelector('.esc-brief')?.click());
    step = 'three keys';
    for (let k = 0; k < 3; k++) {
      await page.locator('.esc-hud button', { hasText: '🗝️' }).first().click({ timeout: 5000 });
      await page.waitForFunction((b) => __mk.escape.state.run.done & b, 1 << k, { timeout: 8000 });
      if (k === 1) { await page.waitForFunction(() => __mk.escape.ui.scene.zone === 'table' && !document.querySelector('.ch-iris') && __mk.escape.ui.draft.smile2 && !__mk.escape.ui.scene.busy, null, { timeout: 50000 }); } else await page.waitForTimeout(900);
    }
    await part2({ page, W: (k) => words['escape.cheshire.' + k], shot, say: (s) => { step = s; console.log('  ', s); } });
    if (errors.length) throw new Error('page errors');
    ok = true;
    console.log('OK');
  } catch (e) {
    console.log('FAILED at', step, '-', e.message.split('\n')[0]);
    try { console.log(JSON.stringify(await page.evaluate(() => [__mk.pose(), __mk.action(), __mk.escape.ui.scene?.zone, __mk.escape.state.run, __mk.escape.ui.draft]))); await page.screenshot({ path: `${shotDir || '.'}/cheshire-p2-failed.png` }); } catch { /* the page is gone */ }
  }
  if (errors.length) console.log('errors:', [...new Set(errors)].slice(0, 5).join('\n'));
  await browser.close();
  process.exit(ok ? 0 : 1);
}
