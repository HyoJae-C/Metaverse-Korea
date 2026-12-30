// The camera goes up, not into your hair, in a narrow alley (game/alley-cam.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { alleyRise } from '../src/game/alley-cam.js';

const dist = 4, pitch = 0.42, want = Math.cos(pitch) * dist;
const at = (back, p = pitch) => { const rise = Math.sin(p) * dist * (back / want); return { rise, up: alleyRise({ back, want, dist, rise, pitch: p }) }; };

test('nothing behind you: as before', () => { const { rise, up } = at(want); assert.equal(up, rise); });
test('a wall close behind: higher, but not straight down', () => {
  const { rise, up } = at(0.7);
  assert.ok(up > rise * 3 && up <= 0.7 * 1.8 + 1e-9);
  assert.ok(Math.hypot(0.7, up) > 1.4);
});
test('it rises evenly as the wall comes nearer', () => {
  let last = at(want).up;
  for (let b = want; b > 0.7; b -= 0.02) { const { up } = at(b); assert.ok(Math.abs(up - last) < 0.15, `${b}`); last = up; }
});
test('looking up at something is left alone', () => { const { rise, up } = at(0.7, 0.05); assert.equal(up, rise); });
test('an ordinary street: a house half the way back does not send it up (Yozi 2026-12-30)', () => {
  for (const share of [0.9, 0.7, 0.5]) { const { rise, up } = at(want * share); assert.ok(up - rise < 1e-9, `${share}`); }
});
