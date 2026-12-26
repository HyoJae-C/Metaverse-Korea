// What you walk into on the street at the people's size (?scale=quarter,
// game/quarter-landmarks.js walkIns): Bukchon's open homes and Open House, the weekend farm.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PEOPLE_Q } from '../src/core/world-scale.js';
import { walkIns } from '../src/game/quarter-landmarks.js';
import { CollisionMap, pointInPoly } from '../src/core/collision.js';
import { mergeDistricts } from '../src/core/districts.js';
import { BED_SPOTS, farmToLocal, farmToWorld } from '../src/core/farm-site.js';

const K = PEOPLE_Q, R = 0.35 * K;
const load = (id) => ({ id, offset: [0, 0], map: JSON.parse(readFileSync(new URL(`../public/regions/another-seoul/districts/${id}.json`, import.meta.url), 'utf8')) });
const mid = (p) => [0, 1].map((i) => (Math.min(...p.map((q) => q[i])) + Math.max(...p.map((q) => q[i]))) / 2);

test('the open homes shrink round their gates, and you can still walk in', () => {
  const was = mergeDistricts([load('bukchon')]), map = mergeDistricts([load('bukchon')]);
  walkIns(map, K);
  const homes = map.buildings.filter((b) => b.visit), before = was.buildings.filter((b) => b.visit);
  assert.equal(homes.length, 3);
  assert.equal(map.blockers.length, was.blockers.length);
  homes.forEach((b, i) => {
    const w = mid(before[i].p), deep = Math.max(...before[i].p.map(([x, z]) => (x - w[0]) * b.fr[0] + (z - w[1]) * b.fr[1]));
    const gate = [w[0] + b.fr[0] * deep, w[1] + b.fr[1] * deep], m = mid(b.p), col = new CollisionMap(map.blockers);
    assert.ok(Math.abs(Math.hypot(m[0] - gate[0], m[1] - gate[1]) - deep * K) < 0.01);
    for (let t = -0.3; t < 0.75; t += 0.05) { const x = gate[0] + (m[0] - gate[0]) * t, z = gate[1] + (m[1] - gate[1]) * t; assert.ok(!col.blocked(x, z, R), `home ${i} at ${t.toFixed(2)}`); }
    assert.equal(b.hk, K);
    assert.ok(map.landmarks.some((l) => l.visit && Math.hypot(l.x - gate[0], l.z - gate[1]) < 2), 'its sign is by the gate');
    assert.ok(before[i].p.every((p) => !pointInPoly(...p, b.p)));
  });
  const oh = map.landmarks.find((l) => l.type === 'openhouse');
  assert.equal(oh.sc[0], oh.sc[1]);
});

test('the farm is 57% round its door, and a bed is found where it is drawn', () => {
  const map = mergeDistricts([load('itaewon')]), door = farmToWorld(map.landmarks.find((l) => l.type === 'farm'), 0, 6.9);
  walkIns(map, K);
  const spot = map.landmarks.find((l) => l.type === 'farm'), now = farmToWorld(spot, 0, 6.9);
  assert.ok(Math.hypot(now[0] - door[0], now[1] - door[1]) < 1e-6);
  for (const b of BED_SPOTS) { const [x, z] = farmToLocal(spot, ...farmToWorld(spot, ...b)); assert.ok(Math.hypot(x - b[0], z - b[1]) < 1e-9); }
  assert.ok(Math.abs(Math.hypot(...farmToWorld(spot, 0, 6.9).map((v, i) => v - farmToWorld(spot, 0, -6.9)[i])) - 13.8 * K) < 1e-6);
});
