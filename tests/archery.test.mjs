import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  fly, pitchForCentre, speedFor, shake, releaseKick, roundWind, roundResult,
  RANGE, TARGET_H, TARGET_W, ARROWS, HOLD_EASY, SCALE, toGameM,
} from '../src/core/archery.js';

test('a full draw at the right pitch flies a real high arc into the target', () => {
  const p = pitchForCentre(1);
  const deg = (p * 180) / Math.PI;
  assert.ok(deg > 12 && deg < 22, `pitch ${deg}`);
  const r = fly({ pitch: p }, 1);
  assert.equal(r.hit, true);
  assert.ok(Math.abs(r.at.y - TARGET_H / 2) < 0.05);
  assert.ok(r.t > 2.4 && r.t < 3.6, `flight ${r.t}s`);
  const top = Math.max(...r.path.map((q) => q[1]));
  assert.ok(top > 8 && top < 20, `apex ${top} m`);
});

test('no sight: small errors in pitch, yaw or draw miss the 2 × 2.67 m target', () => {
  const p = pitchForCentre(1);
  assert.equal(fly({ pitch: p + 0.012 }).hit, false); // over the top
  assert.equal(fly({ pitch: p - 0.012 }).hit, false); // short
  assert.equal(fly({ pitch: p, yaw: 0.01 }).hit, false);
  assert.equal(fly({ pitch: p, draw: 0.9 }).hit, false); // not a full draw
  assert.ok(speedFor(1.3) === speedFor(1));
});

test('side wind drifts the arrow, so the archer has to aim off', () => {
  const p = pitchForCentre(1);
  const r = fly({ pitch: p, wind: 3 });
  assert.ok(r.at.x > TARGET_W / 2, `drift ${r.at.x}`);
  assert.ok(fly({ pitch: p, wind: -1 }).at.x < 0);
  // aiming into the wind brings it back
  let best = Infinity;
  for (let y = -0.03; y <= 0; y += 0.001) best = Math.min(best, Math.abs(fly({ pitch: p, yaw: y, wind: 3 }).at.x));
  assert.ok(best < 0.1);
});

test('a missed arrow flies on and lands behind the target; same shot, same flight', () => {
  const p = pitchForCentre(1);
  const over = fly({ pitch: p + 0.03 });
  assert.equal(over.hit, false);
  assert.ok(over.z > RANGE);
  assert.deepEqual(fly({ pitch: p, wind: 1.3, yaw: -0.004 }).at, fly({ pitch: p, wind: 1.3, yaw: -0.004 }).at);
});

test('arms hold still at first and shake when a full draw is held too long', () => {
  const mag = (s) => Math.hypot(s.pitch, s.yaw);
  let calm = 0, long = 0;
  for (let t = 0; t < HOLD_EASY; t += 0.05) calm = Math.max(calm, mag(shake(t)));
  for (let t = HOLD_EASY + 3; t < HOLD_EASY + 4; t += 0.05) long = Math.max(long, mag(shake(t)));
  assert.ok(calm < 0.003);
  assert.ok(long > 0.01);
  assert.ok(Math.abs(releaseKick(0, () => 1)) < Math.abs(releaseKick(1, () => 1)));
});

test('a round is five arrows; wind is replayable; five hits is 몰기', () => {
  assert.equal(ARROWS, 5);
  assert.deepEqual(roundWind(7), roundWind(7));
  assert.equal(roundWind(7).length, 5);
  for (const w of roundWind(99)) assert.ok(Math.abs(w) <= 4);
  assert.deepEqual(roundResult([1, 1, 0, 1, 1]), { hits: 4, molgi: false });
  assert.deepEqual(roundResult([1, 1, 1, 1, 1]), { hits: 5, molgi: true });
  assert.equal(toGameM(RANGE), RANGE * SCALE);
});
