import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ITEMS } from '../src/core/inventory.js';
import { TIMED_SECS } from '../src/data/wearables.js';
import { accessory, BOOTS, PALETTES } from '../src/data/appearance.js';
import pack from '../src/data/characters/kaykit2.js';
import { sellable } from '../src/core/resale.js';

const stores = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/stores.json', import.meta.url))).stores;
const popA = stores.find((s) => s.id === 'popup-a');
const COLORS = ['black', 'beige', 'brown', 'gray'];
const PRICE = { crop: 50000, long: 60000, ugg: 40000 };

// Yozi 2026-11-23: season goods sell at the Seongsu pop-ups. Pop-up A had the
// autumn line (caps and trench coats); from 2026-12-18 it is the winter
// pop-up: cropped and long shearling jackets (무스탕) in black, beige, dark
// brown and grey, and sheepskin boots (어그 부츠) in beige and grey (Yozi).
test('Pop-up A sells the winter line on Yeonmujang-gil, limited-time', () => {
  assert.ok(popA && popA.category === 'popup' && !popA.district, 'in Seongsu');
  // on Yeonmujang-gil: within 10 m of its line in map.json
  const [a, b] = [[-138.6, 8], [163, 120.7]];
  const [x, z] = popA.at;
  const d = Math.abs((x - a[0]) * (b[1] - a[1]) - (z - a[1]) * (b[0] - a[0])) / Math.hypot(b[0] - a[0], b[1] - a[1]);
  assert.ok(d < 10, `${d.toFixed(1)} m from Yeonmujang-gil`);
  assert.equal(popA.size, 'large', 'ten goods need a large room (eight places in a medium one)');
  const ids = popA.products.map((p) => p.item).sort();
  const want = [...['crop', 'long'].flatMap((cut) => COLORS.map((c) => `outfit-mustang-${cut}-${c}`)), 'shoes-ugg-beige', 'shoes-ugg-gray'].sort();
  assert.deepEqual(ids, want);
  for (const p of popA.products) {
    const it = ITEMS[p.item];
    const price = PRICE[/mustang-(crop|long)/.exec(p.item)?.[1] || 'ugg'];
    assert.equal(p.price, price, p.id);
    assert.equal(it.price, price, p.id);
    assert.equal(it.secs, TIMED_SECS, p.id);
    assert.ok(p.name.ko && p.name.en && p.name.ja && p.name.zh && p.desc.ko, p.id);
  }
  assert.deepEqual(sellable(ids, ITEMS, { paid: () => 50000, get: () => ({}) }), [], 'not sold back');
});

test('the shearling jackets have fleece trim, cropped or to the knees', () => {
  for (const cut of ['crop', 'long']) {
    const tops = COLORS.map((c) => pack.models[`mustang-${cut}-${c}`]);
    for (const m of tops) {
      assert.ok(m?.wear.outfit.fur, 'fleece collar and front');
      assert.equal(m.wear.outfit.fur, m.wear.outfit.cuff, 'fleece cuffs');
      assert.equal(!!m.wear.outfit.coat, cut === 'long');
    }
    assert.equal(new Set(tops.map((m) => m.wear.colors.top)).size, 4);
  }
  assert.ok(pack.models['mustang-crop-black'].wear.outfit.hem > pack.models['basic'].wear.outfit.hem, 'cropped: shorter than a T-shirt');
});

test('the sheepskin boots are boots, and the autumn goods are still worn by those who have them', () => {
  for (const c of ['ugg-beige', 'ugg-gray']) {
    assert.ok(BOOTS.has(c) && PALETTES.shoes[c] != null, c);
    assert.equal(ITEMS['shoes-' + c].wear.shoes, c);
  }
  for (const c of ['beige', 'brown', 'navy']) {
    assert.ok(ITEMS['outfit-trench-' + c] && pack.models['trench-' + c], 'trench ' + c);
    for (const shape of ['newsboy', 'flatcap']) assert.equal(accessory('head', `${shape}-${c}`)?.shape, shape);
  }
});
