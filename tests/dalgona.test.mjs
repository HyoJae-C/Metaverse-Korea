// Dalgona ppopgi (core/dalgona.js): the rules, the pieces the candy is made
// of, what is kept, the texts, and the cart beside Seongsu Square.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Dalgona, RULE, ROUNDS, PIN, outline, rimPieces, rimAt, snap, area, createTab } from '../src/core/dalgona.js';
import { SHAPES, SHAPE_IDS } from '../src/core/dalgona-shapes.js';
import { DALGONA_TEXT } from '../src/ui/dalgona-text.js';
import * as cart from '../src/core/dalgona-cart.js';
import { ITEMS } from '../src/core/inventory.js';
import { sellable } from '../src/core/resale.js';
import { listable } from '../src/core/market.js';
import { Bag } from '../src/core/bag.js';
import { SNACKS } from '../src/core/held.js';
import { loadRegionMap } from '../src/core/districts.js';
import { CollisionMap } from '../src/core/collision.js';
import { PEOPLE_K } from '../src/core/world-scale.js';

const LANGS = ['en', 'ko', 'ja', 'zh', 'es', 'fr', 'pt', 'id', 'th', 'vi', 'ar'];
const store = (v = {}) => ({ getItem: (k) => v[k] ?? null, setItem: (k, s) => { v[k] = s; } });

// A hand going along the line at `speed` units a second, `off` units beside it.
function play(id, speed, off = 0, secs = 90) {
  const g = new Dalgona(id), step = 2.4, dt = 1 / 60;
  let at = 0;
  for (let t = 0; t < secs && !g.over; t += dt, at += speed * dt / step) { const p = g.pts[Math.floor(at) % g.pts.length]; g.step(dt, p.x + off, p.y, true); }
  return g;
}

test('a slow, steady hand gets every shape out whole', () => {
  for (const id of SHAPE_IDS) {
    const g = play(id, 20);
    assert.equal(g.over, 'won', id);
    assert.equal(g.scar, 0, `${id}: no cracks`);
    assert.ok(g.t > 12 && g.t < 45, `${id}: ${g.t.toFixed(0)} s`);
  }
});

test('hurry, wandering off the line and leaning on one spot each break it, and it says which', () => {
  assert.deepEqual([play('star', 160).over, play('star', 160).why], ['broke', 'fast']);
  const off = new Dalgona('circle');
  for (let i = 0; i < 1200 && !off.over; i++) off.step(1 / 60, 0, 0, true);
  assert.deepEqual([off.over, off.why], ['broke', 'off']);
  const press = new Dalgona('heart'), p = press.pts[40];
  for (let i = 0; i < 1800 && !press.over; i++) press.step(1 / 60, p.x, p.y, true);
  assert.deepEqual([press.over, press.why], ['broke', 'press']);
});

test('a step says how deep the groove is under the needle, for the sound and the feel of it', () => {
  const g = new Dalgona('heart'), p = g.pts[20], seen = [];
  for (let i = 0; i < 40; i++) seen.push(g.step(1 / 60, p.x, p.y, true).deep);
  assert.ok(seen[0] > 0 && seen[0] < 0.1 && seen.every((d, i) => !i || d >= seen[i - 1]));
  assert.equal(seen.at(-1), 1);
  assert.equal(g.step(1 / 60, p.x, p.y, false).deep, 0);
});

test('water halves the strain for a while, once a round; a rest eases it, but not past a crack', () => {
  const run = (wet) => { const g = new Dalgona('circle'); if (wet) assert.ok(g.wet()); for (let i = 0; i < 30; i++) g.step(1 / 60, 0, -46, true); return g; };
  const dry = run(false), wet = run(true);
  assert.ok(Math.abs(wet.strain / dry.strain - 0.5) < 0.01, `${wet.strain} of ${dry.strain}`);
  assert.equal(wet.wet(), false);
  while (dry.scar < 1) dry.step(1 / 60, 0, -46, true);
  for (let i = 0; i < 1200; i++) dry.step(1 / 60, 0, 0, false);
  assert.ok(Math.abs(dry.strain - 100 / 3) < 0.5, `${dry.strain}`);
  assert.equal(dry.over, null);
});

