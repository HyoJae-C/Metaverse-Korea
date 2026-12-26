import test from 'node:test';
import assert from 'node:assert/strict';
import { gateSpot, quarterProps } from '../src/game/quarter-props.js';
import * as THREE from 'three';
import { shrinkLandmarks } from '../src/game/quarter-landmarks.js';
import { placeNow, placeOf } from '../src/core/shrunk-places.js';
import { shrinkSite } from '../src/core/shrink-site.js';
import { splitMesh } from '../src/game/split-mesh.js';
import { lampSpots } from '../src/game/street-lamps.js';
import { benchSeats } from '../src/core/park-art.js';

const box = (x, z, r) => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]];

test('a bench, its seats and what you bump into shrink together; a river does not', () => {
  const map = { roads: [], landmarks: [{ type: 'bench', x: 10, z: 20, ry: 0 }], blockers: [{ p: box(10, 20, 1) }, { p: box(10, 20, 30) }, { p: box(40, 20, 1) }] };
  quarterProps(map, 0.5);
  assert.deepEqual(map.landmarks[0].sc, [0.5, 0.5]);
  assert.deepEqual(map.blockers[0].p, box(10, 20, 0.5));
  assert.deepEqual(map.blockers.slice(1).map((b) => b.p), [box(10, 20, 30), box(40, 20, 1)]);
  const seats = benchSeats(map.landmarks);
  assert.ok(Math.abs(seats[0].x - (10 - 0.33)) < 1e-9 && Math.abs(seats[0].stand[1] - 20.425) < 1e-9);
});

test("a board's own size is kept under the switch's", () => {
  const map = { roads: [], landmarks: [{ type: 'sign', x: 0, z: 0, sc: [0.6, 0.8] }], blockers: [] };
  quarterProps(map, 0.5);
  assert.deepEqual(map.landmarks[0].sc, [0.3, 0.4]);
});

test('a gate stands across the nearest street it faced along', () => {
  const roads = [{ w: 2, p: [[-20, 3], [20, 3]] }, { w: 1.7, p: [[5, -20], [5, 20]] }];
  const to = gateSpot(roads, { x: 1, z: 0, ry: 0 }); // (faces +z: the second street runs that way)
  assert.ok(Math.abs(to.x - 5) < 1e-9 && Math.abs(to.ry) < 1e-9 && to.w === 1.7);
  assert.equal(gateSpot(roads, { x: 100, z: 0, ry: 0 }), null);
});

test('street lamps stand off the road, clear of walls and trees, their arms over it', () => {
  const roads = [{ k: 'secondary', w: 3, p: [[0, 0], [60, 0]] }, { k: 'residential', w: 1.7, p: [[0, 30], [60, 30]] }];
  const spots = lampSpots(roads, (x) => x > 40, [[15, 1.8]]);
  assert.ok(spots.length >= 2);
  for (const [x, z, ry] of spots) {
    assert.ok(x <= 40 && Math.abs(z) > 1.5 && Math.abs(z) < 2.5);
    assert.ok(Math.hypot(x - 15, z - 1.8) > 1.2);
    assert.ok(Math.abs(z - Math.sin(ry) * 1) < Math.abs(z)); // (+x turned by ry goes to -z sin: over the road)
  }
});

test('a city-wide mesh cut into tiles keeps every triangle, each tile with its own bounds', () => {
  const pos = [], idx = [];
  for (let i = 0; i < 6; i++) { const x = i * 100; pos.push(x, 0, 0, x + 1, 0, 0, x, 0, 1); idx.push(i * 3, i * 3 + 1, i * 3 + 2); }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setIndex(idx);
  const root = new THREE.Group(), mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial());
  mesh.name = 'roads';
  root.add(mesh);
  const parts = splitMesh(mesh, 120);
  assert.equal(parts.length, 5);
  assert.deepEqual(root.children, parts);
  assert.deepEqual(parts.flatMap((p) => [...p.geometry.index.array]).sort((a, b) => a - b), idx);
  for (const p of parts) assert.ok(p.geometry.boundingSphere.radius < 60 && p.geometry.attributes.position === g.attributes.position);
});

