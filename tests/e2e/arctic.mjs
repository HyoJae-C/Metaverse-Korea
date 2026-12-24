// End-to-end check: the Rovaniemi special. MODU AIR's desk at Gimpo: buy
// the round-trip ticket (the boarding pass), board at gate N1, the
// flight, Santa Claus Village: fish at a hole (the Lapland book and
// bucket), sell at the elf grandpa's stall, the map says not in Seoul, the Igloo Café and back, Santa's house, and the flight
// home (the bucket comes along, for a home fish tank).
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/arctic.mjs http://localhost:4173/ [screenshot dir]
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';
const url = process.argv[2] || 'http://localhost:4173/';
const S = process.argv[3] || null;
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('ok', msg); };
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 960, height: 640 }, deviceScaleFactor: 1 });
await useFakeRealtime(ctx, 'arctic');
const page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&weather=clear&room=e2earc' + Math.random().toString(36).slice(2, 8));
await page.click('#next-btn');
await page.fill('#nickname', 'Tester');
await page.click('#start-btn', { timeout: 90000 });
await page.waitForSelector('#hud:not([hidden])', { timeout: 60000 });
if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
await page.addStyleTag({ content: '#notice-pin,.info-hint,#info-hint,#keys-panel{display:none!important}' });
const shot = async (name) => { if (S) await page.screenshot({ path: `${S}/${name}.png` }); };
const wait = (ms) => page.waitForTimeout(ms);
const room = () => page.evaluate(() => __mk.room().id);
const label = () => page.evaluate(() => __mk.action());

// Gimpo: the desk's door by the terminal.
await page.evaluate(() => __mk.goto(-5608.9 + 0.709 * 8, -579.2 - 0.705 * 8, 0));
await wait(3500);
await page.evaluate(() => __mk.cam({ yaw: 0.4, pitch: 0.3, dist: 22 }));
await wait(1200);
await shot('1-gimpo-door');

await page.evaluate(() => __mk.enter('modu-air-north'));
await page.waitForFunction(() => __mk.room().id === 'modu-air-north', null, { timeout: 30000 });
await page.waitForFunction(() => __mk.arctic.loaded, null, { timeout: 20000 });
const START = 300000;
await page.evaluate((n) => __mk.coins(n), START);
await page.evaluate(() => __mk.place(-3, -2.4));
await wait(600);
assert(/round-trip ticket/i.test(await label() || ''), `at the counter: ${await label()}`);
await page.evaluate(() => __mk.cam({ yaw: 0.2, pitch: 0.35, dist: 8 }));
await wait(500);
await shot('2-desk');
await page.evaluate(() => __mk.act());
await wait(300);
assert((await page.evaluate(() => __mk.coins())) === START - 150000, "the ticket cost ₩150,000");
// ② Security, ③ passport control: each door stays shut until its step is done.
const X = () => page.evaluate(() => __mk.arctic._test.border.cleared());
await page.evaluate(() => { __mk.place(3.4, 1.2); __mk.cam({ yaw: -Math.PI / 2 - 0.35, pitch: 0.3, dist: 8 }); });
await wait(600);
assert(/security/i.test(await label() || '') && !(await X()), `at security: ${await label()}`);
await page.evaluate(() => __mk.act());
await wait(1700);
await shot('2b-security');
await page.waitForFunction(() => !__mk.arctic._test.border.scanning, null, { timeout: 20000 });
await page.evaluate(() => __mk.place(8.2, 1.2));
await wait(700);
assert(/passport/i.test(await label() || ''), `at passport control: ${await label()}`);
await shot('2c-passport');
await page.evaluate(() => __mk.act());
await wait(1900);
assert((await X()) && (await page.locator('.arb-stamp').count()) === 0, 'through passport control: Gimpo stamps nothing');
await shot('2d-passed');
await page.evaluate(() => __mk.place(12, 1.2));
await wait(700);
await shot('2e-gate');
assert(/Board/i.test(await label() || ''), `at gate N1: ${await label()}`);
await page.evaluate(() => __mk.act());
// The cabin (two friends in it: tests/e2e/arctic-cabin.mjs), then straight there.
await page.waitForFunction(() => __mk.room().id === 'arctic-cabin-out' && __mk.arctic._test.seated, null, { timeout: 30000 });
await shot('3-cabin');
await page.evaluate(() => __mk.arctic._test.flight.land());
await wait(1500);
await shot('3-flight');
await page.waitForFunction(() => __mk.room().id === 'arctic-north-pole', null, { timeout: 30000 });
await wait(4000);
// Not out of the airport before the stamp: the front door's barrier is shut.
const shut = () => page.evaluate(() => __mk.arctic._test.layout().airport.doors.every((d) => !d.open));
assert(await shut(), "the airport's doors wait for the Finnish stamp");
// Rovaniemi's airport: the Finnish stamp at the border desk.
await page.evaluate(() => { const d = __mk.arctic._test.layout().airport.desk; __mk.place(d.x, d.z); });
await wait(600);
assert(/Finnish stamp/i.test(await label() || ''), `at the border desk: ${await label()}`);
await page.evaluate(() => __mk.act());
// The elf asks for the passport and two things; the doors stay shut until the stamp.
const answer = async (i = 0) => { await page.locator('.arc-panel.entry .row button').nth(i).click(); await wait(200); };
await answer();
assert(await page.locator('.arc-panel.entry .row button').count() === 3, 'the border elf asks why you came');
await shot('4-entry');
await answer(1); await answer(2);
assert(await shut(), 'still shut before the stamp');
await answer();
await wait(1500);
assert(await page.locator('.arc-panel.entry').count() === 0, 'the talk is over');
assert(await page.locator('.arb-stamp.fin').count() === 1 && !(await shut()), 'the Finnish stamp is in the passport, the doors open');
await page.evaluate(() => { document.querySelector('.arb-pass h3 button').click(); document.getElementById('passport-btn').click(); });
await wait(300);
assert(await page.locator('.arb-stamp').count() === 1, 'the same passport opens from Notes');
await shot('4-arrival');
await page.evaluate(() => document.querySelector('.arb-pass h3 button').click());
await page.evaluate(() => { __mk.place(0, 22); __mk.cam({ yaw: 0, pitch: 0.35, dist: 40 }); });
await wait(800);
await shot('5-overview');

