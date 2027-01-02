// Standing still without rubbish or jumps: the drawing order
// (core/draw-order.js) and the operators' board that says why (game/lag-check.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { drawOrder } from '../src/core/draw-order.js';
import { readGaps, withTasks, boardLines } from '../src/game/lag-check.js';
import { distSqToSeg } from '../src/core/collision.js';

const item = (id, z, material, { tint = false, clear = false } = {}) => ({ id, z, groupOrder: 0, renderOrder: 0, materialVariant: 2, material: { id: material }, object: { instanceColor: tint ? {} : null, geometry: { attributes: { color: { itemSize: clear ? 4 : 3 } } } } });
test('meshes of one material that need the same shader are drawn together, nearest first', () => {
  const list = [item(1, 1, 7, { tint: true }), item(2, 2, 7), item(3, 3, 7, { tint: true }), item(4, 4, 7), item(5, 0, 9), item(6, 5, 7, { clear: true }), item(7, 9, 3)].sort(drawOrder);
  assert.deepEqual(list.map((i) => i.id), [7, 2, 4, 1, 3, 6, 5]);
});
test('a mesh without a geometry colour, and equal depths, still have an order', () => {
  const a = item(1, 1, 7), b = item(2, 1, 7); a.object = {}; b.object = { geometry: { attributes: {} } };
  assert.ok(drawOrder(a, b) < 0); assert.ok(drawOrder(b, a) > 0);
});
test('the main picture uses it', () => assert.match(readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), /renderer\.setOpaqueSort\(drawOrder\)/));
test('distance to a street piece', () => {
  assert.equal(distSqToSeg(0, 3, [-5, 0], [5, 0]), 9);
  assert.equal(distSqToSeg(8, 4, [-5, 0], [5, 0]), 25);
  assert.equal(distSqToSeg(3, 4, [0, 0], [0, 0]), 25);
});

const even = (n, gap = 16.7, work = 5) => Array.from({ length: n }, (_, i) => ({ at: (i + 1) * gap, gap, work }));
test('the board: an even screen has no long waits', () => {
  assert.deepEqual(readGaps(even(100)), { hz: 60, late: 0, ours: 0, theirs: 0, worst: 17, lost: 0, work: 5 });
  assert.equal(readGaps(even(5)), null);
});
test('the board tells the game\'s own waits from the graphics card\'s', () => {
  const g = even(100); g[20] = { at: 1, gap: 100, work: 90 }; g[50] = { at: 2, gap: 200, work: 6 };
  const s = readGaps(g);
  assert.deepEqual([s.late, s.ours, s.theirs, s.worst], [2, 1, 1, 200]);
});
test('a long task between two frames is the game\'s', () => {
  const g = [{ at: 300, gap: 200, work: 5 }];
  assert.equal(withTasks(g, [{ startTime: 120, duration: 150 }])[0].work, 150);
  assert.equal(withTasks(g, [{ startTime: 400, duration: 150 }])[0].work, 5);
});
test('the lines say so in Korean and English, and when the sound can\'t be counted', () => {
  const s = readGaps(even(100)), more = { fps: 60, gpu: 'Card X', size: '100×50' };
  assert.match(boardLines(s, more).join('\n'), /60 Hz[^]*끊김 0번[^]*소리 끊김 모름[^]*Card X/);
  assert.match(boardLines(s, { ...more, holes: 3 }, false).join('\n'), /Sound breaks: 3/);
});
