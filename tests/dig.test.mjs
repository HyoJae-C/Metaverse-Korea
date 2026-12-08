import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DIG, DIG_DISTRICTS, DIG_ITEMS, DIG_STALL, DIG_TOTAL, areaSpots, isDigGround, beepEvery, dexCount, digSpots, junkWorth, onTop, rollDig, signal, spotOfSeed } from '../src/core/dig.js';
import { LocalDig } from '../src/core/dig-till.js';
import { inPoly } from '../src/core/skypark-ground.js';
import { STRINGS } from '../src/i18n/strings.js';

const sql = readFileSync(new URL('../supabase/115_dig.sql', import.meta.url), 'utf8');
const park = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/districts/nanji.json', import.meta.url), 'utf8')).landmarks.find((l) => l.type === 'skypark');
const memory = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };
const wallet = (coins = 0) => ({ coins, log: [], spend(n, note) { if (this.coins < n) return false; this.coins -= n; this.log.push([-n, note]); return true; }, add(n, note) { this.coins += n; this.log.push([n, note]); } });

test('the server has the same 28 finds at the same odds and prices', () => {
  assert.equal(DIG_ITEMS.length, 28);
  for (const i of DIG_ITEMS) assert.ok(sql.includes(`('${i.id}', ${i.star}, '${i.kind}', ${i.w}, ${i.price || 0})`), i.id);
  assert.equal((sql.match(/^\s+\('\w+', \d, '\w+', \d+, \d+\)/gm) || []).length, DIG_ITEMS.length);
  assert.ok(sql.includes(`price int not null default ${DIG.price} `));
  assert.ok(sql.includes(`live int not null default ${DIG.live} `));
  assert.ok(sql.includes(`gap_ms int not null default ${DIG.gapMs} `));
});

test('the odds: junk 85%, ★3 11%, ★4 3.5%, ★5 0.5%; only junk has a price', () => {
  assert.equal(DIG_TOTAL, 10000);
  const by = (f) => DIG_ITEMS.filter(f).reduce((n, i) => n + i.w, 0);
  assert.equal(by((i) => i.kind === 'junk'), 8500);
  assert.equal(by((i) => i.star === 3), 1100);
  assert.equal(by((i) => i.star === 4), 350);
  assert.equal(by((i) => i.star === 5), 50);
  for (const i of DIG_ITEMS) {
    assert.equal(i.kind === 'junk', i.star <= 2, i.id);
    assert.equal(i.price > 0, i.kind === 'junk', i.id);
    assert.ok(STRINGS.en['dig.i.' + i.id] && STRINGS.ko['dig.i.' + i.id], i.id);
  }
  const n = {};
  for (let i = 0; i < 10000; i++) { const id = rollDig((i + 0.5) / 10000).id; n[id] = (n[id] || 0) + 1; }
  for (const i of DIG_ITEMS) assert.equal(n[i.id], i.w, i.id);
});

test('it is not a way to earn: a dig is worth under ₩250 of junk', () => {
  const avg = DIG_ITEMS.reduce((n, i) => n + (i.price || 0) * i.w, 0) / DIG_TOTAL;
  assert.ok(avg > 100 && avg < 250, String(avg));
});

test('the spots are on the level top, off the paths, out of the muhly field and clear of the stall', () => {
  const spots = digSpots(park);
  assert.ok(spots.length >= 100, String(spots.length));
  for (const s of spots) {
    assert.ok(inPoly(s.x, s.z, park.top), JSON.stringify(s));
    assert.ok(!inPoly(s.x, s.z, park.muhly), JSON.stringify(s));
    assert.ok(Math.hypot(s.x - DIG_STALL.x, s.z - DIG_STALL.z) >= 5.9);
  }
  for (let i = 0; i < spots.length; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(spots[i].x - spots[j].x, spots[i].z - spots[j].z) > 1.9);
  assert.ok(inPoly(DIG_STALL.x, DIG_STALL.z, park.top));
  assert.ok(onTop({ ...park, x: 100, z: 50 }, 100 + DIG_STALL.x, 50 + DIG_STALL.z));
  assert.ok(!onTop(park, 500, 500));
  assert.deepEqual(spotOfSeed(spots.length + 3, spots), spots[3]);
  assert.equal(spotOfSeed(5, []), null);
});

test('the signal is stronger and the beeps faster the nearer', () => {
  assert.equal(signal(DIG.range), 0);
  assert.equal(signal(0), 1);
  assert.ok(signal(5) > signal(20));
  assert.ok(beepEvery(1) < 0.2 && beepEvery(0.05) > 1.3);
});

