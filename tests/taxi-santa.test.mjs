import test from 'node:test';
import assert from 'node:assert/strict';
import { santaDriver } from '../src/game/taxi-car.js';

// The taxi driver wears a Santa hat from 1 to 30 December, Seoul days.
test('Santa hat days follow the Seoul calendar', () => {
  const kst = (s) => Date.parse(s + '+09:00');
  assert.equal(santaDriver(kst('2026-11-30T23:59:00')), false);
  assert.equal(santaDriver(kst('2026-12-01T00:00:00')), true);
  assert.equal(santaDriver(kst('2026-12-25T12:00:00')), true);
  assert.equal(santaDriver(kst('2026-12-30T23:59:00')), true);
  assert.equal(santaDriver(kst('2026-12-31T00:00:00')), false);
});
