// Something that turns up where you stand (the bungeoppang truck parking
// on you, Yozi 2026-12-19) must not shut you in: you can walk out of it,
// but not into anything else.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CollisionMap } from '../src/core/collision.js';

const box = (x0, z0, x1, z1, extra = {}) => ({ p: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], ...extra });

test('a truck that parks on you: you walk out', () => {
  let parked = false;
  const col = new CollisionMap([box(-2, -1, 2, 1, { low: true, off: () => !parked })]);
  assert.deepEqual(col.move(0, 0, 0.1, 0, 0.35), [0.1, 0]);
  parked = true;
  let x = 0;
  for (let i = 0; i < 40; i++) [x] = col.move(x, 0, 0.1, 0, 0.35);
  assert.ok(x > 2.35, 'out the side: ' + x);
  assert.equal(col.blocked(x, 0, 0.35), false);
});

test('stuck inside one thing, you still cannot walk into another', () => {
  const col = new CollisionMap([box(-2, -1, 2, 1), box(2.2, -3, 4, 3)]);
  const [x] = col.move(1.5, 0, 0.5, 0, 0.35);
  assert.equal(x, 1.5);
  assert.deepEqual(col.move(1.5, 0, -0.5, 0, 0.35), [1, 0]);
});

test('outside, walls stop you as before', () => {
  const col = new CollisionMap([box(-2, -1, 2, 1)]);
  assert.deepEqual(col.move(-3, 0, 0.8, 0, 0.35), [-3, 0]);
});