test('without the server: buy once, dig only what is buried for me, never faster than the gap', async () => {
  const w = wallet(150000), store = memory();
  let r = 0.999; // the roll
  const k = new LocalDig(w, store, () => r);
  assert.equal((await k.dig(1)).error, 'nodetector');
  assert.equal((await k.buy({ requestId: 'a', price: 1 })).error, 'price');
  const b = await k.buy({ requestId: 'a', price: DIG.price });
  assert.equal(b.seeds.length, DIG.live);
  assert.equal(w.coins, 50000);
  assert.equal((await k.buy({ requestId: 'a', price: DIG.price })).detector, true); // the same tap again
  assert.equal(w.coins, 50000);
  assert.equal((await k.buy({ requestId: 'b', price: DIG.price })).error, 'have');

  assert.equal((await k.dig(-5, 1e6)).error, 'gone');
  r = 0; // a bottle cap
  const d = await k.dig(b.seeds[0], 1e6);
  assert.equal(d.item, 'cap');
  assert.equal(d.first, true);
  assert.equal(d.seeds.length, DIG.live);
  assert.equal((await k.dig(d.seeds[1], 1e6 + DIG.gapMs - 1)).error, 'fast');
  r = 0.9999; // the last of the list: a gold necklace
  const g = await k.dig(d.seeds[1], 1e6 + DIG.gapMs);
  assert.equal(g.item, 'goldchain');
  assert.equal(dexCount(g.finds), 2);

  // Only the junk sells; the collection remembers it.
  assert.deepEqual(junkWorth(g.finds), { n: 1, paid: 50 });
  const s = await k.sell({ requestId: 's1' });
  assert.deepEqual([s.paid, s.sold], [50, 1]);
  assert.equal(w.coins, 50050);
  assert.equal(s.finds.cap.n, 0);
  assert.equal(s.finds.cap.found, 1);
  assert.equal(s.finds.goldchain.n, 1);
  assert.equal((await k.sell({ requestId: 's1' })).paid, 0);
  assert.equal((await k.sell({ requestId: 's2' })).error, 'none');
  assert.equal(w.coins, 50050);
});

test('the server rolls, writes a receipt for every find and for the money', () => {
  assert.ok(/v_roll := floor\(random\(\) \* v_total\)/.test(sql));
  assert.ok(sql.includes('insert into public.dig_log (user_id, item) values (uid, v_item)'));
  assert.ok(sql.includes("'dig:detector'") && sql.includes("'dig:sell'"));
  for (const t of ['dig_items', 'dig_settings', 'dig_gear', 'dig_finds', 'dig_log']) {
    assert.ok(sql.includes(`alter table public.${t} enable row level security`), t);
    assert.ok(sql.includes(`revoke all on public.${t} from anon, authenticated`), t);
  }
  for (const f of ['dig_info()', 'dig_buy(uuid, int)', 'dig_dig(int)', 'dig_sell(uuid)']) assert.ok(sql.includes(`grant execute on function public.${f} to authenticated`), f);
});

test('other grounds: parks and lawns, never the palaces, shrines, tombs, the cemetery or Bukhansan', () => {
  for (const d of ['gyeongbokgung', 'changdeokgung', 'jongmyo', 'seonjeongneung', 'hyeonchungwon', 'bukhansan', 'bukchon', 'dongmyo', 'euljiro']) assert.ok(!DIG_DISTRICTS.includes(d), d);
  assert.ok(isDigGround({ k: 'park', p: [[0, 0], [1, 0], [1, 1]] }) && isDigGround({ k: 'grass', p: [[0, 0], [1, 0], [1, 1]] }));
  for (const a of [{ k: 'paving', p: [[0, 0], [1, 0], [1, 1]] }, { k: 'park', wood: true, p: [[0, 0], [1, 0], [1, 1]] }, { k: 'park', noMat: true, p: [[0, 0], [1, 0], [1, 1]] }, { k: 'water', p: [[0, 0], [1, 0], [1, 1]] }]) assert.ok(!isDigGround(a), JSON.stringify(a));
  const lawn = { k: 'grass', p: [[0, 0], [60, 0], [60, 60], [0, 60]] };
  const all = areaSpots(lawn), half = areaSpots(lawn, (x) => x < 30);
  assert.ok(all.length >= 60 && all.length <= 100, String(all.length));
  assert.ok(half.length > 20 && half.length < all.length && half.every((s) => s.x < 30));
  for (const s of all) assert.ok(s.x >= 2 && s.x <= 58 && s.z >= 2 && s.z <= 58);
  assert.deepEqual(areaSpots(lawn), all); // the same every time
});
