import test from 'node:test';
import assert from 'node:assert/strict';
import { vanStop } from '../src/core/van-stop.js';

// An alley 3 m wide in front of the door (out is +z): walls behind the door and across.
const alley = (x, z, r) => z - r < -0.5 || z + r > 2.8;
const size = { len: 1.8, wide: 0.8, gap: 0.92, drive: 10, clear: 2.5 };

test('the van stops in the alley, not in the building across', () => {
  const s = vanStop({ door: { x: 0, z: 0 }, fx: 0, fz: 1, blocked: alley, ...size });
  assert.ok(s);
  assert.ok(!alley(s.mx, s.mz, 0.35) && !alley(s.vx, s.vz, 0.4));
  assert.ok(Math.hypot(s.mx, s.mz) >= size.clear, 'past the shop door button');
});

test('it takes the other side when one is walled, and none when there is no room', () => {
  const s = vanStop({ door: { x: 0, z: 0 }, fx: 0, fz: 1, blocked: (x, z, r) => alley(x, z, r) || x - r < -1, ...size });
  assert.ok(s.mx > 0 && s.ux > 0);
  assert.equal(vanStop({ door: { x: 0, z: 0 }, fx: 0, fz: 1, blocked: () => true, ...size }), null);
});
