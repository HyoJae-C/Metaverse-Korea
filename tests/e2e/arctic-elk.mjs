// End-to-end check: Rovaniemi's wild giant elk (game/arctic-elk.js). It leaves
// you alone while you are seated and for five seconds after; stand in its ring
// and it runs you down: the elves' hospital, lying still for 30 seconds, then
// back in the village, no money lost; run out of the ring and nothing happens.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/arctic-elk.mjs http://localhost:4173/ [screenshot dir]
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';
import { visitAt, OMEN, VISIT, GRACE, elkAt } from '../../src/core/arctic-elk.js';
const url = process.argv[2] || 'http://localhost:4173/', S = process.argv[3] || null;
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('ok', msg); };
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 960, height: 640 }, deviceScaleFactor: 1 });
await useFakeRealtime(ctx, 'arctic-elk');
const page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&weather=clear&room=e2eelk' + Math.random().toString(36).slice(2, 8));
await page.click('#next-btn');
await page.fill('#nickname', 'Tester');
await page.click('#start-btn', { timeout: 90000 });
await page.waitForSelector('#hud:not([hidden])', { timeout: 60000 });
if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
await page.addStyleTag({ content: '#notice-pin,.info-hint,#info-hint,#keys-panel{display:none!important}' });
const shot = async (name) => { if (S) await page.screenshot({ path: `${S}/${name}.jpg`, type: 'jpeg', quality: 88 }); };
const wait = (ms) => page.waitForTimeout(ms);
const T = () => page.evaluate(() => { const e = __mk.arctic._test.elk; return { cross: e.cross, lunge: !!e.lunge, fall: !!e.fall, heal: !!e.heal, up: !!e.elk, room: __mk.room().id, seated: !!__mk.arctic._test.seated }; });
// The village's clock for the elk alone, set to s seconds after it has broken out.
const visit = visitAt(Date.now()), clock = (s) => page.evaluate((at) => { const d = at - Date.now(); __mk.arctic._test.elk.now = () => Date.now() + d; }, visit.start + (OMEN + s) * 1000);
const spot = (s) => elkAt(visit.start + (OMEN + s) * 1000);

await page.evaluate(() => __mk.enter('modu-air-north'));
await page.waitForFunction(() => __mk.room().id === 'modu-air-north' && __mk.arctic.loaded, null, { timeout: 30000 });
await clock(VISIT + 30); // (none about yet)
await page.evaluate(() => __mk.arctic._test.game.enterInner(__mk.arctic.ARCTIC_STORE));
await page.waitForFunction(() => __mk.room().id === 'arctic-north-pole' && __mk.arctic._test.layout(), null, { timeout: 40000 });
await wait(GRACE * 1000 + 500);
const coins = await page.evaluate(() => __mk.coins());

// The steps in the woods: a warning, no elk to be seen yet.
await clock(-4);
await wait(1200);
assert((await T()).up && !(await page.evaluate(() => __mk.arctic._test.elk.elk.root.visible)), 'heavy steps first, the elk still in the woods');
await shot('elk-1-omen');

// Far from it nothing happens, though it is there.
await page.evaluate(() => __mk.place(0, 30));
let at = spot(8);
await clock(8);
await wait(1500);
let s = await T();
assert(s.up && s.cross === 0 && !s.lunge, 'far away: it minds nobody');
await page.evaluate(([x, z]) => { __mk.place(x + 9, z + 5); __mk.cam({ yaw: 0.9, pitch: 0.16, dist: 7 }); }, [at.x, at.z]);
await wait(300);
await shot('elk-2-trot');

// Seated right by it: left alone, and for GRACE seconds after getting up.
const stop = 14, P = spot(stop); // somewhere on its way
await page.evaluate(([x, z]) => { __mk.place(x, z); const g = __mk.arctic._test.game; g.sitDown({ x, z, ry: 0, stand: [x, z] }); }, [P.x + 2, P.z + 1]);
await clock(stop);
await wait(2600);
s = await T();
assert(s.seated && !s.fall && !s.lunge && s.cross === 0, 'sitting: it leaves me alone');
await page.evaluate(() => __mk.arctic._test.game.standUp());
await clock(stop);
await wait(1500);
s = await T();
assert(!s.fall && !s.lunge && s.cross === 0, 'just up: a few seconds of grace');

// After that, stay in its ring: it charges, and the hospital.
await wait(GRACE * 1000 - 1000);
await page.evaluate(([x, z]) => { __mk.place(x, z); }, [P.x + 1.5, P.z + 1]);
await clock(stop - 1);
await page.waitForFunction(() => __mk.arctic._test.elk.cross > 0.35, null, { timeout: 15000 });
await shot('elk-3-ring');
await page.waitForFunction(() => __mk.arctic._test.elk.lunge || __mk.arctic._test.elk.fall, null, { timeout: 15000 });
await shot('elk-4-charge');
await page.waitForFunction(() => __mk.arctic._test.elk.fall, null, { timeout: 15000 });
await shot('elk-5-hit');
await page.waitForFunction(() => __mk.arctic._test.room()?.kind === 'clinic' && __mk.arctic._test.seated, null, { timeout: 40000 });
await wait(2500);
await page.evaluate(() => __mk.cam({ yaw: 0.35, pitch: 0.42, dist: 5.5 }));
await wait(700);
await shot('elk-6-hospital');
s = await T();
assert(s.heal && s.seated && /치료|treated/.test(await page.textContent('.elk-heal')), 'in the elves\' hospital, in bed, with the seconds left');
await page.keyboard.down('ArrowUp'); await wait(700); await page.keyboard.up('ArrowUp');
await page.evaluate(() => __mk.arctic.exit());
await wait(900);
s = await T();
assert(s.seated && s.room === 'arctic-elfclinic', 'no getting up or leaving before it is done');
const left = await page.evaluate(() => { const e = __mk.arctic._test.elk; return (e.heal.until - e.now()) / 1000; });
assert(left > 5 && left < 30, `30 seconds in all (${left.toFixed(0)} left)`);
await page.evaluate(() => { const e = __mk.arctic._test.elk; e.heal.until = e.now() + 1500; });
await page.waitForFunction(() => !__mk.arctic._test.elk.heal, null, { timeout: 40000 });
await wait(1500);
s = await T();
assert(!s.heal && !s.seated && s.room === 'arctic-elfclinic' && !(await page.isVisible('.elk-heal')), 'all better: up beside the bed, still in the hospital');
await page.evaluate(() => __mk.arctic.exit());
await page.waitForFunction(() => __mk.room().id === 'arctic-north-pole', null, { timeout: 40000 });
await wait(800);
await page.evaluate(() => __mk.cam({ yaw: 0, pitch: 0.2, dist: 11 }));
await wait(600);
await shot('elk-7-back');
assert((await page.evaluate(() => __mk.coins())) === coins, 'it cost nothing');

// Its visit over: it is gone from the scene.
await clock(VISIT + 5);
await wait(500);
assert(!(await T()).up, 'back into the woods');
assert(!errors.length, `no page errors ${errors.join(' | ')}`);
await browser.close();
