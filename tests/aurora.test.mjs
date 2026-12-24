import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AURORA_SLOT, CALL, SHOW, auroraAt, auroraStart } from '../src/core/aurora.js';
import { santaAt, santaSpot, FLIGHT, HO } from '../src/core/arctic-santa.js';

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
  const a = auroraAt(anyStart()), at = (s) => auroraAt(a.start + s * 1000);
  assert.ok(at(5).call > 0.9 && at(5).power === 0);
  assert.ok(at(CALL + 25).power > 0.99 && at(CALL + 25).flare === 0 && at(CALL + 55).flare === 1);
  for (let s = 0; s < CALL + SHOW - 0.1; s += 0.1) assert.ok(Math.abs(at(s + 0.1).power - at(s).power) < 0.02);
  assert.ok(at(CALL + SHOW - 0.05).power < 0.01);
});
function anyStart() { const T0 = Date.UTC(2026, 11, 24, 12); for (let t = 0; ; t += 1000) if (auroraAt(T0 + t)) return T0 + t; }

test('Santa crosses the sky once a show, as the lights fade, and is gone before the next slot', () => {
  for (let k = 2000000; k < 2000020; k++) {
    const t0 = auroraStart(k), up = [];
    for (let s = 0; s < 170; s++) if (santaAt(t0 + s * 1000) != null) up.push(s);
    assert.ok(up.length >= FLIGHT - 1 && up.length <= FLIGHT + 1);
    assert.ok(auroraAt(t0 + up[0] * 1000).power > 0.6, 'the lights are still up as he comes');
    assert.equal(auroraAt(t0 + up.at(-1) * 1000), null);
    assert.ok(t0 + (up.at(-1) + 5) * 1000 < (k + 1) * AURORA_SLOT);
  }
  const d = (t) => { const p = santaSpot(t); return Math.hypot(p.x, p.y, p.z); };
  assert.ok(d(HO) < 75 && d(0) > 150 && d(FLIGHT) > 350, `${d(0)} ${d(HO)} ${d(FLIGHT)}`);
});
