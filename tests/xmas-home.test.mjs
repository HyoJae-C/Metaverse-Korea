import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ITEMS, canHaveMany } from '../src/core/inventory.js';
import { XMAS_ITEMS, XMAS_SECS, XMAS_UNTIL, ORNAMENTS, TREE_LIGHTS, MAX_ORNAMENTS, TREE_ID, readDress, writeDress } from '../src/core/xmas-decor.js';
import { buildFurniture, furnitureById } from '../src/core/furniture.js';
import '../src/core/furniture-shop.js'; // (how the shops' pieces are drawn)
import { startTimed, canExtend, extendTimed, dueTimed } from '../src/core/timed-wear.js';
import { Receipts } from '../src/core/resale.js';
import { placeClosed } from '../src/game/live-stage.js';

const stores = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/stores.json', import.meta.url))).stores;
const popC = stores.find((s) => s.id === 'popup-c');
const DAY = 24 * 3600 * 1000;
const IDS = XMAS_ITEMS.map(([id]) => id);

// Yozi 2026-12-07: a Christmas home pop-up next to the Seongsu pop-ups, until
// 30 December: wreath, mini tree, 5 ornaments, 3 tree lights, 3 neon signs.
test('Pop-up C sells the Christmas home line on Yeonmujang-gil until 30 December', () => {
  assert.ok(popC && popC.category === 'popup' && !popC.district, 'in Seongsu');
  const [a, b] = [[-138.6, 8], [163, 120.7]];
  const [x, z] = popC.at;
  const d = Math.abs((x - a[0]) * (b[1] - a[1]) - (z - a[1]) * (b[0] - a[0])) / Math.hypot(b[0] - a[0], b[1] - a[1]);
  assert.ok(d < 10, `${d.toFixed(1)} m from Yeonmujang-gil`);
  for (const other of stores.filter((s) => s.at && s !== popC)) assert.ok(Math.hypot(other.at[0] - x, other.at[1] - z) > 6, `clear of ${other.id}`);
  assert.equal(popC.until, XMAS_UNTIL);
  assert.equal(Date.parse(popC.until), Date.UTC(2026, 11, 30, 15), 'closes at midnight after 30 December, Korea time');
  assert.deepEqual(popC.products.map((p) => p.furniture).sort(), [...IDS].sort());
  assert.equal(ORNAMENTS.length, 5);
  assert.equal(TREE_LIGHTS.length, 3);
  assert.equal(IDS.filter((id) => id.startsWith('lamp-xneon-')).length, 3);
  const price = { 'xmas-tree': 60000, 'xmas-wreath': 25000 };
  for (const p of popC.products) {
    const it = ITEMS[p.furniture];
    assert.ok(it && it.secs === XMAS_SECS && XMAS_SECS === 7 * 24 * 3600, p.id);
    assert.equal(p.price, price[p.furniture] ?? (p.furniture.startsWith('lamp-') ? 50000 : p.furniture.startsWith('xo-') ? 8000 : 15000), p.id);
    assert.ok(p.name.ko && p.name.en && p.name.ja && p.name.zh && p.desc.ko && p.desc.en, p.id);
    assert.ok(!canHaveMany(p.furniture), 'one of each: buying again adds days');
    if (it.treeDeco) {
      assert.equal(p.show, TREE_ID, 'shown on a tree');
      assert.ok(readDress(p.dress).orn.includes(p.furniture) || readDress(p.dress).light === p.furniture, p.id);
    } else assert.ok(furnitureById(p.furniture)?.item === p.furniture, 'placed with Decorate');
  }
  const until = { until: XMAS_UNTIL };
  const now = Date.now;
  try {
    Date.now = () => Date.UTC(2026, 11, 30, 14, 59);
    assert.equal(placeClosed(until), false, 'open on 30 December');
    Date.now = () => Date.UTC(2026, 11, 30, 15);
    assert.equal(placeClosed(until), true, 'shut from 31 December');
    assert.equal(placeClosed({ id: 'popup-b' }), false);
  } finally { Date.now = now; }
});

