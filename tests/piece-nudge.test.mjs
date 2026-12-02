// The arrows that move a chosen piece of furniture a little (core/piece-nudge.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { NUDGE, nudgeStep, nudged } from '../src/core/piece-nudge.js';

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
