// End-to-end check of 「웃음이 남은 자리」's chapters 3 and 4, with what a
// player has: the hedgehog, the cat's shadow, the turtle's dance, the yakgwa,
// the forty-two, the stair of cards; then the tea room at night and the last
// window. The wrong ways first. escape-cheshire.mjs plays it on from chapter 2;
// run by itself it comes here by the master key.
//   node tests/e2e/escape-cheshire-court.mjs http://localhost:4173/ [screenshot dir]
import { pathToFileURL } from 'node:url';

export async function part3({ page, W, shot, say = () => {}, also = async () => {} }) {
  const L = await page.evaluate(() => JSON.parse(JSON.stringify(__mk.escape.layout)));
  const wait = (f, arg = null, ms = 20000) => page.waitForFunction(f, arg, { timeout: ms });
  const must = async (what, f, arg, ms) => { try { await wait(f, arg, ms); } catch { throw new Error(what); } };
  const clue = () => page.evaluate(() => __mk.escape.state.run.clue);
  const step = (k, ms) => must('step ' + k + ' is not done', (b) => (__mk.escape.state.run.done & b) === b || __mk.escape.state.run.state === 'clear', 2 ** k, ms);
  const actWhen = async (text) => { await must('no button: ' + text, (e) => (__mk.action() || '').includes(e), text); await page.evaluate(() => __mk.act()); };
  const go = async (x, z, text) => { await page.evaluate(([a, b]) => __mk.place(a, b), [x, z]); await page.waitForTimeout(350); await actWhen(text); };
  const zone = (z) => must('not in ' + z, (q) => __mk.escape.ui.scene.zone === q && !document.querySelector('.ch-iris'), z);
  const bite = async (side) => { await page.click('#bag-btn'); await page.locator('.esc-item', { hasText: W('item.' + side) }).locator('button').click({ timeout: 5000 }); };
  const take = (id) => W('ui.take').replace('{what}', W('th.' + id));
  const shut = () => page.click('.esc-panel .sheet-x');
  const tap = (sel) => page.locator('.esc-panel ' + sel).first().click({ timeout: 8000 });
  const text = (t) => page.locator('.esc-panel button', { hasText: t }).first().click({ timeout: 8000 });

  say('the hedgehog');
  await zone('field');
  await shot('p3-field', 1400);
  await go(L.crane.x - 1.3, L.crane.z + 0.3, W('ui.crane'));
  const D = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
  const strike = async (d) => {
    const [x, y] = (await clue()).ball, [dx, dy] = D[d];
    await page.evaluate(([a, b]) => __mk.place(a, b), [(x - 3) * 1.5 - dx * 1.1, -195 + y * 1.5 - dy * 1.1]);
    await must('it cannot be struck ' + d, (q) => __mk.escape.ui.scene.aim() === q, d);
    await shot('p3-aim-' + d, 200);
    await actWhen(W('ui.hit'));
    await must('it was not struck', (q) => __mk.escape.state.run.done & 64 || JSON.stringify(__mk.escape.state.run.clue.ball) !== q, JSON.stringify([x, y]));
    await must('it does not stop', () => !__mk.escape.ui.scene.rolling);
  };
  await strike('e');
  await page.evaluate(([a, b]) => __mk.place(a, b), [L.call.x + 1, L.call.z + 0.6]);
  await actWhen(W('ui.put'));
  await actWhen(W('ui.call'));
  await must('it was not called back', () => JSON.stringify(__mk.escape.state.run.clue.ball) === '[3,4]');
  await page.waitForTimeout(1200);
  await go(L.crane.x - 1.3, L.crane.z + 0.3, W('ui.crane'));
  for (const d of 'nwnenen') await strike(d);
  await step(6);
  await shot('p3-out', 900);
  await also('hedgehog');

  say('the shadow');
  await go(L.fieldOut.x, L.fieldOut.z + 1.6, W('ui.gateGo'));
  await zone('shade');
  await shot('p3-shade', 1400);
  const spot = { body: [1.1, 0.5], tail: [0.9, 0.7], legs: [0.4, 0.9] };
  const setAt = async (s, id) => { await go(L.shelfOf[id].x + 0.8, L.shelfOf[id].z, take(id)); await go(L.spots[s].x + spot[s][0], L.spots[s].z + spot[s][1], W('ui.put')); await must(id + ' was not set', ([q, i]) => __mk.escape.state.run.clue.shade?.[q] === i || __mk.escape.state.run.done & 128, [s, id]); };
  await setAt('body', 'basket'); await setAt('legs', 'table'); await setAt('tail', 'fan');
  await shot('p3-wrong-shadow', 900);
  if ((await page.evaluate(() => __mk.escape.state.run.done)) & 128) throw new Error('any shadow will do');
  await setAt('tail', 'cane');
  await setAt('body', 'jar');
  await step(7);
  await shot('p3-shadow', 900); await shot('p3-shadow-runs', 1500);
  await must('the shadow does not go', () => !__mk.escape.ui.scene.shadowOn);
  await shot('p3-smile', 2200);
  await also('shadow');

  say('the dance');
  await go(L.shadeOut.x, L.shadeOut.z + 1.6, W('ui.gateGo'));
  await zone('pond');
  await shot('p3-pond', 1400);
  await go(L.haetae.x - 1.9, L.haetae.z + 1.4, W('ui.watch'));
  await shot('p3-dance', 2400);
  await must('the dance does not end', () => !__mk.escape.ui.scene.dancing, null, 15000);
  const dance = async (list) => {
    await go(L.floor.x, L.floor.z, W('ui.dance'));
    for (const d of list) { await page.evaluate(([a, b]) => __mk.place(a, b), [L.pads[d].x, L.pads[d].z]); await page.waitForTimeout(350); }
  };
  const seen = (await clue()).dance, mirror = { n: 's', s: 'n', e: 'e', w: 'w' };
  await dance(seen);
  await page.waitForTimeout(1200);
  if ((await page.evaluate(() => __mk.escape.state.run.done)) & 256) throw new Error('the dance is not a mirror');
  await shot('p3-weeps', 300);
  await dance(seen.map((d) => mirror[d]));
  await step(8);
  await also('dance');

  say('the court');
  await go(L.pondOut.x, L.pondOut.z + 1, W('ui.gateGo'));
  await zone('court');
  await shot('p3-court', 1600);
  const king = async () => { await go(L.throne.x, L.throne.z + 1, W('ui.talkKing')); await page.waitForTimeout(400); };
  await king();
  await tap('[data-who="nobody"]');
  await page.waitForTimeout(500);
  if ((await page.evaluate(() => __mk.escape.state.run.done)) & 512) throw new Error('no proof was asked for');
  await shot('p3-verdict', 500);
  await shut();
  say('under the cloth');
  await page.evaluate(([a, b]) => __mk.place(a, b), [L.cloth.x, L.cloth.z + 1.8]);
  await page.waitForTimeout(300);
  await bite('left');
  await zone('under');
  await shot('p3-under', 1500);
  for (let i = 0; i < 4; i++) { const q = L.crumbs[i]; await go(q.x + (q.x > 0 ? -1.5 : 1.5), q.z, W('ui.roll')); await must('not rolled out ' + i, (n) => __mk.escape.state.run.clue.found.includes(n), i); }
  await go(L.bean.x - 1.2, L.bean.z + 0.8, W('ui.beanTake'));
  await bite('right');
  await zone('court');
  await shot('p3-found', 1400);
  await king();
  await tap('[data-who="jack"]'); await page.waitForTimeout(400);
  await tap('[data-who="nobody"]');
  await step(9);
  await also('verdict');
  say('forty-two');
  await page.waitForTimeout(800);
  await king();
  for (const by of ['broom', 'thimble']) { await tap(`[data-by="${by}"]`); await page.waitForTimeout(400); }
  await shot('p3-measure', 400);
  await tap('[data-by="bean"]');
  await step(10);

  say('the stair');
  await zone('stair');
  await shot('p3-stair', 1500);
  await go(L.stairIn.x, -312.4, W('ui.stair'));
  for (const n of [1, 3, 5, 6, 9]) await tap(`[data-card="${n}"]`);
  await text(W('ui.climbUp'));
  await page.waitForTimeout(900);
  if ((await page.evaluate(() => __mk.escape.state.run.done)) & 2048) throw new Error('climbed a step of three');
  await shot('p3-steps', 700);
  await tap('[data-slot="4"]'); await tap('[data-card="8"]');
  await text(W('ui.climbUp'));
  await step(11);
  await zone('tea');

  say('the clock');
  await shot('p4-tea', 1800);
  await go(L.watch.x - 0.4, L.watch.z + 0.6, '🔍');
  await shot('p4-watch', 1800);
  await shut();
  const t = (144 - (await clue()).watch) % 144;
  await go(2.4, 44.6, '🔍');
  await page.waitForTimeout(700);
  const set = async (to) => { const at = await page.evaluate(() => __mk.escape.ui.draft.clock ?? 120); let d = (to - at + 144) % 144; while (d >= 12) { await text(W('ui.h1')); d -= 12; } while (d-- > 0) await text(W('ui.m1')); };
  await set(144 - t); await text(W('ui.clockGo')); await page.waitForTimeout(500);
  if ((await page.evaluate(() => __mk.escape.state.run.done)) & 4096) throw new Error('the watch read as it seems');
  await set(t); await shot('p4-clock', 500); await text(W('ui.clockGo'));
  await step(12);
  await shut();
  say('the drawers');
  await go(L.chest.x + 0.5, L.chest.z + 1, '🔍');
  await page.waitForTimeout(900);
  for (const id of ['door', 'cord', 'screen', 'shade', 'hole']) await tap(`[data-pic="${id}"]`);
  await shot('p4-drawers', 300);
  await page.waitForTimeout(900);
  for (const id of ['door', 'cord', 'screen', 'hole', 'shade']) await tap(`[data-pic="${id}"]`);
  await step(13);
  await shut();
  say('the window');
  const sash = async (id) => { await go(L.from[id].x - 0.5, L.from[id].z + (id === 'tin' ? 0.6 : 0.4), take(id)); await go(L.sash.x - 0.3, L.sash.z, W('ui.put')); };
  await go(L.sash.x - 0.2, L.sash.z - 0.2, W('ui.raise'));
  await shot('p4-raise', 900);
  await page.waitForTimeout(2200);
  for (const id of ['cushion', 'cup']) { await sash(id); await page.waitForTimeout(4200); }
  await sash('tin');
  await step(14);
  await shot('p4-sill', 2600);
  await page.waitForTimeout(1500);
  say('the empty chair');
  await go(L.from.cup.x - 0.5, L.from.cup.z + 0.4, take('cup'));
  await go(0.5, 48.6, W('ui.put'));
  await must('the cup is not served', () => __mk.escape.state.run.clue.served);
  await go(0.3, 49.4, W('ui.grab'));
  await page.waitForTimeout(400);
  await actWhen(W('ui.drop'));
  await must('not cleared', () => __mk.escape.state.run?.state === 'clear');
  await shot('p4-comes-in', 3800);
  await shot('p4-sits', 4200); await shot('p4-drinks', 2600);
  await wait(() => __mk.escape.splash === 'end', null, 30000);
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
    await page.goto(url + '?debug&weather=clear&escape=cheshire&room=court' + Date.now());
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
    step = 'six keys';
    for (let k = 0; k < 6; k++) {
      await page.locator('.esc-hud button', { hasText: '🗝️' }).first().click({ timeout: 5000 });
      await page.waitForFunction((b) => __mk.escape.state.run.done & b, 1 << k, { timeout: 8000 });
      if (k === 1) { await page.waitForFunction(() => __mk.escape.ui.scene.zone === 'table' && !document.querySelector('.ch-iris') && __mk.escape.ui.draft.smile2 && !__mk.escape.ui.scene.busy, null, { timeout: 50000 }); } else await page.waitForTimeout(900);
    }
    await part3({ page, W: (k) => words['escape.cheshire.' + k], shot, say: (s) => { step = s; console.log('  ', s); } });
    if (errors.length) throw new Error('page errors');
    ok = true;
    console.log('OK');
  } catch (e) {
    console.log('FAILED at', step, '-', e.message.split('\n')[0]);
    try { console.log(JSON.stringify(await page.evaluate(() => [__mk.pose(), __mk.action(), __mk.escape.ui.scene?.zone, __mk.escape.state.run, __mk.escape.ui.draft]))); await page.screenshot({ path: `${shotDir || '.'}/cheshire-p3-failed.png` }); } catch { /* the page is gone */ }
  }
  if (errors.length) console.log('errors:', [...new Set(errors)].slice(0, 5).join('\n'));
  await browser.close();
  process.exit(ok ? 0 : 1);
}
