// What keeps the start short with ?scale=quarter: walls looked up by their
// box first, and Bukchon's houses made when you come near.
import test from 'node:test';
import assert from 'node:assert/strict';
import { boxAway } from '../src/core/geom.js';
import { nearestFacade } from '../src/core/storefronts.js';
import { wallNear } from '../src/core/wall-screen.js';
import { createLaterCells } from '../src/game/later-cells.js';

test('a box is never further than the walls in it', () => {
  const p = [[10, 0], [14, 3], [9, 6]];
  assert.equal(boxAway(11, 3, p), 0);
  assert.equal(boxAway(6, 3, p), 3);
  assert.equal(boxAway(17, 10, p), 5);
});

test('the nearest wall is the same one, with thousands of buildings far off', () => {
  const box = (x, z) => ({ p: [[x, z], [x + 9, z], [x + 9, z + 9], [x, z + 9]], h: 8 });
  const near = [box(20, 0), box(-30, 4), box(3, 25)], far = Array.from({ length: 3000 }, (_, i) => box(200 + (i % 60) * 12, 200 + Math.floor(i / 60) * 12));
  for (const [x, z] of [[0, 0], [12, 14], [-9, 30]]) {
    assert.deepEqual(nearestFacade([...far, ...near], x, z), nearestFacade(near, x, z));
    assert.deepEqual(wallNear([...far, ...near], x, z), wallNear(near, x, z));
  }
});

test('blocks of houses are made once, the nearest first, and not past the fog', () => {
  const made = [], later = createLaterCells([50, 10, 900].map((x) => ({ x, z: 0, make: () => x })), (o) => made.push(o));
  for (let i = 0; i < 100; i++) later.update({ x: 0, z: 0 });
  assert.deepEqual([made, later.left], [[10, 50], 1]);
  for (let i = 0; i < 100; i++) later.update({ x: 800, z: 0 });
  assert.deepEqual([made, later.left], [[10, 50, 900], 0]);
});

test('a block made in steps takes a few of them a frame, and comes whole', () => {
  let clock = 0;
  const steps = function* () { for (let i = 0; i < 10; i++) { clock += 2; yield; } return 'block'; };
  const made = [], later = createLaterCells([{ x: 100, z: 0, make: steps }], (o) => made.push(o), undefined, () => clock);
  later.update({ x: 0, z: 0 });
  assert.ok(clock <= 4, `${clock} ms in one frame`);
  assert.deepEqual([made, later.left], [[], 1]);
  for (let i = 0; i < 10; i++) later.update({ x: 0, z: 0 });
  assert.deepEqual([made, later.left], [['block'], 0]);
});

test('a block far behind you is let go, and made again when you are back', () => {
  const made = [], gone = [], later = createLaterCells([{ x: 0, z: 0, make: () => 'a' }], (o) => made.push(o), undefined, undefined, (o) => gone.push(o));
  const at = (x) => { for (let i = 0; i < 100; i++) later.update({ x, z: 0 }); };
  at(0); at(500);
  assert.deepEqual([made, gone], [['a'], []]);
  at(700);
  assert.deepEqual([gone, later.left], [['a'], 1]);
  at(0);
  assert.deepEqual([made, later.left], [['a', 'a'], 0]);
});
