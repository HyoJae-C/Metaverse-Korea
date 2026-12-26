// The all-1/4 size's look-round (src/game/quarter-outsides.js): outsides that
// still stood taller or wider than 1/4 of the real ones.
import test from 'node:test';
import assert from 'node:assert/strict';
import { lowerOutsides, LOWER } from '../src/game/quarter-outsides.js';
import { SHRUNK } from '../src/game/quarter-landmarks.js';
import { PLACES, placeOf } from '../src/core/shrunk-places.js';
import { CollisionMap } from '../src/core/collision.js';
import { PEOPLE_Q } from '../src/core/world-scale.js';

const box = (x0, z0, x1, z1) => ({ p: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]] });
const jongmyo = () => ({
  landmarks: [
    { type: 'wall', p: [[-1365, -749], [-1417, -749], [-1417, -882], [-1277, -882], [-1277, -749], [-1357, -749]], h: 1.7 },
    { type: 'jongmyogate', x: -1361, z: -749, w: 8 },
    { type: 'shrinehall', x: -1361, z: -843, w: 22, d: 8, bays: 19 },
    { type: 'samdo', x: -1361, z: -749, w: 3.6, mid: 1.2, segs: [] },
  ],
  blockers: [box(-1417, -749.6, -1365, -748.4), box(-1357, -749.6, -1277, -748.4), box(-1365.7, -750.2, -1364.3, -747.8), box(-1357.7, -750.2, -1356.3, -747.8), box(-1372, -847, -1350, -839)],
});

test('a narrower gate: its wall comes on to it, and you still walk through', () => {
  const map = jongmyo();
  lowerOutsides(map);
  const [wall, gate] = map.landmarks;
  assert.deepEqual([wall.p[0][0], wall.p.at(-1)[0]], [-1362.5, -1359.5]);
  assert.ok(Math.abs(gate.w * gate.sc[0] - 3) < 1e-9);
  const c = new CollisionMap(map.blockers);
  const past = (x) => { for (let z = -746; z > -752; z -= 0.1) if (c.blocked(x, z, 0.16)) return false; return true; };
  assert.ok(past(-1361), 'the middle bay is open');
  for (const x of [-1364.7, -1363.5, -1358.5, -1357.3]) assert.ok(!past(x), `shut at ${x}`);
});

test('a shrine hall keeps its front line and its length', () => {
  const map = jongmyo();
  lowerOutsides(map);
  const l = map.landmarks[2], b = map.blockers.find((q) => q.p.length === 4 && Math.abs(q.p[0][0] + 1372) < 1e-9 && q.p[0][1] < -800);
  assert.ok(Math.abs(l.w * l.sc[0] - 22) < 1e-9 && Math.abs(l.d * l.sc[0] - 4) < 1e-9);
  assert.ok(Math.abs(l.z + 2 + 839) < 1e-9);
  assert.deepEqual([Math.min(...b.p.map((q) => q[1])), Math.max(...b.p.map((q) => q[1]))], [-843, -839]);
});

test('City Hall goes back to its real spot at 1/4', () => {
  const { k, point } = placeOf('cityhall', true); // (scripts/build-city-hall.mjs: CH.game -> CH.real)
  const [x, z] = point([-1741 + 16, -871 + 241]);
  assert.ok(Math.abs(k * 1.5 - 1) < 1e-9 && Math.abs(x - (-1741 + 11.5)) < 1e-9 && Math.abs(z - (-871 + 250)) < 1e-9);
  assert.equal(PLACES.filter((p) => p.id === 'cityhall').length, 1);
});

test('nothing is made smaller twice', () => {
  for (const s of SHRUNK) assert.ok(!LOWER[s.type], s.type);
});

test('the skate park and the court go down with the people, blockers and sign too', () => {
  const map = {
    landmarks: [{ type: 'skatepark', x: 100, z: 50 }, { type: 'sign', x: 110, z: 82 }, { type: 'basketball', x: 200, z: 50 }, { type: 'sign', x: 260, z: 50 }],
    blockers: [box(90, 40, 92, 44), box(199, 44, 201, 45), box(230, 50, 232, 52)],
  };
  lowerOutsides(map);
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);
  assert.deepEqual(map.landmarks[0].sc, [PEOPLE_Q, PEOPLE_Q]);
  near(map.landmarks[1].x, 100 + 10 * PEOPLE_Q); near(map.landmarks[1].z, 50 + 32 * PEOPLE_Q);
  assert.equal(map.landmarks[3].x, 260, 'a sign elsewhere stays');
  near(map.blockers[0].p[0][0], 100 - 10 * PEOPLE_Q); near(map.blockers[1].p[0][1], 50 - 6 * PEOPLE_Q);
  assert.equal(map.blockers[2].p[0][0], 230);
});
