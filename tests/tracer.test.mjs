import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ITEMS } from '../src/core/inventory.js';
import { BOOTS, PALETTES } from '../src/data/appearance.js';
import pack from '../src/data/characters/kaykit2.js';

const stores = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/stores.json', import.meta.url))).stores;
const tracer = stores.find((s) => s.id === 'tracer');
const wool = stores.find((s) => s.id === 'wool-boots');
const COLORS = ['black', 'beige', 'brown', 'gray'];
const PRICE = { crop: 500000, long: 900000, ugg: 150000, fleece: 120000 };
const onYmj = ([x, z]) => { const [a, b] = [[-138.6, 8], [163, 120.7]]; return Math.abs((x - a[0]) * (b[1] - a[1]) - (z - a[1]) * (b[0] - a[0])) / Math.hypot(b[0] - a[0], b[1] - a[1]); }; // from Yeonmujang-gil in map.json

// Yozi 2026-12-18: a new shop, Tracer (트레이서), sells cropped and long
// shearling jackets (무스탕) in black, beige, dark brown and grey; another,
// Wool & Boots, sells boa fleece jackets (양털 후리스) with the sheepskin
// boots (어그 부츠) in beige and grey. Kept for good (not limited), dear on
// purpose, with the design to match. The Christmas pop-ups stay as they are.
test('Tracer and Wool & Boots sell on Yeonmujang-gil, for good', () => {
  for (const s of [tracer, wool]) {
    assert.ok(s && s.category === 'fashion' && !s.district, s?.id + ' in Seongsu');
    assert.ok(onYmj(s.at) < 10, `${s.id} ${onYmj(s.at).toFixed(1)} m from Yeonmujang-gil`);
  }
  assert.deepEqual(tracer.products.map((p) => p.item).sort(), ['crop', 'long'].flatMap((cut) => COLORS.map((c) => `outfit-mustang-${cut}-${c}`)).sort());
  assert.deepEqual(wool.products.map((p) => p.item).sort(), ['outfit-fleece-ivory', 'outfit-fleece-mocha', 'shoes-ugg-beige', 'shoes-ugg-gray']);
  for (const p of [...tracer.products, ...wool.products]) {
    const it = ITEMS[p.item];
    const price = PRICE[/mustang-(crop|long)|(fleece)|(ugg)/.exec(p.item).slice(1).find(Boolean)];
    assert.equal(p.price, price, p.id);
    assert.equal(it.price, price, p.id);
    assert.ok(!it.secs, p.id + ' is not limited-time');
    assert.ok(p.name.ko && p.name.en && p.name.ja && p.name.zh, p.id);
  }
  assert.ok(PRICE.long > ITEMS['outfit-coat-camel'].price, 'dearer than the wool coat');
});

test('the shearling has fleece trim, cropped or long with a tie belt', () => {
  for (const cut of ['crop', 'long']) {
    const tops = COLORS.map((c) => pack.models[`mustang-${cut}-${c}`]);
    for (const m of tops) {
      assert.ok(m?.wear.outfit.fur, 'fleece collar and front');
      assert.equal(m.wear.outfit.fur, m.wear.outfit.cuff, 'fleece cuffs');
      assert.equal(!!m.wear.outfit.coat, cut === 'long');
      assert.equal(!!m.wear.outfit.belt, cut === 'long');
    }
    assert.equal(new Set(tops.map((m) => m.wear.colors.top)).size, 4);
  }
  assert.ok(pack.models['mustang-crop-black'].wear.outfit.hem > pack.models.basic.wear.outfit.hem, 'cropped: shorter than a T-shirt');
});

test('the boa fleece is ridged, with a chest pocket in its trim colour', () => {
  for (const c of ['ivory', 'mocha']) {
    const o = pack.models['fleece-' + c].wear.outfit;
    assert.ok(o.boa && o.zip && o.patch === o.cuff, c);
  }
});

test('the sheepskin boots are boots', () => {
  for (const c of ['ugg-beige', 'ugg-gray']) {
    assert.ok(BOOTS.has(c) && PALETTES.shoes[c] != null, c);
    assert.equal(ITEMS['shoes-' + c].wear.shoes, c);
  }
});
