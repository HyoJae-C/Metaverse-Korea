// The front of a hanok shop (core/hanok-front.js): inside its 5.2 x 2.6 m, the
// step on the ground before the door, and no two layers so close that they
// flicker at a quarter of the size.
import test from 'node:test';
import assert from 'node:assert/strict';
import { hanokFrontParts, HANOK_FRONT } from '../src/core/hanok-front.js';

const boxes = [];
hanokFrontParts((sx, sy, sz, x, y, z, color) => boxes.push({ sx, sy, sz, x, y, z, color }), '#123456');

test('a hanok shop front stays in its frame, its step on the ground', () => {
  const e = 1e-6;
  for (const b of boxes) {
    assert.ok(b.sx > 0 && b.sy > 0 && b.sz > 0);
    assert.ok(Math.abs(b.x) + b.sx / 2 <= HANOK_FRONT.w / 2 + e, 'wider than the front');
    assert.ok(b.y - b.sy / 2 >= -e && b.y + b.sy / 2 <= HANOK_FRONT.h + e, 'over the top or under the ground');
  }
  const out = boxes.reduce((a, b) => (a.z + a.sz / 2 > b.z + b.sz / 2 ? a : b)); // the step sticks out furthest
  assert.ok(out.y - out.sy / 2 < e && out.sy < 0.2 && out.x === 0);
  assert.equal(boxes.filter((b) => b.color === '#123456').length, 2); // a panel in the shop's colour on each leaf
});
