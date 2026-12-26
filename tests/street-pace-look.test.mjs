import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.location = { search: '', hostname: 'moduseoul.com', href: 'https://moduseoul.com/' }; // (the 1/4 size)
const { CAM_K, LEGS, ON_FOOT } = await import('../src/core/world-scale.js');
const { MotionSound, STEP_GAP } = await import('../src/core/motion-sound.js');

// Yozi 2026-12-27: the speeds stay, but it should look less fast.
test('the small people: the camera a little back, the legs quicker, the speeds as they were', () => {
  assert.ok(CAM_K > 0.95 && CAM_K < 1.15, `${CAM_K}`);
  assert.ok(LEGS.walk > LEGS.run && LEGS.run > 1 && LEGS.walk < 2);
  assert.deepEqual([ON_FOOT.walk, ON_FOOT.run], [2.75, 5.5]);
});

test('the footsteps are heard as often as the legs step', () => {
  const steps = (legs) => {
    let n = 0;
    const m = new MotionSound({ on: true, ctx: { state: 'running' } });
    m._step = () => { n++; };
    for (let t = 0; t < 60; t += 1 / 60) m.update(1 / 60, { walking: true, running: false, riding: 0, speed01: 0.54, legs });
    return n / 60;
  };
  assert.ok(Math.abs(steps(null) - 1 / STEP_GAP.walk) < 0.15);
  assert.ok(Math.abs(steps(LEGS) - LEGS.walk / STEP_GAP.walk) < 0.2);
});
