// Gwangnaru Hangang Park at the all-1/4 size (game/quarter-places-east.js,
// tools/seoul-city/build_gwangnaru.py): the way in, its bike road under the
// bridges, and what is drawn.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { loadRegionMap } from '../src/core/districts.js';
import { CollisionMap } from '../src/core/collision.js';
import { inPoly } from '../src/core/skypark-ground.js';
import { addPlaces } from '../src/game/quarter-places.js';
import { EAST } from '../src/game/quarter-places-east.js';
import { build } from '../src/game/gwangnaru-grounds.js';

const R = new URL('../public/regions/another-seoul/', import.meta.url);
const read = (f) => JSON.parse(readFileSync(new URL(f, R)));
const data = read('quarter/places/gwangnaru.json');
const map = await loadRegionMap(read('region.json'), async (f) => read(f));
await addPlaces(map, async (f) => read(f), EAST.filter((s) => s.id === 'gwangnaru'));
const collision = new CollisionMap(map.buildings);
collision.add(map.blockers);

// Everywhere you can walk to from the end of Gangdong-daero, on a 1 m grid.
const [x0, z0, x1, z1] = data.box, seen = new Set(), todo = [[1152, 407]];
while (todo.length) {
  const [x, z] = todo.pop(), k = x + ',' + z;
  if (seen.has(k) || x < x0 - 20 || x > x1 + 20 || z < z0 - 20 || z > z1 + 20 || collision.blocked(x, z, 0.2)) continue;
  seen.add(k); todo.push([x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]);
}
const reached = (x, z) => [0, 1].some((a) => [0, 1].some((b) => seen.has((Math.floor(x) + a) + ',' + (Math.floor(z) + b))));

test('from Gangdong-daero you can ride the bank to Amsa, under every bridge', () => {
  let on = 0, n = 0;
  for (const l of data.paths.bike) for (let i = 0; i < l.length; i += 2) { n++; if (reached(l[i], l[i + 1])) on++; }
  assert.ok(on > n * 0.93, `${on} of ${n} points of the bike roads`);
  for (const [x, z] of [[1010, 560], [1330, 80], [1395, -20], [1480, -230]]) assert.ok([...seen].some((k) => { const [a, b] = k.split(',').map(Number); return Math.hypot(a - x, b - z) < 14; }), `${x},${z}`);
  assert.ok([...seen].some((k) => +k.split(',')[1] < -540), 'the far end of Amsa');
});

test('nobody walks onto the river or Olympic-daero', () => {
  const wet = map.areas.filter((a) => a.k === 'water');
  for (const k of seen) { const [x, z] = k.split(',').map(Number); assert.ok(!wet.some((a) => inPoly(x, z, a.p)), `in the river at ${k}`); }
  let bad = 0, n = 0;
  for (const l of data.traffic) for (let i = 0; i < l.length; i += 2) { n++; if (seen.has(Math.round(l[i]) + ',' + Math.round(l[i + 1]))) bad++; }
  assert.ok(bad <= n * 0.05, `${bad} of ${n} points of the motorway`);
});

test('it all draws, light enough for a phone', () => {
  const g = build({ scene: new THREE.Scene(), data, lowSpec: true });
  let worst = 0, draws = 0;
  for (const p of [{ x: 1152, z: 407 }, { x: 1330, z: 80 }, { x: 1480, z: -230 }, { x: 1560, z: -400 }]) {
    g.update(p, 0.016);
    let tris = 0, d = 0;
    g.group.traverseVisible((o) => { if (!o.isMesh) return; d++; tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); assert.ok(o.geometry.attributes.position.array.every(Number.isFinite), o.name); });
    worst = Math.max(worst, tris); draws = Math.max(draws, d);
  }
  assert.ok(worst < 90e3 && draws < 45, `${Math.round(worst / 1000)}k triangles, ${draws} draws`);
  g.update({ x: -2000, z: 0 }, 0.016);
  assert.equal(g.group.visible, false);
});
