import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.location = { search: '', hostname: 'moduseoul.com', href: 'https://moduseoul.com/' }; // (the 1/4 size)
const { CAM_K, LEGS, ON_FOOT, PEOPLE_K } = await import('../src/core/world-scale.js');
const { MotionSound, STEP_GAP, STREET_STEP_GAP } = await import('../src/core/motion-sound.js');

// Yozi 2026-12-27: it should look less fast.  Running a quarter slower again 2026-12-29.
test('the small people: the camera a little back, the legs quicker, the speeds lower', () => {
  const m = CAM_K * PEOPLE_K; // (in metres where it was behind the people at 25%, whatever their size)
  assert.ok(m > 0.34 && m < 0.41, `${m}`);
  assert.ok(LEGS.walk > LEGS.run && LEGS.run > 1 && LEGS.walk < 2);
  assert.deepEqual([ON_FOOT.walk, ON_FOOT.run], [2.25, 3.375]);
});

test('walking on the street sounds unhurried', () => {
  const steps = (small) => {
    let n = 0;
    const m = new MotionSound({ on: true, ctx: { state: 'running' } });
    m._step = () => { n++; };
    for (let t = 0; t < 60; t += 1 / 60) m.update(1 / 60, { walking: true, running: false, riding: 0, speed01: 0.54, small });
    return n / 60;
  };
  assert.ok(Math.abs(steps(false) - 1 / STEP_GAP.walk) < 0.15);
  assert.ok(Math.abs(steps(true) - 1 / STREET_STEP_GAP.walk) < 0.15);
  assert.ok(STREET_STEP_GAP.walk > STEP_GAP.walk && STREET_STEP_GAP.run < STREET_STEP_GAP.walk);
});