test('bought again: 7 more days, once (never more than 14 days ahead)', () => {
  const t0 = Date.UTC(2026, 11, 8), S = XMAS_SECS;
  let map = startTimed({}, 'xmas-tree', S, t0);
  assert.equal(canExtend(map, 'xmas-tree', S, t0), true, 'just bought: 7 days left');
  map = extendTimed(map, 'xmas-tree', S, t0 + DAY);
  assert.equal(map['xmas-tree'], t0 + 14 * DAY);
  assert.equal(canExtend(map, 'xmas-tree', S, t0 + 2 * DAY), false, '12 days left: no second lot');
  assert.equal(extendTimed(map, 'xmas-tree', S, t0 + 2 * DAY), map, 'unchanged');
  assert.equal(canExtend(map, 'xmas-tree', S, t0 + 7 * DAY), true, 'down to 7 days: again');
  assert.equal(canExtend(map, 'xmas-tree', S, t0 + 14 * DAY), false, 'over: buy it new');
  assert.deepEqual(dueTimed(map, ['xmas-tree'], ITEMS, t0 + 14 * DAY).gone, ['xmas-tree']);
  assert.equal(canExtend({}, 'xmas-tree', S, t0), false, 'not had');
});

test('the receipt keeps the extra purchase for the server', () => {
  const mem = new Map(), storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const r = new Receipts(storage);
  r.record('xmas-tree', 60000, 'a-op');
  r.recordExt('xmas-tree', 'b-op');
  r.recordExt('xmas-tree', 'b-op');
  r.recordExt('xmas-tree', 'a-op');
  assert.deepEqual(new Receipts(storage).get('xmas-tree').ext, [{ op: 'b-op' }]);
  assert.equal(new Receipts(storage).copies('xmas-tree'), 1, 'not a second copy');
});

test('SQL 105 lists every Christmas home item at 7 days and counts the extra purchase', () => {
  const sql = readFileSync(new URL('../supabase/105_xmas_home_timed.sql', import.meta.url), 'utf8');
  const rows = [...sql.matchAll(/\('([a-z0-9-]+)', (\d+)\)/g)].map(([, id, s]) => [id, +s]);
  assert.deepEqual(rows.map(([id]) => id).sort(), [...IDS].sort());
  assert.ok(rows.every(([, s]) => s === XMAS_SECS));
  assert.match(sql, /v_end - v_ext <= make_interval\(secs => t\.secs\)/, 'only while 7 days or fewer are left');
});

test('SQL 109 keeps the extra-purchase rule and lets a gift count from the giver\'s receipt', () => {
  const sql = readFileSync(new URL('../supabase/109_timed_gift_receipts.sql', import.meta.url), 'utf8');
  assert.match(sql, /v_end - v_ext <= make_interval\(secs => t\.secs\)/, '105 rule kept');
  assert.match(sql, /from public\.gift_binds g\s+join public\.coin_ledger l on l\.user_id = g\.giver and l\.op_id = g\.op/);
  assert.match(sql, /g\.to_uid = new\.user_id and g\.item = t\.item/, 'only a gift bound to this player, for this item');
});

test('what hangs on the tree: known ids, the ones I have, up to the limit', () => {
  assert.deepEqual(readDress('xo-ball,xo-star,xo-cane,xo-snow,nope,xo-ball|xl-color'), { orn: ['xo-ball', 'xo-star', 'xo-cane'], light: 'xl-color' });
  assert.equal(MAX_ORNAMENTS, 3);
  assert.deepEqual(readDress('xo-ball,xo-star|xl-warm', (id) => id !== 'xo-ball'), { orn: ['xo-star'], light: 'xl-warm' });
  assert.equal(writeDress(readDress('|bad')), '');
  assert.equal(writeDress({ orn: ['xo-snow'], light: 'xl-twinkle' }), 'xo-snow|xl-twinkle');
  assert.deepEqual(readDress({}), { orn: [], light: null });
});

test('the pieces build, light: a dressed tree is a handful of meshes', () => {
  for (const id of IDS.filter((i) => furnitureById(i))) assert.ok(buildFurniture(id).children.length > 0, id);
  let n = 0;
  buildFurniture(TREE_ID, { dress: 'xo-ball,xo-star,xo-ginger|xl-color' }).traverse((o) => { if (o.isMesh) n++; });
  assert.ok(n <= 16, `${n} meshes`);
});
