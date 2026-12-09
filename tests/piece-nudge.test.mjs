// The arrows that move a chosen piece of furniture a little (core/piece-nudge.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { NUDGE, CELL, nudgeStep, nudged, nudgeTo, cellSnap, carrySide } from '../src/core/piece-nudge.js';

test('an arrow moves the piece the way it points on screen, along one room axis', () => {
  // The camera looks toward -z (into the room from the door side).
  assert.deepEqual(nudgeStep(0.1, -1, 'up'), [0, -NUDGE]);
  assert.deepEqual(nudgeStep(0.1, -1, 'down'), [0, NUDGE]);
  assert.deepEqual(nudgeStep(0.1, -1, 'right'), [NUDGE, 0]);
  assert.deepEqual(nudgeStep(0.1, -1, 'left'), [-NUDGE, 0]);
  // Looking toward +x: "up" is +x, "right" is +z.
  assert.deepEqual(nudgeStep(1, 0.4, 'up'), [NUDGE, 0]);
  assert.deepEqual(nudgeStep(1, 0.4, 'right'), [0, NUDGE]);
  // Looking toward +z: right is -x.
  assert.deepEqual(nudgeStep(0, 1, 'right'), [-NUDGE, 0]);
  assert.deepEqual(nudgeStep(0, -1, 'sideways'), [0, 0]);
  for (const a of ['up', 'down', 'left', 'right']) { const [x, z] = nudgeStep(-0.7, 0.71, a); assert.equal(Math.abs(x) + Math.abs(z), NUDGE); }
});

test('a nudged piece lands on the quarter-metre marks, like a carried one', () => {
  assert.equal(NUDGE, 0.25, 'Yozi 2026-12-02: half a floor square');
  assert.equal(nudged(1.25, 0.25), 1.5);
  assert.equal(nudged(1.31, 0.25), 1.5);
  assert.equal(nudged(-2, -0.25), -2.25);
});

test('a piece against a wall moves sideways, and a nudge toward the wall stops at it', () => {
  // A bed against the back wall of a 9 m deep room: its middle stands at -3.47, off the marks.
  assert.equal(nudgeTo(-3.47, 0, -3.47, 3.47), -3.47, 'the axis that does not move is left alone');
  assert.equal(nudgeTo(-3.47, 0.25, -3.47, 3.47), -3.25, 'off the wall, onto the marks');
  assert.equal(nudgeTo(-3.25, -0.25, -3.47, 3.47), -3.47, 'back to the wall, not into it');
  assert.equal(nudgeTo(-3.47, -0.25, -3.47, 3.47), -3.47, 'at the wall: no further');
  assert.equal(nudgeTo(1, 0.25, -3, 3), 1.25);
  assert.equal(nudgeTo(1, 0.25, 2, -2), 1, 'too big for the room this way: it stays');
});

test('a carried piece goes one floor square at a time, its edge on the floor\'s lines', () => {
  assert.equal(CELL, 0.5, 'Yozi 2026-12-05: a square for each move');
  // A 1.3 m wide piece in a 9 m room: the lines start at the wall, -4.5.
  const half = 0.65, wall = -4.5;
  const at = cellSnap(0.1, half, wall);
  assert.ok(Math.abs(((at - half - wall) / CELL) % 1) < 1e-9, 'its edge is on a line: ' + at);
  assert.equal(cellSnap(at + 0.3, half, wall, at), at, 'a small step of mine: it stays');
  assert.ok(Math.abs(cellSnap(at + 0.4, half, wall, at) - (at + 0.5)) < 1e-9, 'well into the next square: it jumps one square');
  assert.ok(Math.abs(cellSnap(at - 1.1, half, wall, at) - (at - 1)) < 1e-9);
  // The arrows then move it half a square, still on the lines or midway.
  const n = nudgeTo(at, 0.25, -9, 9, NUDGE, wall + half);
  assert.ok(Math.abs(n - (at + 0.25)) < 1e-9, 'exactly half a square: ' + (n - at));
  assert.ok(Math.abs(nudgeTo(wall + half + 0.03, 0.25, wall + half + 0.03, 9, NUDGE, wall + half) - (wall + half + 0.25)) < 1e-9, 'off the wall onto the marks');
});

test('a carried piece keeps one side of me, the nearest of four', () => {
  assert.deepEqual(carrySide(0), { ux: 0, uz: 1 });
  assert.deepEqual(carrySide(Math.PI), { ux: 0, uz: -1 });
  assert.deepEqual(carrySide(Math.PI / 2 - 0.3), { ux: 1, uz: 0 });
  assert.deepEqual(carrySide(-Math.PI / 2 + 0.3), { ux: -1, uz: 0 });
});