// The elf grandpa answers when talked to (a word bubble; it used to throw).
await page.evaluate(() => { const g = __mk.arctic._test.layout().grandpa; __mk.place(g.x + Math.sin(g.ry) * 1.2, g.z + Math.cos(g.ry) * 1.2); });
await wait(500);
await page.evaluate(() => { const i = (__mk.choices() || []).findIndex((l) => /Talk/.test(l)); if (i >= 0) __mk.pick(i); else __mk.act(); });
await wait(300);
assert(await page.locator('.npc-say').count() > 0, 'the elf grandpa talks back');

// Fishing at a hole.
const h = await page.evaluate(() => { const o = __mk.arctic._test.layout().holes[0]; return { x: o.x + 1, z: o.z }; });
await page.evaluate(({ x, z }) => __mk.place(x, z), h);
await wait(500);
assert(/Ice fishing/i.test(await label() || ''), `at a hole: ${await label()}`);
await page.evaluate(() => __mk.act());
await wait(300);
assert(await page.evaluate(() => __mk.arctic.fishing), 'fishing');
// The Han River's own panel: cast, hook, two reel buttons.
await page.evaluate(() => { const g = __mk.arctic._test.game, was = g.fishLanded; g.fishLanded = (f, auto) => { window.__landed = [f.id, f.rarity, auto].join(' '); was(f, auto); }; });
await page.click('.fish-panel:not([hidden]) .order-actions .primary');
await wait(1800);
await shot('6-line-in');
await page.evaluate(() => { const u = __mk.arctic._test.ice; clearTimeout(u.timer); u.bite(u.root.querySelector('.fish-water'), u.root.querySelector('.fish-hook')); u.fish = { ...__mk.arctic.fishById('fi-char'), sure: true }; });
await page.evaluate(() => document.querySelector('.fish-panel:not([hidden]) .fish-hook').click());
assert(await page.locator('.fish-panel:not([hidden]) .fish-reel').count() === 2, 'two reel buttons, as at the Han River');
await page.evaluate(() => { for (let i = 0; i < 24; i++) document.querySelector('.fish-panel:not([hidden]) .fish-reel')?.onpointerdown(new Event('x', { cancelable: true })); });
await wait(600);
assert(/1 \/ 5/.test(await page.textContent('.fish-pop')), 'landed: the stamp goes in the Rovaniemi Book');
assert(await page.evaluate(() => document.querySelector('.fish-card .fish-big').offsetWidth === 76 && document.querySelector('.bubble.trophy.tier-5 .fish-stamp-sprite')?.offsetWidth === 120), 'the catch shows by its stars, as big as at the Han River'); // (Yozi 12-24: a ★1 was huge)
await page.evaluate(() => document.querySelector('.fish-pop')?.click());
assert(await page.evaluate(() => __mk.arctic.book.has('fi-char')), 'the Arctic char is in the book');
assert(await page.evaluate(() => __mk.arctic.bucket.items.includes('fi-char')), 'and in the bucket');
const landed = await page.evaluate(() => window.__landed);
assert(landed === 'fi-char 5 false', `told as landed, by hand (XP and the week's titles, as at the Han River): ${landed}`); // (no server with ?debug)
await page.evaluate(() => __mk.arctic._test.ice.close());
assert(!(await page.evaluate(() => JSON.stringify(__mk.bagItems?.() || '').includes('fi-'))), 'nothing from Lapland in the fish bag');

