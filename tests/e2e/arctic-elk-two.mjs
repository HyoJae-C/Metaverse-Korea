// Two friends in Rovaniemi: the giant elk charges at one of them, and the
// other sees it charge, the friend go down and the elves fetch them (Yozi 12-24 "왜 달려드는 게 안 보여?").
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/arctic-elk-two.mjs [http://localhost:4173/] [shots dir]
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';
import { visitAt, elkAt, OMEN, VISIT } from '../../src/core/arctic-elk.js';
const url = process.argv[2] || 'http://localhost:4173/', S = process.argv[3], ROOM = 'e2eet' + Math.random().toString(36).slice(2, 8), errors = [];
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('ok', msg); };
const browsers = [];
async function join(name) {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  browsers.push(browser);
  const ctx = await browser.newContext({ viewport: { width: 640, height: 440 } });
  await ctx.addInitScript(() => localStorage.setItem('mk.arcticcircle', String(Date.now()))); // (the certificate shown before: an open window keeps the elk off)
  await useFakeRealtime(ctx, name);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  await page.goto(url + '?debug&weather=clear&room=' + ROOM);
  await page.click('#next-btn'); await page.fill('#nickname', name);
  await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0));
  await page.waitForSelector('#hud:not([hidden])', { timeout: 90000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  await page.addStyleTag({ content: '#notice-pin,.info-hint,#info-hint,#keys-panel,#toast{display:none!important}' });
  await page.evaluate(() => __mk.enter('modu-air-north'));
  await page.waitForFunction(() => __mk.room().id === 'modu-air-north' && __mk.arctic.loaded, null, { timeout: 30000 });
  await page.evaluate(() => { __mk.arctic._test.elk.now = () => 0; __mk.arctic._test.game.enterInner(__mk.arctic.ARCTIC_STORE); });
  await page.waitForFunction(() => __mk.room().id === 'arctic-north-pole' && __mk.arctic._test.layout(), null, { timeout: 60000 });
  return page;
}
const [a, b] = await Promise.all([join('Mina'), join('Jun')]);
const visit = visitAt(Date.now()), s = 14, P = elkAt(visit.start + (OMEN + s) * 1000);
// Mina stands in its way; Jun looks on from well outside the ring.
await a.evaluate(([x, z]) => __mk.place(x + 1.5, z + 1), [P.x, P.z]);
await b.evaluate(([x, z]) => { __mk.place(x + 2, z + 11); __mk.cam({ yaw: 0, pitch: 0.2, dist: 6 }); }, [P.x, P.z]);
await b.waitForFunction(() => __mk.arctic._test.game.peopleHere().length === 1, null, { timeout: 30000 });
await a.waitForTimeout(5500);
await b.evaluate(() => { // Jun's screen, frame by frame: how near the elk came to Mina, and was it a charge at her
  const e = __mk.arctic._test.elk; window.__saw = { eks: [], charge: 0, near: 99, fell: 0 };
  setInterval(() => { const o = __mk.arctic._test.game.peopleHere()[0]; if (o && __saw.eks.at(-1)?.[0] !== o.ek) __saw.eks.push([o.ek, !!e.lunge, !!e.back, Math.round(Math.hypot(e.elk?.root.position.x - o.x, e.elk?.root.position.z - o.z))]); if (e.lunge?.at) { __saw.charge = 1; if (o) __saw.near = Math.min(__saw.near, Math.hypot(e.elk.root.position.x - o.x, e.elk.root.position.z - o.z)); } if (o?.root.position.y > 0.2) __saw.fell = 1; }, 30);
});
// (Its clock stands still: two software-drawn pages are too slow to share a passing elk.)
for (const p of [a, b]) await p.evaluate((ms) => { __mk.arctic._test.elk.now = () => ms; }, visit.start + (OMEN + s) * 1000);
await b.waitForFunction(() => window.__saw.charge, null, { timeout: 25000 }).catch(() => {});
if (S) await b.screenshot({ path: `${S}/elk-two.jpg`, type: 'jpeg', quality: 88 });
for (const [q, who] of [[a, 'me'], [b, 'friend']]) q.waitForFunction(() => { const t = __mk.arctic._test, r = [...t.rescue._shows.values()][0]; return r && r.t > 4.4; }, null, { timeout: 40000, polling: 30 }).then(async () => { if (S) await q.screenshot({ path: `${S}/rescue-${who}.jpg`, type: 'jpeg', quality: 88 }); }).catch(() => {});
await b.evaluate(() => { window.__sled = 0; window.__acts = []; setInterval(() => { const o = __mk.arctic._test.game.peopleHere()[0], q = [...__mk.arctic._test.rescue._shows.values()][0]; if (o && q) __acts.push([+q.t.toFixed(1), o.st?.ac]); const r = [...__mk.arctic._test.rescue._shows.values()][0]; if (r?.t > 3.9 && r.root.parent === r.scene && Math.hypot(r.root.position.x - r.T.g.position.x, r.root.position.z - r.T.g.position.z) < 0.6) __sled++; }, 30); });
await a.waitForFunction(() => __mk.arctic._test.room()?.kind === 'clinic', null, { timeout: 40000 });
await b.waitForFunction(() => window.__sled > 0, null, { timeout: 30000 }).catch(() => {});
const saw = await b.evaluate(() => window.__saw);
assert(saw.charge && saw.near < 3, `Jun sees it charge at Mina (${JSON.stringify(saw)})`);
assert(saw.fell, 'and Mina thrown down');
assert(await b.evaluate(() => window.__sled) > 0, 'and carried off on the elves\' sled');
assert(await b.evaluate(() => { const e = __mk.arctic._test.elk; return !e.fall && !e.heal && __mk.room().id === 'arctic-north-pole'; }), 'Jun is not hurt');
const acts = await b.evaluate(() => window.__acts);
assert(acts.some(([, x]) => x === 'lie') && acts.filter(([t]) => t > 4.8).every(([, x]) => x === 'lie'), `lying on the sled, not sitting (${JSON.stringify(acts.filter(([t]) => t > 3.4))})`);
// Jun is hit next, while Mina is still in bed: a bed of his own, on both screens.
await b.evaluate(() => { const e = __mk.arctic._test.elk; e.heal = { until: e.now() + 30000, bed: null, at: Date.now(), line: 0, next: 0 }; __mk.arctic._test.game.enterInner(__mk.arctic.VILLAGE_ROOMS.clinic); });
await b.waitForFunction(() => __mk.arctic._test.room()?.kind === 'clinic' && __mk.arctic._test.elk.heal?.bed != null && __mk.arctic._test.game.peopleHere().length, null, { timeout: 40000 });
await b.waitForTimeout(3000);
const beds = () => Promise.all([a, b].map((p) => p.evaluate(() => { const o = __mk.arctic._test.game.peopleHere()[0], me = __mk.arctic._test.game.me.root.position; return { bed: __mk.arctic._test.elk.heal?.bed, apart: o ? Math.hypot(o.x - me.x, o.z - me.z) : 0 }; })));
let q = await beds();
assert(q[0].bed === 0 && q[1].bed === 1 && q.every((x) => x.apart > 1.5), `a bed each (${JSON.stringify(q)})`);
// Both in one bed (two sleds at once): the later one moves over.
await b.evaluate(() => { const e = __mk.arctic._test.elk; e.heal.bed = 0; __mk.arctic._test.game.resend?.(); });
await b.waitForTimeout(2500); q = await beds();
assert(q[0].bed === 0 && q[1].bed === 1 && q.every((x) => x.apart > 1.5), `out of a shared bed goes the later one (${JSON.stringify(q)})`);
await b.evaluate(() => __mk.cam({ yaw: 0.5, pitch: 0.55, dist: 8 })); await b.waitForTimeout(700);
if (S) await b.screenshot({ path: `${S}/elk-beds.jpg`, type: 'jpeg', quality: 88 });
await b.evaluate((d) => { __mk.arctic._test.elk.now = () => Date.now() + d; }, visit.start + (OMEN + VISIT + 5) * 1000 - Date.now());
assert(!errors.length, `no page errors ${errors.join(' | ')}`);
await Promise.all(browsers.map((x) => x.close()));
