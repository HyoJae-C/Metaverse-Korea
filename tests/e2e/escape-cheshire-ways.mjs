// End-to-end check of 「웃음이 남은 자리」: the ways out of the straight path.
// Hints to the last, giving up while small, the time running out while small,
// the master key through all of it, and the shop's own Exit.
//   node tests/e2e/escape-cheshire-ways.mjs http://localhost:4173/ [screenshot dir]
import { chromium } from 'playwright';
import { noServer } from './no-server.mjs';

const url = process.argv[2] || 'http://localhost:4173/', shotDir = process.argv[3] || null;
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: process.env.GPU ? ['--use-angle=d3d11'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1000, height: 700 }, locale: process.env.LOCALE || 'en-US' });
await noServer(page);
const errors = [], bad = [];
page.on('pageerror', (e) => errors.push(e.message));
const shot = async (name) => { if (shotDir) await page.screenshot({ path: `${shotDir}/cheshire-w-${name}.png` }); };
const check = (what, good, more = '') => { console.log(good ? 'ok  ' : 'BAD ', what, good ? '' : more); if (!good) bad.push(what); };
const wait = (f, arg = null, ms = 15000) => page.waitForFunction(f, arg, { timeout: ms }).then(() => true, () => false);
let step = 'start', L = null;
const S = () => page.evaluate(() => { const b = __mk.escape.ui.scene; return { ...b.S, zone: b.zone, busy: b.busy, catOn: b.catOn }; });
const act = async (text) => { await page.waitForFunction((e) => (__mk.action() || '').includes(e), text, { timeout: 20000 }); await page.evaluate(() => __mk.act()); };
const mine = () => wait(() => __mk.look().model !== 'dress-teahouse' && !(__mk.look().dye || '').startsWith('team-'), null, 6000);
async function begin() {
  await page.evaluate(([x, z]) => __mk.place(x, z), [L.desk.x - 2.4, L.desk.z]);
  await act('🗝️');
  await page.click('.esc-panel .primary', { timeout: 15000 });
  await page.waitForSelector('.esc-team', { timeout: 10000 });
  await page.click('.esc-panel .sheet-x');
  await page.evaluate(([x, z]) => __mk.place(x, z), [0, L.walls[0] + 1.4]);
  await act('🚪');
  await page.waitForSelector('.esc-hud:not([hidden])', { timeout: 10000 });
  await page.waitForFunction(() => !document.querySelector('.esc-splash'), null, { timeout: 12000 });
  await page.waitForTimeout(2200);
  await page.evaluate(() => document.querySelector('.esc-brief')?.click());
}
const hud = (icon) => page.locator('.esc-hud button', { hasText: icon }).first().click({ timeout: 5000 });
const key = async () => { const d = await page.evaluate(() => __mk.escape.state.run.done); await hud('🗝️'); return wait((b) => __mk.escape.state.run.done !== b || __mk.escape.state.run.state === 'clear', d, 8000); };
const toTable = async () => { await key(); await key(); return wait(() => __mk.escape.ui.scene.zone === 'table' && !document.querySelector('.ch-iris'), null, 20000); };
try {
  await page.goto(url + '?debug&weather=clear&escape=cheshire&room=ways' + Date.now());
  await page.click('#next-btn', { timeout: 120000 });
  await page.fill('#nickname', 'Guest');
  await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0));
  await page.waitForFunction(() => window.__mk?.escape?.loaded && !!__mk.escape.layout && !!__mk.escape.ui, null, { timeout: 180000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  L = await page.evaluate(() => JSON.parse(JSON.stringify(__mk.escape.layout)));

  step = 'hints';
  await begin();
  for (let k = 0; k < 2; k++) {
    await hud('💡');
    const n = await page.locator('.esc-panel .esc-lobby').count();
    check(`hint ${k}: something to pick`, n > 0);
    if (n) await page.locator('.esc-panel .esc-lobby').last().click();
    for (let i = 0; i < 3; i++) { await page.locator('.esc-panel .primary').first().click({ timeout: 5000 }); await page.waitForTimeout(350); }
    const text = await page.locator('.esc-panel').innerText();
    console.log('   ', JSON.stringify(text));
    check(`hint ${k}: in words`, text.length > 60 && !/escape\.|undefined|NaN|\[object/.test(text), text);
    await shot('hint' + k);
    await page.click('.esc-panel .sheet-x');
    check(`master key ${k}`, await key());
    await page.waitForTimeout(1500);
  }
  step = 'the last hint, on the table';
  console.log('   after two keys:', JSON.stringify(await S()));
  check('at the table after two keys', await wait(() => __mk.escape.ui.scene.zone === 'table' && !document.querySelector('.ch-iris'), null, 20000), JSON.stringify(await S()));
  await wait(() => !__mk.escape.ui.scene.busy, null, 30000);
  await shot('table');

  step = 'giving up while small';
  await hud('🏳️');
  await page.locator('.esc-panel button', { hasText: '🏳️' }).first().click();
  await page.waitForTimeout(2500);
  await shot('gave-up');
  const p1 = await page.evaluate(() => __mk.pose());
  check('gave up: back in the hall', p1[2] > L.walls[0], JSON.stringify(p1));
  check('gave up: my own clothes', await mine());
  check('gave up: no clock left', await page.evaluate(() => document.querySelector('.esc-hud').hidden));

  step = 'the time runs out while small';
  await begin();
  const s0 = await S();
  check('a new game is set back', s0.zone === 'tea' && s0.bowl === 'cracked' && !s0.prop, JSON.stringify(s0));
  check('at the table again', await toTable(), JSON.stringify(await S()));
  await page.evaluate(() => { const now = Date.now.bind(Date); Date.now = () => now() + 71 * 60000; });
  check('time over is shown', await wait(() => !!document.querySelector('.esc-splash.fail'), null, 20000));
  await page.waitForTimeout(900);
  await shot('time-over');
  await page.locator('.esc-splash button').click({ timeout: 5000 }).catch(() => check('time over: its button', false));
  await page.waitForTimeout(2000);
  await shot('after-time');
  const p2 = await page.evaluate(() => __mk.pose());
  check('time over: back in the hall', p2[2] > L.walls[0], JSON.stringify(p2));
  check('time over: my own clothes', await mine());

  step = 'the master key to the end';
  await begin();
  check('table', await toTable(), JSON.stringify(await S()));
  await wait(() => !__mk.escape.ui.scene.busy, null, 30000);
  for (let n = 3; n <= 16; n++) { check('key ' + n, await key(), JSON.stringify(await S())); await page.waitForTimeout(n > 5 ? 2600 : 700); }
  check('cleared by the key', await wait(() => __mk.escape.state.run?.state === 'clear', null, 8000));
  await page.waitForTimeout(4000);
  await shot('key-end');
  check('the ending comes', await wait(() => !!document.querySelector('.esc-splash.end'), null, 35000), JSON.stringify(await S()));
  await page.locator('.esc-splash button').click({ timeout: 5000 });
  await page.waitForTimeout(1500);
  check('key: my own clothes', await mine());

  step = 'out by the shop’s Exit while small';
  await begin();
  check('table once more', await toTable(), JSON.stringify(await S()));
  await wait(() => !__mk.escape.ui.scene.busy, null, 30000);
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /🚪/.test(b.textContent) && b.offsetParent && b.getBoundingClientRect().top < 80)?.click());
  await page.waitForTimeout(700);
  await shot('exit-asked');
  check('the Exit asks first', await page.locator('.esc-panel button', { hasText: '🏳️' }).count() > 0);
  if (await page.locator('.esc-panel button', { hasText: '🏳️' }).count()) await page.locator('.esc-panel button', { hasText: '🏳️' }).first().click();
  await page.waitForTimeout(2500);
  await shot('exit');
  check('exit: my own clothes', await mine());
  check('nothing of the game left on the screen', await page.evaluate(() => !document.querySelector('.ch-iris, .ch-cap, .esc-splash')));
} catch (e) {
  bad.push(step); console.log('FAILED at', step, '-', e.message.split('\n')[0]);
  await shot('failed');
}
if (errors.length) console.log('errors:', [...new Set(errors)].slice(0, 5).join('\n'));
console.log(bad.length || errors.length ? 'FAILED ' + bad.join(' | ') : 'OK');
await browser.close();
process.exit(bad.length || errors.length ? 1 : 0);
