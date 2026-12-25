// The ground floors of the made walls at the 1/4 size (core/ground-floors.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groundOf, layerOf, paintGround, GROUNDS, GROUND_LIT, GROUND_SHIFT, LOBBY, SIDE, WINDOWS } from '../src/core/ground-floors.js';

test('a ground floor by what the building is', () => {
  assert.equal(groundOf({ bays: 0 }), 0);
  assert.equal(groundOf({ bays: 1, r: 0.1 }), SIDE);
  assert.equal(groundOf({ bays: 4, shop: true, tall: true }), WINDOWS); // (the shop's own door is drawn on it)
  assert.equal(groundOf({ bays: 4, tall: true, r: 0.9 }), LOBBY);
  for (let r = 0; r < 1; r += 0.05) { const g = groundOf({ bays: 3, r }); assert.ok(g >= 1 && g <= GROUNDS); assert.equal(layerOf(17 + g * GROUND_SHIFT), 17); }
  assert.ok(17 + GROUNDS * GROUND_SHIFT < 256); // (a byte a corner)
});

test('every ground floor stays inside its two bays, and lights only there', () => {
  for (let k = 1; k <= GROUNDS; k++) {
    paintGround((c, x, y, w, h) => assert.ok(x >= 0 && y >= 0 && x + w <= 128.01 && y + h <= 128.01, `${k}: ${x},${y},${w},${h}`), k);
    for (const [x, y, w, h] of GROUND_LIT[k]) assert.ok(x >= 0 && x + w <= 128 && y >= 0 && y + h <= 64);
  }
});