// The stall: sell the bucket at 1.25x.
await page.evaluate(() => document.querySelector('.arc-panel .x')?.click());
await page.evaluate(() => { const q = __mk.arctic._test.layout().stallSpot; __mk.place(q.x, q.z); });
await wait(500);
assert(/fish shop/i.test(await label() || ''), `at the stall: ${await label()}`);
await page.evaluate(() => { for (const id of ['fi-perch', 'fi-perch', 'fi-perch', 'fi-pike']) __mk.arctic.bucket.add(id); __mk.act(); });
await page.evaluate(() => __mk.cam({ yaw: 0.3, pitch: 0.25, dist: 7 }));
await wait(500);
await shot('7-stall');
// One fish, then the rest of a kind; the others stay in the bucket.
const held = () => page.evaluate(() => [__mk.arctic.bucket.count('fi-perch'), __mk.arctic.bucket.size, __mk.coins()]);
const h0 = await held(), perch = page.locator('.arc-card', { hasText: 'European perch' });
await perch.locator('.row.one button').first().click();
const h1 = await held();
assert(h1[0] === h0[0] - 1 && h1[1] === h0[1] - 1 && h1[2] === h0[2] + 170, `sold one perch for 170: ${h1}`);
await perch.locator('.row.one button').nth(1).click();
const h2 = await held();
assert(h2[0] === 0 && h2[1] === h1[1] - h1[0] && h2[2] === h1[2] + 170 * h1[0] && await perch.locator('.row.one').count() === 0, `then the rest of them: ${h2}`);
const c0 = await page.evaluate(() => __mk.coins()), v0 = await page.evaluate(() => __mk.arctic.bucket.value);
assert(v0 >= 250000, `the bucket is worth ${v0} (the Arctic char ₩250,000 = 1.25x a Seoul ★5, and whatever the hole gave)`);
await page.locator('.arc-panel .row button', { hasText: 'Sell my bucket' }).click();
assert((await page.evaluate(() => __mk.coins())) - c0 === v0, `the bucket sold for ₩${v0}`);
await page.evaluate(() => document.querySelector('.arc-panel .x')?.click());

// The Igloo Café and back.
await page.evaluate(() => { const d = __mk.arctic._test.layout().iglooDoor; __mk.place(d.x, d.z); });
await wait(500);
assert(/Igloo/i.test(await label() || ''), `at the igloo: ${await label()}`);
await page.evaluate(() => { __mk.cam({ yaw: -Math.PI / 2 + 0.5, pitch: 0.3, dist: 12 }); });
await wait(500);
await shot('8-igloo-outside');
await page.evaluate(() => __mk.act());
await page.waitForFunction(() => __mk.room().id === 'arctic-igloo-cafe', null, { timeout: 20000 });
await wait(1500);
await page.evaluate(() => __mk.cam({ yaw: 0, pitch: 0.35, dist: 9 }));
await wait(500);
await shot('9-igloo-cafe');

// Santa's office (north of the square).
{ await page.evaluate(() => __mk.place(0, 4.6)); await wait(400); await page.evaluate(() => __mk.act()); await wait(1500); }
assert((await room()) === 'arctic-north-pole', 'back out on the ice');
for (const [k, id, re, act] of [['office', 'arctic-santaoffice', /office/i, 'note|book'], ['post', 'arctic-santapost', /post office/i, 'letter'], ['gift', 'arctic-souvenir', /souvenir/i, 'Souvenir']]) {
  await page.evaluate((n) => { const q = __mk.arctic._test.layout()[n + 'Door']; __mk.place(q.x, q.z - 1); }, k);
  await wait(500);
  assert(re.test(await label() || ''), `at the ${k}'s door: ${await label()}`);
  await page.evaluate(() => __mk.act());
  await page.waitForFunction((r) => __mk.room().id === r, id, { timeout: 20000 });
  await wait(900);
  const at = await page.evaluate(() => { const V = __mk.arctic._test.room(); return V.note || V.letters || V.counter; });
  await page.evaluate((q) => __mk.place(q.x + (q.x < -4 && q.z > 0 ? 1 : 0), q.z), at);
  await wait(400);
  assert(new RegExp(act, 'i').test((await page.evaluate(() => [__mk.action(), ...(__mk.choices() || [])].join(' ')))), `in the ${k}: something to do`);
  await page.evaluate(() => __mk.arctic.exit());
  await page.waitForFunction(() => __mk.room().id === 'arctic-north-pole', null, { timeout: 20000 });
  await wait(600);
}
await page.evaluate(() => __mk.place(0, -14));
await page.evaluate(() => __mk.cam({ yaw: 0.2, pitch: 0.25, dist: 12 }));
await wait(600);
await shot('11-santa-house-outside');

