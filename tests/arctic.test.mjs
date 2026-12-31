import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  TICKET, ARCTIC_KINDS, ARCTIC_END, arcticOpen, rollBite, sellPrice, ArcticBook, ArcticBucket, BUCKET_MAX, PITY_CAP,
} from '../src/core/arctic.js';
import { TIER_SHARE, FISH } from '../src/core/fishing.js';
import { tankFish, cleanList, sizeClass, TankStore } from '../src/core/fish-tank.js';

const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };

test('the ticket: a round trip for ₩150,000, paid once', () => {
  assert.equal(TICKET, 150000); // (Yozi 12-23: "15만원")
});

test('open until the end of 31 December, Korea time', () => {
  assert.equal(new Date(ARCTIC_END).toISOString(), '2026-12-31T11:00:00.000Z');
  assert.ok(arcticOpen(ARCTIC_END - 1));
  assert.ok(!arcticOpen(ARCTIC_END));
});

test('the book: five Finnish fish, one of each rarity, at Seoul\'s shares and 1.25x Seoul prices', () => {
  assert.deepEqual(ARCTIC_KINDS.map((k) => k.rarity), [1, 2, 3, 4, 5]);
  assert.deepEqual(ARCTIC_KINDS.map((k) => k.ko), ['유럽농어', '유럽흰송어', '모캐', '강꼬치고기', '북극곤들매기']);
  for (const k of ARCTIC_KINDS) {
    assert.equal(k.w, TIER_SHARE[k.rarity]);
    assert.ok(k.fact.en && k.fact.ko && k.how.en && k.how.ko && k.name.ja && k.name.zh);
    const bites = FISH.filter((f) => f.released && f.rarity === k.rarity), share = bites.reduce((a, f) => a + f.chance, 0);
    const avg = bites.reduce((a, f) => a + f.price * f.chance, 0) / share;
    assert.ok(Math.abs(sellPrice(k) / avg - 1.25) < 0.02, `${k.id}: ${sellPrice(k)} is ${sellPrice(k) / avg}x`);
    const seoul = FISH.filter((f) => f.rarity === k.rarity).map((f) => f.price);
    assert.ok(sellPrice(k) <= Math.max(...seoul) * 1.25 && sellPrice(k) >= Math.min(...seoul) * 1.25, `${k.id} ${sellPrice(k)}`);
    assert.ok(!FISH.some((f) => f.id === k.id), 'not in the Seoul catalogue');
  }
});

test('rolls: every kind can come, bait makes ★3+ twice as likely', () => {
  const count = (bait) => {
    const c = {};
    let s = 1;
    const rand = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 400000; i++) { const k = rollBite(rand, bait); c[k.id] = (c[k.id] || 0) + 1; }
    return c;
  };
  const plain = count(false), bait = count(true);
  for (const k of ARCTIC_KINDS) assert.ok(plain[k.id] > 0, k.id);
  const ratio = bait['fi-burbot'] / plain['fi-burbot'];
  assert.ok(ratio > 1.7 && ratio < 2.2, `bait ratio ${ratio}`);
});

test('the book keeps counts; the bucket holds 30, sells empty, and gives fish to a home tank and back', () => {
  const st = mem();
  const b = new ArcticBook(st);
  assert.equal(b.add('fi-burbot', 1000), true);
  assert.equal(b.add('fi-burbot', 2000), false);
  assert.equal(b.add('carp'), false, 'a Seoul fish is not in this book');
  const b2 = new ArcticBook(st);
  assert.equal(b2.count('fi-burbot'), 2);
  assert.equal(b2.found, 1);
  const k = new ArcticBucket(st);
  assert.equal(k.add('carp'), false, 'Seoul fish stay in the bag');
  for (let i = 0; i < BUCKET_MAX; i++) assert.ok(k.add('fi-perch'));
  assert.ok(k.full && !k.add('fi-perch'));
  assert.equal(new ArcticBucket(st).value, 170 * BUCKET_MAX);
  assert.deepEqual(k.takeAll(), { n: BUCKET_MAX, won: 170 * BUCKET_MAX });
  assert.equal(new ArcticBucket(st).size, 0);
  // Into a tank (Yozi: "실제 넣을 수도 있게") and back into the bucket, never the bag.
  for (const f of ARCTIC_KINDS) { assert.ok(tankFish(f.id)); assert.ok(sizeClass(f.id)); }
  assert.equal(sizeClass('fi-pike'), 'L');
  k.add('fi-perch'); k.add('fi-char');
  const tanks = new TankStore(st);
  assert.equal(tanks.put(k, 'tank-m', 'fi-char'), null);
  assert.equal(k.count('fi-char'), 0);
  assert.deepEqual(new TankStore(st).list('tank-m'), ['fi-char']);
  assert.deepEqual(cleanList('tank-m', ['fi-char', 'not-a-fish']), ['fi-char']);
  assert.equal(tanks.take(k, 'tank-m', 'fi-char'), null);
  assert.equal(k.count('fi-char'), 1);
});

