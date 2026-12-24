import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AURORA_SLOT, CALL, SHOW, auroraAt } from '../src/core/aurora.js';

test('the northern lights come once in a quarter of an hour, short, the same for everyone', () => {
  const T0 = Math.floor(Date.UTC(2026, 11, 24, 12) / AURORA_SLOT) * AURORA_SLOT;
  let shown = 0;
  for (let i = 0; i < 40; i++) {
    let on = 0, begins = 0, was = null;
    for (let t = 0; t < AURORA_SLOT; t += 1000) {
      const a = auroraAt(T0 + i * AURORA_SLOT + t);
      if (a) { on++; if (!was) begins++; assert.ok(a.power >= 0 && a.power <= 1 && a.flare <= 1); }
      was = a;
    }
    assert.equal(begins, 1); assert.ok(Math.abs(on - CALL - SHOW) <= 1); shown += on;
  }
  assert.ok(shown / (40 * AURORA_SLOT / 1000) < 0.13, 'most of the time only stars');
});

test('it calls first, then rises, flares and goes without a jump', () => {
  const a = auroraAt(auroraStart()), at = (s) => auroraAt(a.start + s * 1000);
  assert.ok(at(5).call > 0.9 && at(5).power === 0);
  assert.ok(at(CALL + 25).power > 0.99 && at(CALL + 25).flare === 0 && at(CALL + 55).flare === 1);
  for (let s = 0; s < CALL + SHOW - 0.1; s += 0.1) assert.ok(Math.abs(at(s + 0.1).power - at(s).power) < 0.02);
  assert.ok(at(CALL + SHOW - 0.05).power < 0.01);
});
function auroraStart() { const T0 = Date.UTC(2026, 11, 24, 12); for (let t = 0; ; t += 1000) if (auroraAt(T0 + t)) return T0 + t; }
