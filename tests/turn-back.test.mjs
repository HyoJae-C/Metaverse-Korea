import test from 'node:test';
import assert from 'node:assert/strict';
import { createTurnBack } from '../src/game/turn-back.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const setup = (yaw = 0.7) => {
  const cam = { yaw }, moveRef = { yaw }, tb = createTurnBack({ cam, moveRef });
  const heading = (mx, my) => wrap(moveRef.yaw - Math.atan2(mx, my)); // the way you go on the ground
  const run = (s, mx, my, o = {}) => { for (let i = 0; i < s * 60; i++) tb.update(1 / 60, { mx, my, fast: true, can: true, dragged: false, steers: false, ...o }); return heading(mx, my); };
  return { cam, moveRef, tb, run, heading };
};

test('running back, the view comes round behind and you keep going the same way', () => {
  const { cam, tb, run, heading } = setup();
  const way = heading(0, -1);
  for (let i = 0; i < 180; i++) { const h = run(1 / 60, 0, -1); assert.ok(Math.abs(wrap(h - way)) < 1e-6); }
  assert.equal(tb.state, 'behind');
  assert.ok(Math.abs(wrap(cam.yaw - way)) < 1e-6);
});

test('walking back, a short dash and a drag leave the view alone', () => {
  for (const [s, o] of [[3, { fast: false }], [0.3, {}], [3, { dragged: true }], [3, { can: false }]]) {
    const { cam, run } = setup();
    run(s, 0, -1, o);
    assert.equal(cam.yaw, 0.7);
  }
});

test('once behind, right is the new view\'s right, and pushing forward goes on forward', () => {
  for (const steers of [false, true]) {
    const { cam, moveRef, tb, run } = setup();
    run(3, 0, -1, { steers });
    const right = run(0.1, 0.6, -0.8, { steers });
    assert.ok(wrap(cam.yaw - right) > 0.4 && wrap(cam.yaw - right) < 1); // (forward and to the right)
    run(0.1, 0, 1, { steers });
    assert.equal(tb.state, 'idle');
    assert.ok(Number.isFinite(moveRef.yaw));
  }
});

test('a wobble of the thumb while it turns does not send it back the other way', () => {
  const { cam, tb } = setup(0);
  const turned = [];
  for (let i = 0; i < 180; i++) { const was = cam.yaw; tb.update(1 / 60, { mx: Math.sin(i) * 0.15, my: -0.98, fast: true, can: true, dragged: false, steers: true }); if (tb.state === 'turning' && cam.yaw !== was) turned.push(Math.sign(cam.yaw - was)); }
  assert.equal(new Set(turned.slice(0, 40)).size, 1);
  assert.equal(tb.state, 'behind');
});
