import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ITEMS } from '../src/core/inventory.js';
import { skirtById } from '../src/data/skirts.js';
import pack from '../src/data/characters/kaykit2.js';

const stores = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/stores.json', import.meta.url))).stores;
const SOLD = {
  monoroom: ['liner-olive', 'liner-black', 'raccoon-white'], 'gwajam-club': ['nordic-red', 'nordic-navy'],
  'denim-lab': ['shacket-red', 'shacket-camel'], 'haneul-dept': ['shell-teal', 'shell-orange'],
};

// Yozi 2026-12-27: new clothes go in shops already open, two colours a shape.
test('the winter tops are sold for good, at the price in the bag, and can be tried on', () => {
  for (const [shop, tops] of Object.entries(SOLD)) for (const id of tops) {
    const p = stores.find((s) => s.id === shop).products.find((q) => q.item === 'outfit-' + id), it = ITEMS['outfit-' + id];
    assert.ok(p, `${shop} sells ${id}`);
    assert.equal(p.price, it.price, id);
    assert.ok(!it.secs, id + ' is not limited-time');
    for (const l of ['en', 'ko', 'ja', 'zh']) assert.equal(p.name[l], it.name[l], `${id} ${l}`);
    assert.equal(p.tryOn.model, id);
    const o = pack.models[id].wear.outfit;
    if (o.print) assert.ok(skirtById(o.print), `${id}: its print exists`);
  }
});

test('the raccoon puffer is one garment whose own hood goes up and down', () => {
  const m = pack.models['raccoon-white'];
  assert.ok(m.ownHood && m.hood && m.wear.outfit.furTrim);
});