test('the first Arctic char: sure by the 600th catch, plain odds after it', () => {
  const never = () => 0; // (the plain roll at 0 is the commonest kind)
  assert.equal(rollBite(() => 0.5, false, 299).id, 'fi-perch');
  assert.equal(rollBite(() => 0.99, false, PITY_CAP - 1).id, 'fi-char');
  assert.equal(rollBite(never, false, 0).id, 'fi-perch');
  const b = new ArcticBook(mem());
  for (let i = 0; i < 7; i++) b.add('fi-perch');
  assert.equal(b.dry, 7);
  b.add('fi-char');
  assert.equal(b.dry, 0);
});

test('gift wrapping: with a job skill, 1.25x the same round of match-3 in Seoul (never less than staying there)', async () => {
  const { shiftPayFor } = await import('../src/core/career.js');
  for (const xp of [25, 60, 450]) for (const score of [0, 0.5, 1]) {
    const own = shiftPayFor({ job: 'serving', sec: 60, score, mine: true, xp, todayN: 9 });
    assert.ok(Math.abs(shiftPayFor({ job: 'wrap', sec: 60, score, mine: false, xp, todayN: 9 }) - own * 1.25) <= 10);
  }
});

test('gift wrapping: a side shift paid 1.25x a Seoul serving round, by its points', async () => {
  const { shiftPayFor, LocalCareer, SIDE_JOBS, CAREER_JOBS } = await import('../src/core/career.js');
  assert.ok(SIDE_JOBS.includes('wrap') && !CAREER_JOBS.includes('wrap'), 'not a job to pick');
  assert.equal(shiftPayFor({ job: 'wrap', sec: 60, score: 1, mine: false, todayN: 0 }), 8750); // 5,000 x 1.4 x 1.25
  assert.equal(shiftPayFor({ job: 'wrap', sec: 60, score: 0, mine: false, todayN: 0 }), 1250); // 5,000 x 0.2 x 1.25
  const serving = shiftPayFor({ job: 'serving', sec: 60, score: 1, mine: false, todayN: 9 });
  assert.equal(shiftPayFor({ job: 'wrap', sec: 60, score: 1, mine: false, todayN: 9 }), Math.round(serving * 1.25 / 10) * 10);
  assert.equal(shiftPayFor({ job: 'wrap', sec: 10, score: 1, mine: false, todayN: 0 }), 0, 'too fast to be a person');
  let t = 0;
  const paid = [];
  const c = new LocalCareer({ add: (n) => paid.push(n) }, mem(), () => t);
  const { run } = await c.start('wrap');
  t = 45000;
  const r = await c.finish(run, 1);
  assert.equal(r.paid, 8750);
  assert.deepEqual(paid, [8750]);
});

test('the way out: doors open step by step and let you home; passport stamps are kept, broken saves are not', async () => {
  const { doorOpen, addStamp, loadStamps, STAMPS, STAMPS_KEY, STAMPS_MAX, BORDER_TEXT } = await import('../src/game/arctic-border.js');
  assert.equal(doorOpen(0, 3, 4.5, 0), false);
  assert.equal(doorOpen(0, 3, 4.5, 1), true);
  assert.equal(doorOpen(1, 8, 9.5, 1), false);
  assert.equal(doorOpen(1, 8, 9.5, 2), true);
  assert.ok(doorOpen(0, 7, 4.5, 0) && doorOpen(1, 13, 9.5, 0), 'home from the gate without a ticket: no door shuts you in');
  const m = new Map(), st = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  for (let i = 0; i < STAMPS_MAX + 3; i++) addStamp(st, 'fin', Date.UTC(2000 + i, 11, 24));
  assert.equal(loadStamps(st).length, STAMPS_MAX);
  assert.equal(loadStamps(st).at(-1).t, Date.UTC(2000 + STAMPS_MAX + 2, 11, 24));
  m.set(STAMPS_KEY, '[{"k":"toString","t":1},{"k":"fin"},null,{"k":"out","t":4},{"k":"fin","t":5},{"k":"in","t":6}]');
  assert.deepEqual(Object.keys(STAMPS), ['fin'], 'a Seoul passport: only the country you visit stamps it');
  assert.deepEqual(loadStamps(st), [{ k: 'fin', t: 5 }]);
  addStamp(st, 'fin', 9);
  assert.deepEqual(loadStamps(st), [{ k: 'fin', t: 5 }], 'one stamp a special, the first');
  m.set(STAMPS_KEY, '[{"k":"fin","t":5},{"k":"fin","t":7}]');
  assert.deepEqual(loadStamps(st), [{ k: 'fin', t: 5 }], 'extra ones saved before are left out');
  m.set(STAMPS_KEY, '{oops');
  assert.deepEqual(loadStamps(st), []);
  for (const [k, v] of Object.entries(BORDER_TEXT)) for (const l of ['en', 'ko', 'ja', 'zh']) assert.ok(v[l], `${k}.${l}`);
});

