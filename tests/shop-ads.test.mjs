import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { ITEMS } from '../src/core/inventory.js';
import { quarterHeights } from '../src/core/world-scale.js';
import { screenSpot, wallNear } from '../src/core/wall-screen.js';
import { applyQuarter } from '../src/game/quarter-map.js';
import { adLang, adLetters, CAMPAIGNS, SLIDE, slideAt } from '../src/game/shop-ads.js';

const R = new URL('../public/regions/another-seoul/', import.meta.url);
const load = (f) => JSON.parse(readFileSync(new URL(f, R)));
const region = load('region.json'), { stores } = load('stores.json');

test('an ad shows only what its shop sells, with words in every ad language', () => {
  for (const [name, c] of Object.entries(CAMPAIGNS)) {
    assert.ok(existsSync(new URL('../public/' + c.sheet, import.meta.url)), c.sheet);
    assert.ok(region.screens.some((s) => s.ad === name), `${name} is on a screen`);
    for (const s of c.slides) {
      const shop = stores.find((x) => x.id === s.shop);
      assert.ok(ITEMS[s.item] && shop?.products.some((p) => p.item === s.item && p.price === ITEMS[s.item].price), `${s.shop} sells ${s.item}`);
      for (const l of ['en', 'ko', 'ja', 'zh']) assert.match(s.head[l], /^[^*]+\*[^*]+\*$/, `${s.item} ${l}`); // (two parts: a row each on a tall screen)
    }
  }
});

test("the ads' fonts have the letters in use (else run scripts/shop-ads/cut-fonts.py)", () => {
  const cut = JSON.parse(readFileSync(new URL('../public/ads/fonts/letters.json', import.meta.url)));
  for (const [id, letters] of Object.entries(adLetters(stores))) for (const c of letters) assert.ok(cut[id].includes(c), `${id}: ${c}`);
});

test('the slides go round, and other languages read English', () => {
  assert.deepEqual([slideAt(0, 5).i, slideAt(SLIDE + 1, 5).i, slideAt(SLIDE * 5, 5).i], [0, 1, 0]);
  assert.equal(slideAt(SLIDE + 1, 5).k, 1);
  assert.deepEqual([adLang('ko'), adLang('fr')], ['ko', 'en']);
});

test("Hongdae's clothes screens hang on the 1/4 city's walls, inside them", () => {
  const d = region.districts.find((x) => x.id === 'hongdae');
  const map = { buildings: [], roads: [] };
  applyQuarter(map, 'hongdae', load('quarter/hongdae.json'), d.offset);
  quarterHeights(map.buildings);
  const own = region.screens.filter((s) => s.wall);
  assert.equal(own.length, 2);
  for (const sc of own) {
    const w = wallNear(map.buildings, sc.at[0], sc.at[1], sc.wall), s = screenSpot(w, sc);
    assert.ok(w.d < 1, `${w.d} m from its wall`);
    assert.ok(s.w <= w.len && s.y >= 0.7 && s.y + s.h < w.h, 'on the wall');
    assert.ok(s.w > 2.4 && s.h > 2.4, 'big enough to read');
  }
});
