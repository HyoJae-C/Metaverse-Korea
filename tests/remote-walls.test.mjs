// Other players drawn ahead of their last update (core/players.js drawnStep)
// must not end up inside a building (Yozi 2026-12-12: "people walk through
// walls and buildings").
import test from 'node:test';
import assert from 'node:assert/strict';
import { CollisionMap } from '../src/core/collision.js';

const el = () => ({ style: {}, className: '', textContent: '', remove() {}, append() {}, appendChild() {}, classList: { add() {}, remove() {}, toggle() {} }, setAttribute() {}, replaceChildren() {}, querySelector() { return null; } });
globalThis.document ??= { createElement: el };
const { drawnStep, STALE_S } = await import('../src/core/players.js');

const house = new CollisionMap([{ p: [[5, -5], [15, -5], [15, 5], [5, 5]] }]);
const blocked = (x, z, r) => house.blocked(x, z, r);

// Run toward the wall at 12 m/s; the last update came as they reached it.
function deepest(walls, frames = 120) {
  const target = { x: 4.6, z: 0 };
  let x = 4.6, z = 0, deep = 0;
  for (let i = 0; i < frames; i++) {
    [x, z] = drawnStep(x, z, target, 12, 0, i / 60, 1 - Math.exp(-10 / 60), walls);
    deep = Math.max(deep, x - 5);
  }
  return { deep, x };
}

test('running into a wall: drawn up to 4 m inside it before, now outside', () => {
  const before = deepest(null);
  assert.ok(before.deep > 3.5, `without walls they went ${before.deep.toFixed(1)} m in`);
  const now = deepest(blocked);
  assert.ok(now.deep <= 0, `drawn ${now.deep.toFixed(2)} m inside the wall`);
});

test('no update for a while: they have stopped, drawn where they said', () => {
  const { x } = deepest(null, 60 * (STALE_S + 1));
  assert.ok(Math.abs(x - 4.6) < 0.05, `still drawn at ${x.toFixed(2)}`);
});

test('a corner between two updates: eased round it, not through it', () => {
  // From the south side to the east side of the house's south-east corner.
  let x = 10, z = -5.6;
  const target = { x: 15.6, z: 0 };
  for (let i = 0; i < 90; i++) {
    [x, z] = drawnStep(x, z, target, 0, 0, 0.1, 1 - Math.exp(-10 / 60), blocked);
    assert.ok(!house.blocked(x, z, 0.29), `inside at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  }
  assert.ok(Math.hypot(x - 15.6, z) < 0.5, `ended at ${x.toFixed(1)}, ${z.toFixed(1)}`);
});

test('someone where the walls say they cannot be (a roof, flying) is drawn as before', () => {
  const target = { x: 10, z: 0 };
  const [x] = drawnStep(8, 0, target, 0, 0, 0.1, 0.5, blocked);
  assert.equal(x, 9);
  const flying = { x: 4.6, z: 0, fl: 1 };
  const [fx] = drawnStep(4.6, 0, flying, 12, 0, 0.3, 1, blocked);
  assert.ok(fx > 5);
});