test('the pieces fill the whole candy, once', () => {
  const N = 4000, disc = area(Array.from({ length: N }, (_, i) => { const a = i / N * Math.PI * 2; return [rimAt(a) * Math.cos(a), rimAt(a) * Math.sin(a)]; }));
  for (const id of SHAPE_IDS) {
    const pts = outline(id), core = pts.map((p) => [p.x, p.y]), rim = rimPieces(pts);
    assert.ok(rim.length >= 7, `${id}: ${rim.length} pieces round it`);
    assert.equal(rim.reduce((s, r) => s + r.to - r.from, 0), pts.length, `${id}: each bit of the line frees one piece`);
    const sum = rim.reduce((s, r) => s + Math.abs(area(r.poly)), Math.abs(area(core)));
    assert.ok(Math.abs(sum / disc - 1) < 0.004, `${id}: ${(sum / disc).toFixed(4)} of the candy`);
    const halves = snap(core, 0, 10, 1, 0.1);
    assert.equal(halves.length, 2);
    assert.ok(Math.abs(halves.reduce((s, h) => s + Math.abs(area(h)), 0) / Math.abs(area(core)) - 1) < 0.001, `${id} snapped`);
  }
});

test('rounds: three for a payment, one back for a whole shape; all five are remembered', () => {
  const box = {}, tab = createTab(store(box));
  assert.equal(tab.use(), false);
  tab.paid('op-1');
  assert.equal(tab.left, ROUNDS);
  for (const id of SHAPE_IDS) { assert.ok(tab.use()); assert.equal(tab.all, false); tab.win(id); assert.equal(tab.left, ROUNDS); }
  assert.ok(tab.all);
  const again = createTab(store(box));
  assert.deepEqual([again.left, again.op, again.all], [ROUNDS, 'op-1', true]);
  assert.deepEqual(createTab(store({ 'mk.dalgona': 'broken{' })).left, 0);
});

test('the hairpin is worn, never bought, and never sold for money', () => {
  const it = ITEMS[PIN], receipts = { paid: () => 1000, get: () => null };
  assert.ok(it.reward && it.price === 0 && it.wear.head === 'pin-dalgona');
  assert.deepEqual(sellable([PIN], ITEMS, receipts), []);
  assert.deepEqual(listable([PIN], ITEMS, receipts), []);
});

test('a candy goes in the bag and comes out the same', () => {
  const bag = new Bag(store());
  for (const id of SHAPE_IDS) {
    assert.ok(SNACKS.includes('dalgona-' + id));
    assert.ok(bag.add({ kind: 'food', sips: 3, name: 'Dalgona', snack: 'dalgona-' + id }));
    assert.ok(bag.items.some((e) => e.snack === 'dalgona-' + id));
  }
});

test('every line in every language', () => {
  for (const [k, v] of [...Object.entries(DALGONA_TEXT), ['name', cart.CART_NAME], ['seller', cart.CART_SELLER_NAME], ['play', cart.CART_PLAY]]) {
    assert.deepEqual(Object.keys(v).sort(), [...LANGS].sort(), k);
    const holes = (s) => (s.match(/\{\w\}/g) || []).sort().join();
    for (const l of LANGS) { assert.ok(v[l], `${k}.${l}`); assert.equal(holes(v[l]), holes(v.en), `${k}.${l}`); }
  }
  for (const id of Object.keys(SHAPES)) assert.ok(DALGONA_TEXT[id] && RULE.hard[id], id);
});

test('the cart stands clear of buildings, doors, the boards, the vote and the start', async () => {
  const read = (f) => JSON.parse(readFileSync(new URL('../public/regions/another-seoul/' + f, import.meta.url)));
  const map = await loadRegionMap(read('region.json'), async (f) => read(f));
  const walls = new CollisionMap([...map.buildings, ...(map.blockers || [])]);
  const zone = read('zones.json').zones.find((z) => z.voteAt && z.boardsAt);
  const stand = cart.cartPoint(cart.CART_STAND.x, cart.CART_STAND.z), far = (a, b, p = stand) => Math.hypot(a - p.x, b - p.z);
  for (const p of [cart.CART_SPOT, stand, ...cart.cartFootprints().flat().map(([x, z]) => ({ x, z }))]) assert.equal(walls.blocked(p.x, p.z, 2 * PEOPLE_K), false);
  for (const s of read('stores.json').stores) if (s.at) assert.ok(far(...s.at) > 3, s.id);
  for (const [b, x, z] of zone.boardsAt) assert.ok(far(x, z) > 2.4, `the ${b} board: ${far(x, z).toFixed(1)} m`);
  assert.ok(far(...zone.voteAt.slice(0, 2)) > 3.5, 'the vote');
  assert.ok(far(-4, 42) > 4 && far(-4, 42) < 12, 'seen from the start');
});
