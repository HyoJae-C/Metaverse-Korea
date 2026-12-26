// The all-1/4 size: the city wall and its small gates (game/quarter-walls.js),
// and the botanic greenhouse, Gimpo's planes and the stone walls
// (game/quarter-landmarks.js), on the real joined map.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadRegionMap } from '../src/core/districts.js';
import { PEOPLE_Q } from '../src/core/world-scale.js';
import { CollisionMap } from '../src/core/collision.js';
import { quarterWalls } from '../src/game/quarter-walls.js';
import { shrinkLandmarks, BANPO_W } from '../src/game/quarter-landmarks.js';
import { smallGate } from '../src/game/city-wall-parts.js';
import { GROUPS, spotAt } from '../src/game/gimpo-forecourt.js';
import * as THREE from 'three';

const BODY = 0.35 * PEOPLE_Q;
const R = new URL('../public/regions/another-seoul/', import.meta.url);
const read = (f) => JSON.parse(readFileSync(new URL(f, R)));
const map = await loadRegionMap(read('region.json'), async (f) => read(f));
const lm = (type) => map.landmarks.find((l) => l.type === type && (type !== 'namsan' || l.wall));
const [north, hill, ridge] = [lm('northwall'), lm('namsan'), map.meta.districts.find((d) => d.ridge)];
const H = north.H, parapet = ridge.ridge.parapet;
quarterWalls(map);
quarterWalls(map); // (a second time changes nothing)

test('the wall is 1/4 high, and the small gates 1/4 with the wall on to them', () => {
  assert.equal(north.H, H / 2);
  assert.ok(ridge.ridge.parapet <= parapet);
  const gates = [...north.gates.map((g) => [g, north.x, north.z]), [hill.wall.gate, hill.x, hill.z], [ridge.ridge.gate, ...ridge.offset]];
  const solid = new CollisionMap(map.blockers);
  for (const [g, ox, oz] of gates) {
    const c = Math.cos(g.ry), s = Math.sin(g.ry), at = (u, v) => [g.x + ox + u * c + v * s, g.z + oz - u * s + v * c];
    assert.ok(Math.abs(g.W - 5.1 * 4 / 7) < 1e-9, g.n.en);
    for (let v = -1.2; v <= 1.2; v += 0.1) assert.ok(!solid.blocked(...at(0, v), BODY), `${g.n.en}: the arch is open`);
    for (const u of [-2.2, -1.7, -1, 1, 1.7, 2.2]) assert.ok([-1, -0.6, -0.3, 0, 0.3, 0.6].some((v) => solid.blocked(...at(u, v), BODY)), `${g.n.en}: shut at ${u}`);
    const size = new THREE.Box3().setFromObject(smallGate(g, 'g')).getSize(new THREE.Vector3());
    assert.ok(size.x < 3.6 && size.y < 2.5, `${g.n.en} ${size.x} ${size.y}`);
  }
});

test('the greenhouse is on its real spot, planes and stone walls are 1/4', () => {
  const g = lm('botanic'), planes = lm('gimpoairport'), len = planes.plane.len, off = map.meta.districts.find((d) => d.id === 'magok').offset;
  const was = [g.x, g.z], bench = [g.x + g.benches[0][0], g.z + g.benches[0][1]];
  const door = shrinkLandmarks(map);
  assert.deepEqual([g.x, g.z, g.r], [g.real[0] + off[0], g.real[1] + off[1], g.realR]);
  assert.ok(Math.hypot(g.x + g.benches[0][0] - bench[0], g.z + g.benches[0][1] - bench[1]) < 1e-9, 'its garden stays');
  assert.deepEqual(door(was).map((n) => Math.round(n * 100)), [g.x, g.z].map((n) => Math.round(n * 100)));
  assert.equal(planes.plane.len, len / 2);
  assert.ok(map.landmarks.filter((l) => l.type === 'wall' && l.sp).every((l) => l.h <= 2.5));
  assert.equal(map.landmarks.find((l) => l.type === 'palacegate' && l.sp).sc[0], 0.5);
});

test("at today's size Gimpo's forecourt keeps every spot", () => {
  for (const [u0, v0, u1, v1] of GROUPS) assert.deepEqual(spotAt((u0 + u1) / 2, (v0 + v1) / 2), [(u0 + u1) / 2, (v0 + v1) / 2]);
});

test("Banpo Bridge is as wide as the big roads now, and the fountain's nozzles are at its edges", () => {
  const l = map.landmarks.find((o) => o.type === 'banpobridge' && o.wRamp);
  assert.equal(l.w, BANPO_W);
  assert.ok(l.wRamp < l.w);
  const side = +readFileSync(new URL('../src/core/rainbow-jets.js', import.meta.url), 'utf8').match(/SIDE_X = QUARTER \? ([\d.]+)/)[1];
  assert.ok(Math.abs(side - (BANPO_W / 2 + 0.05)) < 1e-9);
});