test('the plane: one every half minute, the same for everyone who boards in time; a seat beside a friend', async () => {
  const { departure, phaseAt, EVERY, LAST_CALL, TAKEOFF, CRUISE, FLIGHT_TEXT, DRINKS } = await import('../src/game/arctic-flight.js');
  const { CABIN_SEATS, FILLED, pickSeat } = await import('../src/core/arctic-cabin.js');
  const t0 = 1798000000000 - (1798000000000 % EVERY);
  assert.equal(departure(t0 + 1), departure(t0 + EVERY - LAST_CALL - 1), 'boarding together, flying together');
  for (let t = 0; t < EVERY; t += 700) { const w = departure(t0 + t) - (t0 + t); assert.ok(w >= LAST_CALL && w <= EVERY + LAST_CALL, `the wait is ${w} ms`); }
  const at = (ms) => phaseAt(t0 + ms, t0).phase;
  assert.deepEqual([at(-1), at(0), at(TAKEOFF), at(TAKEOFF + CRUISE - 1), at(TAKEOFF + CRUISE)], ['gate', 'takeoff', 'cruise', 'cruise', 'landing']);
  const alone = pickSeat([], () => 0.5);
  assert.ok(alone.window && !FILLED.includes(alone));
  for (const s of CABIN_SEATS.filter((q) => !FILLED.includes(q))) {
    const mine = pickSeat([s], () => 0.3), mate = CABIN_SEATS.find((q) => q.row === s.row && q.side === s.side && q !== s);
    assert.notEqual(mine, s);
    if (!FILLED.includes(mate)) assert.equal(mine, mate, 'beside the friend');
  }
  assert.equal(pickSeat(CABIN_SEATS), null, 'a full plane');
  for (const v of [...Object.values(FLIGHT_TEXT), ...DRINKS.map((d) => d.name)]) for (const l of ['en', 'ko', 'ja', 'zh']) assert.ok(v[l]);
});

test('Fly to Finland on the big screens: Gangnam, Hongdae, Itaewon, Seongsu, until the village closes', async () => {
  const { slideAt, adLangs, AD_TEXT, SLIDE, FADE } = await import('../src/game/arctic-ads.js');
  const { ARCTIC_END } = await import('../src/core/arctic.js');
  assert.deepEqual(slideAt(0), { i: 0, next: 1, k: 0 });
  assert.equal(slideAt(SLIDE - FADE / 2).k, 0.5);
  assert.deepEqual(slideAt(SLIDE * 3), { i: 0, next: 1, k: 0 }, 'round again');
  for (const t of [...AD_TEXT.head, AD_TEXT.where, AD_TEXT.from, AD_TEXT.fare]) for (const l of ['en', 'ko', 'ja', 'zh']) assert.ok(t[l]);
  assert.deepEqual([adLangs('ko'), adLangs('fr')], [['ko', 'en'], ['en', 'ko']]);
  const region = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/region.json', import.meta.url)));
  const ads = region.screens.filter((s) => s.ad === 'finland');
  assert.equal(ads.length, 4);
  for (const s of ads) if (s.until) assert.equal(Date.parse(s.until), ARCTIC_END);
});

