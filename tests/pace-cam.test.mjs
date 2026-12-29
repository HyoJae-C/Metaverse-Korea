import test from 'node:test';
import assert from 'node:assert/strict';
import { backFor, createPaceCam } from '../src/game/pace-cam.js';
import { STREET_DIST } from '../src/core/cam-zoom.js';

// s seconds at a speed (m/s), 30 frames a second.
const go = (cam, speed, s, o = {}) => {
  let d;
  for (let i = 0; i < s * 30; i++) d = cam.update(1 / 30, { moved: speed / 30, can: true, dist: STREET_DIST, ...o });
  return d;
};

test('walking keeps the view; running and riding stand further back, more the faster', () => {
  assert.equal(go(createPaceCam(), 0, 3), STREET_DIST);
  assert.equal(go(createPaceCam(), 2.25, 3), STREET_DIST);
  const run = go(createPaceCam(), 4.5, 6), bike = go(createPaceCam(), 9, 6);
  assert.ok(run > STREET_DIST * 1.45 && bike > run);
  assert.ok(Math.abs(bike - 9) < 0.1, `the bike has the view its speed was tuned at: ${bike}`);
  assert.equal(backFor(200), backFor(22)); // (a jump across the map is no faster than a car)
});

test('it moves slowly, and comes back after a stop', () => {
  const cam = createPaceCam();
  assert.ok(go(cam, 9, 0.2) < STREET_DIST * 1.25);
  go(cam, 9, 5);
  assert.ok(Math.abs(go(cam, 0, 5) - STREET_DIST) < 0.02);
});

test('nearer still shows nearer, someone far back stays, and a ride or close-up is left alone', () => {
  assert.ok(go(createPaceCam(), 9, 5, { dist: 3 }) < go(createPaceCam(), 9, 5, { dist: 4 }));
  assert.equal(go(createPaceCam(), 9, 5, { dist: 20 }), 20);
  assert.equal(go(createPaceCam(), 9, 5, { can: false }), STREET_DIST);
});
