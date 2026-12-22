import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ITEMS } from '../src/core/inventory.js';
import { SKIRTS } from '../src/data/skirts.js';
import pack from '../src/data/characters/kaykit2.js';

const stores = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/stores.json', import.meta.url))).stores;
const shop = stores.find((s) => s.id === 'wild-neon');

// Yozi 2026-12-22 "홍대 신상 자켓 … 치마디자인도": Wild Neon in Hongdae adds
// leather rider jackets (black, wine) and two new skirt shapes, a leather
// mini in the jackets' colours and a cargo mini; kept for good.
test('Wild Neon sells the rider jackets and the new skirts, for good', () => {
  const want = { 'outfit-rider-black': 350000, 'outfit-rider-wine': 350000, 'skirt-leather-mini-black': 80000, 'skirt-leather-mini-wine': 80000, 'skirt-cargo-mini-khaki': 60000, 'skirt-cargo-mini-black': 60000 };
  for (const [item, price] of Object.entries(want)) {
    const p = shop.products.find((q) => q.item === item);
    assert.ok(p, item);
    assert.equal(p.price, price, item);
    assert.equal(ITEMS[item].price, price, item);
    assert.ok(!ITEMS[item].secs, item + ' is not limited-time');
    assert.ok(p.name.ko && p.name.en && p.name.ja && p.name.zh, item);
  }
});

test('the rider jacket: zipped off-centre, lapels, a belt with a buckle, at the usual length', () => {
  for (const c of ['black', 'wine']) {
    const o = pack.models['rider-' + c].wear.outfit;
    assert.ok(o.rider && o.lapel && o.belt && o.buckle && o.closed, c);
    assert.equal(o.hem, pack.models.basic.wear.outfit.hem, 'not cropped shorter (Yozi 2026-12-10)');
  }
  assert.equal(SKIRTS['leather-mini-wine'].pattern, 'leather');
});