// The elves' gift wrapping: a part-time shift (this browser's keeper: no server here).
await page.evaluate(() => { const w = __mk.arctic._test.layout().wrapSpot; __mk.place(w.x, w.z); });
await wait(500);
assert(/Gift wrapping/i.test(await label() || ''), `at the elves' table: ${await label()}`);
await page.evaluate(() => { __mk.act(); __mk.cam({ yaw: 0, pitch: 0.3, dist: 9 }); });
await page.evaluate(() => __mk.arctic._test.startWrap());
await page.waitForFunction(() => __mk.arctic._test.state.wrap?.run && document.querySelector('.arc-m3')?.childElementCount, null, { timeout: 15000 });
await shot('12-wrap');
await page.evaluate(() => __mk.arctic._test.finishWrap({ pts: 0, moves: 0, stage: 1 })); // (the round itself and its pay: the match-3's own tests)
await page.waitForFunction(() => !__mk.arctic._test.state.wrap, null, { timeout: 15000 });
assert(true, 'a wrapping shift starts and ends');

// The map: the village's own (Yozi 12-23).
await page.evaluate(() => document.querySelector('#map-btn').click());
await wait(400);
assert(await page.locator('.arc-panel.map canvas').count() === 1, "the map button opens Rovaniemi's own map");

// 15만원 worth of things to do: the Arctic Circle certificate, a postcard, the reindeer sleigh.
await page.evaluate(() => document.querySelector('.arc-panel .x')?.click());
await page.evaluate(() => { localStorage.removeItem('mk.arcticcircle'); __mk.place(0, 8); });
await wait(400);
await page.evaluate(() => __mk.place(0, 16));
await page.waitForSelector('.arc-cert', { timeout: 3000 });
assert(/crossed the Arctic Circle/.test(await page.evaluate(() => document.querySelector('.arc-cert').innerText)), 'crossing the line hands over the certificate');
await shot('13-certificate');
await page.evaluate(() => document.querySelector('.arc-cert button').click());
await page.evaluate(() => { const o = __mk.arctic._test.layout().post; __mk.place(o.x + 3.4, o.z + o.d / 2 + 1.8); });
await wait(500);
const pick = (re) => page.evaluate((src) => { const r = new RegExp(src); const i = (__mk.choices() || []).findIndex((l) => r.test(l)); if (i >= 0) __mk.pick(i); else __mk.act(); }, re);
await pick('postcard');
await page.waitForSelector('.arc-card-img');
await page.evaluate(() => { const t = document.querySelector('.arc-panel textarea'); t.value = 'Merry Christmas from Lapland!'; t.dispatchEvent(new Event('input')); });
await page.waitForFunction(() => { const c = document.querySelector('.arc-card-img').getContext('2d').getImageData(900, 60, 1, 1).data; return c[0] !== 0x16; }, null, { timeout: 10000 }); // the painting is in
await shot('14-postcard');
if (S) (await import('node:fs')).writeFileSync(`${S}/14-card.jpg`, Buffer.from((await page.evaluate(() => document.querySelector('.arc-card-img').toDataURL('image/jpeg', 0.9))).split(',')[1], 'base64'));
await page.evaluate(() => document.querySelector('.arc-panel .x')?.click());
await page.evaluate(() => { const T = __mk.arctic._test.layout().track; __mk.place(T.x - T.rx - 1.5, T.z - T.rz + 0.4); });
await wait(500);
await pick('sleigh');
await page.waitForFunction(() => __mk.arctic._test.seated?.sleigh, null, { timeout: 100000 }); // it comes round to the stop first: a lap is 35 s, longer on a slow screen
const r0 = await page.evaluate(() => [__mk.arctic._test.seated?.sleigh, __mk.me()]);
await page.waitForFunction(([x, z]) => Math.hypot(__mk.me()[0] - x, __mk.me()[1] - z) > 2, r0[1], { timeout: 15000 }).catch(() => {}); // (a slow screen moves it slowly)
const r1 = await page.evaluate(() => __mk.me());
assert(r0[0] === true, 'sitting in the sleigh');
assert(Math.hypot(r1[0] - r0[1][0], r1[1] - r0[1][1]) > 2, `the sleigh carries you round (${JSON.stringify([r0[1], r1])})`);
await page.evaluate(() => __mk.cam({ yaw: 0.6, pitch: 0.3, dist: 9 }));
await wait(300);
await shot('15-sleigh');
await page.evaluate(() => __mk.act()); // stand up