test('a place shrinks round its middle: spots, outlines and what is drawn agree', () => {
  const S = shrinkSite([10, 20], 0.5), g = S.group(new THREE.Group());
  g.updateMatrixWorld(true);
  const drawn = new THREE.Vector3(14, 0, 28).applyMatrix4(g.matrixWorld);
  assert.deepEqual(S.point(14, 28), [12, 24]);
  assert.deepEqual([drawn.x, drawn.z], [12, 24]);
  assert.deepEqual(shrinkSite([10, 20], 1).poly([[1, 2]]), [[1, 2]]);
});

test('an enlarged landmark shrinks round its middle, walls, doors and all; its neighbours stay', () => {
  const map = {
    landmarks: [{ type: 'gate', x: 100, z: 50, sc: [0.8] }, { type: 'wing', x: 110, z: 50 }, { type: 'wing', x: 150, z: 50 }],
    buildings: [{ custom: 1, h: 20, p: box(100, 50, 8) }, { h: 9, p: box(105, 50, 2) }],
    blockers: [{ p: box(100, 50, 4) }, { p: box(140, 50, 4) }],
  };
  const door = shrinkLandmarks(map, [{ type: 'gate', k: 0.5, r: 20, solid: true, shops: true, with: ['wing'] }]);
  assert.deepEqual(map.landmarks.map((l) => [l.x, l.sc?.[0] ?? 1]), [[100, 0.4], [105, 0.5], [150, 1]]);
  assert.deepEqual([map.buildings[0].h, map.buildings[0].p], [10, box(100, 50, 4)]);
  assert.deepEqual(map.buildings[1].p, box(105, 50, 2)); // (a real block beside it)
  assert.deepEqual(map.blockers.map((b) => b.p), [box(100, 50, 2), box(140, 50, 4)]);
  assert.deepEqual([door([100, 58]), door([100, 90])], [[100, 54], null]);
});

test('a whole place shrinks round its fixed point; spots on it follow, others stay', () => {
  const p = placeOf('jogyesa', true), at = [-1640, -816];
  const to = placeNow(at, true), back = p.back(to);
  assert.ok(to[0] > at[0] && Math.abs(back[0] - at[0]) < 1e-9 && Math.abs(back[1] - at[1]) < 1e-9);
  assert.deepEqual(placeNow([0, 0], true), [0, 0]);
  assert.deepEqual(placeNow(at), at); // (the switch is off)
});

test('Seoul Arts Center goes back to 1/4 round the crossing at its gate, walks and all; what else is in the box stays', () => {
  const map = {
    landmarks: [{ type: 'artscenter', x: -943, z: 1783 }], pois: [{ x: -907.4, z: 1854.7 }],
    buildings: [{ d: 'arts-center', h: 8, p: box(-883, 1803, 8) }, { d: 'base', h: 8, p: box(-883, 1803, 8) }],
    blockers: [{ d: 'closed', p: box(-900, 1900, 10) }],
    roads: [{ d: 'arts-center', k: 'walk', w: 4, p: [[-943, 1793], [-943, 1803]] }, { d: 'base', k: 'primary', w: 9, p: [[-943, 1793], [-943, 1803]] }],
  };
  const door = shrinkLandmarks(map);
  assert.deepEqual(map.landmarks[0].sc, [0.5, 0.5]);
  assert.deepEqual([map.buildings[0].h, map.buildings[0].p], [4, box(-913, 1793, 4)]);
  assert.deepEqual([map.buildings[1].p, map.blockers[0].p], [box(-883, 1803, 8), box(-900, 1900, 10)]);
  assert.deepEqual(map.roads.map((r) => [r.w, r.p]), [[2, [[-943, 1788], [-943, 1793]]], [9, [[-943, 1793], [-943, 1803]]]]);
  assert.deepEqual(door([-933, 1863]), [-938, 1823]);
});
