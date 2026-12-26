// The ads over the taxi ride's screen (src/game/taxi-ad.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { FIRST_AD, adStart } from '../src/game/taxi-ad.js';
import { CAMPAIGNS, slideAt } from '../src/game/shop-ads.js';

test('a ride shows two items: one, then the next from halfway', () => {
  const n = CAMPAIGNS.fashion.slides.length;
  for (let s = 0; s < n; s++) {
    const at = (t) => slideAt(adStart(s) + t, n);
    assert.deepEqual(at(0), { i: s, k: 1 }, 'the first is there at once');
    assert.equal(at(FIRST_AD - 0.01).i, s);
    assert.equal(at(FIRST_AD + 0.01).i, (s + 1) % n);
    assert.equal(at(5.6).i, (s + 1) % n);
  }
});
test('the large picture is there', () => assert.ok(existsSync(new URL('../public/ads/fashion-winter-2x.webp', import.meta.url))));