// The souvenir shop: Rovaniemi-only things to wear, for good.
await page.evaluate(() => { const q = __mk.arctic._test.layout().giftDoor; __mk.place(q.x, q.z - 1); });
await wait(500);
await page.evaluate(() => __mk.act());
await page.waitForFunction(() => __mk.room().id === 'arctic-souvenir', null, { timeout: 20000 });
await wait(800);
await page.evaluate(() => { const q = __mk.arctic._test.room().counter; __mk.place(q.x, q.z); });
await wait(400);
await pick('Souvenir');
await page.waitForSelector('.arc-card.buy');
const cs = await page.evaluate(() => __mk.coins());
await page.evaluate(() => document.querySelector('.arc-card.buy button').click());
await wait(600);
await page.evaluate(() => document.querySelector('.spend-ask-btns .primary')?.click());
await wait(600);
assert(cs - (await page.evaluate(() => __mk.coins())) === 30000, 'the elf hat cost ₩30,000');
{ // trying one on: on you only until you put it back (Yozi 12-25)
  const worn = () => page.evaluate(() => { const g = __mk.arctic._test.game; return [g.worn().neck, g.look().neck, document.getElementById('revert-look').hidden]; });
  const own = await worn();
  await page.evaluate(() => [...document.querySelectorAll('.arc-card')].pop().querySelectorAll('button')[1]?.click());
  const on = await worn();
  await page.evaluate(() => document.getElementById('revert-look').click());
  await wait(400);
  const off = await worn();
  assert(on[0] === 'scarf-lapland' && on[1] === own[1] && !on[2] && off[0] === own[0] && off[2], `a scarf tried on and put back: ${JSON.stringify([own, on, off])}`);
}
await shot('16-souvenirs');
await page.evaluate(() => document.querySelector('.arc-panel .x')?.click());

// Home: by the plane's stairs; the bucket comes home with you (for a fish tank, or to sell next time).
await page.evaluate(() => { __mk.arctic.bucket.add('fi-perch'); __mk.arctic.exit(); });
await page.waitForFunction(() => __mk.room().id === 'arctic-north-pole', null, { timeout: 20000 });
await wait(600);
await page.evaluate(() => { const q = __mk.arctic._test.layout().airport.stairs; __mk.place(q.x, q.z - 1.4); });
await wait(500);
assert(/Fly back/i.test(await label() || ''), `by the plane: ${await label()}`);
const c1 = await page.evaluate(() => __mk.coins());
await page.evaluate(() => __mk.act());
await wait(300);
assert(/1 fish in your bucket/.test(await page.textContent('.arc-panel')) && await room() === 'arctic-north-pole', 'told first that the fish left do not sell in Seoul');
await shot('16b-ask-home');
await page.locator('.arc-panel .row button', { hasText: 'Fly back' }).click();
await page.waitForFunction(() => __mk.room().id === 'arctic-cabin-home', null, { timeout: 20000 });
await wait(1500);
await page.evaluate(() => __mk.arctic._test.flight.land());
await page.waitForFunction(() => __mk.room().id === 'modu-air-north', null, { timeout: 20000 });
assert((await page.evaluate(() => __mk.coins())) === c1 && (await page.evaluate(() => __mk.arctic.bucket.count('fi-perch'))) >= 1, 'nothing sold on the way: the perch is still in the bucket');
await page.waitForFunction(() => !__mk.arctic._test.hasTicket(), null, { timeout: 15000 }).catch(() => {}); // (spent as you step off, after the landing)
assert(!(await page.evaluate(() => __mk.arctic._test.hasTicket())), 'the ticket was used: the flight back was in it');
await wait(500);
await page.evaluate(() => document.getElementById('passport-btn').click());
await wait(500);
assert(await page.locator('.arb-stamp').count() === 1, "home: only Finland's stamp in the Seoul passport");
await shot('17-home');
await page.evaluate(() => { document.querySelector('.arb-pass h3 button').click(); __mk.place(3.6, 1.2); });
await wait(700);
assert(/security/i.test(await label() || ''), 'out through both doors, and a new trip starts at the beginning');
assert(!errors.length, 'no page errors: ' + errors.join(' | '));
await browser.close();