test("Seongsu Square's screen shows only the flight to Finland, then its own slides again", async () => {
  const { finlandAds, AD_TEXT } = await import('../src/game/arctic-ads.js');
  const said = [], g = new Proxy({ canvas: { width: 1024, height: 512 }, measureText: () => ({ width: 10 }), createLinearGradient: () => ({ addColorStop() {} }), fillText: (s) => said.push(s) }, { get: (o, k) => o[k] ?? (() => {}), set: () => true });
  globalThis.Image ??= class {};
  const own = [{ title: 'a' }, { title: 'b' }]; let board = { slides: own, i: 1, t: 3, strip: 92 };
  finlandAds([], board, { lang: () => 'ko', until: Date.now() + 60e3 }); // (while the flight runs: it ended 2026-12-31 20:00)
  assert.ok(board.slides.length === 1 && board.i === 0, 'nothing else on it');
  board.slides[0].anim(g, 1); board.slides[0].anim(g, 7);
  for (const k of ['route', 'way']) for (const part of AD_TEXT[k].ko.split('*').filter(Boolean)) assert.ok(said.some((s) => s.includes(part)), part);
  assert.ok(said.some((s) => s.includes('150,000')) && board.slides.length === 1);
  finlandAds([], board = { slides: own, i: 1, t: 3, strip: 92 }, { lang: () => 'en', until: 0 });
  board.slides[0].anim(g, 1);
  assert.equal(board.slides, own);
});

test('the elves\' hospital: a bed each, and out of a shared one goes whoever came later', async () => {
  const { pickBed, bedSaid } = await import('../src/core/arctic-elk.js');
  const people = [];
  for (let i = 0; i < 7; i++) people.push({ id: 'p' + i, at: 100 + i, bed: pickBed({ id: 'p' + i, bed: null, at: 100 + i }, people, 7) });
  assert.equal(new Set(people.map((p) => p.bed)).size, 7, 'one after another: seven spots');
  const all = ['a', 'b', 'c'].map((id) => ({ id, at: 5, bed: 0 })); // three at the same moment, same bed
  for (let r = 0; r < 4; r++) all.forEach((m) => { m.bed = pickBed(m, all.filter((o) => o !== m), 7); });
  assert.equal(new Set(all.map((p) => p.bed)).size, 3);
  assert.equal(all[0].bed, 0, 'the first keeps it');
  assert.equal(pickBed({ id: 'x', bed: null, at: 9 }, [{ id: 'v', bed: 0, at: 0 }], 7), 1, 'not onto a visitor');
  assert.deepEqual([bedSaid('3,1766'), bedSaid('x'), bedSaid(undefined)], [{ bed: 3, at: 1766 }, null, null]);
});

test('the village: homes keep clear of each other, of every door and of the ways on', async () => {
  const { ARCTIC_LAYOUT: L, ROOM_ARCTIC: R } = await import('../src/core/arctic-site.js');
  const { spanOf } = await import('../src/core/elf-homes.js');
  const { neighbours } = await import('../src/game/elf-neighbours.js');
  const { SIGNS } = await import('../src/core/arctic-signs.js');
  const all = [...L.homes, L.toys, L.bakery].map(spanOf), apart = (a, b, gap = 0) => Math.abs(a.x - b.x) > (a.w + b.w) / 2 + gap || Math.abs(a.z - b.z) > (a.d + b.d) / 2 + gap;
  const old = [L.post, L.cabin, ...L.shops, L.clinic, L.sauna, L.husky, L.airport];
  all.forEach((a, i) => {
    assert.ok(Math.abs(a.x) + a.w / 2 < R.w / 2 && Math.abs(a.z) + a.d / 2 < R.d / 2, 'inside the village');
    for (const b of [...all.slice(0, i), ...old]) assert.ok(apart(a, b, 0.5), `${a.x},${a.z} and ${b.x},${b.z}`);
    for (const q of [L.signpost, L.fire, L.exit, L.start, L.gate, L.stall, L.wrap, L.igloo]) assert.ok(apart(a, { ...q, w: 2, d: 2 }, 0.8), `${a.x},${a.z} over a place`);
  });
  for (const n of neighbours(L)) {
    for (const [x, z] of [[n.at.x, n.at.z], ...(n.path?.p || [])]) for (const a of all) assert.ok(apart(a, { x, z, w: 0.6, d: 0.6 }), n.name + ' stands in a house');
    for (const o of n.lines) for (const l of ['en', 'ko', 'ja', 'zh']) assert.ok(o[l]);
  }
  for (const s of Object.values(SIGNS)) for (const l of ['en', 'ko', 'ja', 'zh']) assert.ok(s.fi && s.sub[l]);
});
