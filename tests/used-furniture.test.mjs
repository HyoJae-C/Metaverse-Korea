import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Receipts } from '../src/core/resale.js';

// Hwanghak Used Furniture (Yozi 2026-12-03): sell spare home pieces, buy
// others' (not on Potato Market mats: Yozi, too much there).
const mem = () => {
  const m = new Map();
  return { m, get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
};
globalThis.localStorage = mem();
const { Inventory, ITEMS, canHaveMany } = await import('../src/core/inventory.js');
const { furnitureById, FURNITURE } = await import('../src/core/furniture.js');
const { placedCounts, sellableFurniture, spareReceipt, furniturePrices, furnitureRackRows } = await import('../src/core/used-furniture.js');
const STORES = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/stores.json', import.meta.url), 'utf8')).stores;
const prices = furniturePrices(STORES);
const chair = Object.keys(ITEMS).find((id) => ITEMS[id].furniture && canHaveMany(id) && prices[id] && FURNITURE.some((f) => f.id === id && f.item === id));
const shirt = Object.keys(ITEMS).find((id) => ITEMS[id].wear && ITEMS[id].price > 0);

test('the shop stands in Dongmyo and every home piece for sale has one new price', () => {
  const shop = STORES.find((s) => s.id === 'hwanghak-used-furniture');
  assert.ok(shop?.usedFurniture && shop.district === 'dongmyo' && !shop.resale);
  for (const id of Object.keys(ITEMS).filter((x) => (ITEMS[x].furniture || ITEMS[x].lamp) && canHaveMany(x))) {
    const ps = new Set(STORES.flatMap((s) => (s.products || []).filter((p) => p.furniture === id).map((p) => p.price)));
    assert.ok(ps.size <= 1, `${id} has one price in the shops, so the second-hand stock can check it`);
  }
  assert.ok(chair);
});

test('only spare copies with a receipt can be sold; ones at home stay', () => {
  globalThis.localStorage = mem();
  const inv = new Inventory(), rc = new Receipts(localStorage);
  inv.addCopy(chair); rc.record(chair, 100000, 'op-1');
  inv.addCopy(chair); rc.recordCopy(chair, 100000, 'op-2');
  inv.addCopy(chair); // a third with no receipt (a prize)
  localStorage.setItem('mk.home.h1', JSON.stringify([{ id: chair, x: 0, z: 0, ry: 0 }, ['bed', 1, 1, 0]]));
  const placed = placedCounts(localStorage, furnitureById);
  assert.equal(placed[chair], 1);
  const [row] = sellableFurniture({ inventory: inv, items: ITEMS, receipts: rc, placed, canHaveMany, pct: 25 });
  assert.deepEqual(row, { id: chair, paid: 100000, coins: 25000, spare: 2, home: 1 });
  assert.equal(spareReceipt(rc, chair).op, 'op-2', 'the newest copy goes first');
  // All three at home: listed, but nothing to sell.
  localStorage.setItem('mk.home.h1', JSON.stringify([chair, chair, chair].map((id) => ({ id, x: 0, z: 0, ry: 0 }))));
  assert.equal(sellableFurniture({ inventory: inv, items: ITEMS, receipts: rc, placed: placedCounts(localStorage, furnitureById), canHaveMany, pct: 25 })[0].spare, 0);
  // Clothes and fish tanks are not furniture here.
  inv.add(shirt); rc.record(shirt, 30000, 'op-3');
  inv.add('tank-s'); rc.record('tank-s', 50000, 'op-4');
  assert.deepEqual(sellableFurniture({ inventory: inv, items: ITEMS, receipts: rc, placed: {}, canHaveMany, pct: 25 }).map((r) => r.id), [chair]);
});

test('a sold copy takes its own receipt with it', () => {
  globalThis.localStorage = mem();
  const rc = new Receipts(localStorage);
  rc.record(chair, 100000, 'a'); rc.recordCopy(chair, 90000, 'b'); rc.recordCopy(chair, 80000, 'c');
  rc.forgetCopy(chair, spareReceipt(rc, chair).i);
  assert.deepEqual(rc.ops(chair), ['a', 'b']);
  rc.forgetCopy(chair, 0);
  assert.deepEqual(rc.ops(chair), ['b']);
  assert.equal(rc.paid(chair), 90000);
  assert.equal(new Receipts(localStorage).copies(chair), 1, 'saved');
  rc.forgetCopy(chair, 0);
  assert.equal(rc.get(chair), null);
});

test('the second-hand stock shows home pieces only at their real new price', () => {
  const p = prices[chair];
  const rows = [
    { item: chair, list: p, price: Math.ceil(p * 0.4), n: 2 },
    { item: chair, list: p - 1000, price: 100, n: 1 }, // passed off as another piece
    { item: shirt, list: ITEMS[shirt].price, price: 100, n: 1 }, // clothes: the vintage shops' rack
    { item: 'tank-s', list: 50000, price: 20000, n: 1 },
  ];
  assert.deepEqual(furnitureRackRows(rows, ITEMS, prices, canHaveMany), [{ item: chair, list: p, price: Math.ceil(p * 0.4), n: 2, have: false }]);
});


test('the shop floor: sold pieces first, the most copies first, then the shop\'s own; clear of the counter', async () => {
  const { shopLayout, stockSpots, SHOP_PIECES } = await import('../src/game/used-furniture-room.js');
  const { ROOM_SIZES } = await import('../src/core/interior.js');
  const shop = STORES.find((s) => s.id === 'hwanghak-used-furniture');
  const { w, d } = ROOM_SIZES[shop.size];
  assert.equal(shop.size, 'large');
  const spots = stockSpots(w, d);
  assert.ok(spots.length >= 18 && spots.every(([x, z]) => Math.abs(x) < w / 2 - 1 && z < d / 2 - 4.5));
  const lay = shopLayout(w, d, [{ item: chair, n: 1 }, { item: 'f-gaming-chair', n: 4 }]);
  assert.deepEqual(lay.slice(0, 2).map((p) => [p.id, p.n]), [['f-gaming-chair', 4], [chair, 1]]);
  assert.equal(lay.length, Math.min(spots.length, new Set(['f-gaming-chair', chair, ...SHOP_PIECES.map(([id]) => id)]).size), 'filled with the shop\'s own pieces');
  assert.ok(lay.slice(2).every((p) => SHOP_PIECES.some(([id]) => id === p.id)));
  assert.ok(SHOP_PIECES.every(([id]) => furnitureById(id)), 'the shop\'s own pieces exist');
  assert.equal(shopLayout(w, d, Array.from({ length: 40 }, (_, i) => ({ item: SHOP_PIECES[i % SHOP_PIECES.length][0], n: 1 }))).length, spots.length);
});
