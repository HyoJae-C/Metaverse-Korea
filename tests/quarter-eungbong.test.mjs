// Eungbongsan at the all-1/4 size (game/quarter-places-east.js,
// tools/seoul-city/build_eungbong.py): the way up from the street, and what is drawn.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { loadRegionMap } from '../src/core/districts.js';
import { CollisionMap } from '../src/core/collision.js';
import { inPoly } from '../src/core/skypark-ground.js';
import { addPlaces } from '../src/game/quarter-places.js';
import { EAST } from '../src/game/quarter-places-east.js';
import { createNanjiWalk } from '../src/game/nanji-walk.js';
import { build } from '../src/game/eungbong-grounds.js';
import { NavGrid, aimAlong } from '../src/core/nav-grid.js';
import { PLACES } from '../src/core/first-steps.js';

const R = new URL('../public/regions/another-seoul/', import.meta.url);
const read = (f) => JSON.parse(readFileSync(new URL(f, R)));
const data = read('quarter/places/eungbong.json'), [H] = data.hills;
const map = await loadRegionMap(read('region.json'), async (f) => read(f));
await addPlaces(map, async (f) => read(f), EAST.filter((s) => s.id === 'eungbong'));
const collision = new CollisionMap(map.buildings);
collision.add(map.blockers);
for (const d of map.decks) collision.addDeck(d);
const walk = createNanjiWalk({ landmarks: map.landmarks, collision });

test('from the street up to the top, on ways that meet, with no jump', () => {
  // walk the ways as a net: every point within a step of one reached is reached
  const pts = [];
  for (const t of H.trails) for (let i = 1; i < t.p.length; i++) {
    const [ax, az] = t.p[i - 1], [bx, bz] = t.p[i], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5);
    let last = null;
    for (let k = 0; k <= n; k++) {
      const x = H.x + ax + (bx - ax) * k / n, z = H.z + az + (bz - az) * k / n, y = walk.y(x, z);
      assert.ok(last == null || Math.abs(y - last) < 0.75, `a step of ${y - last} at ${x},${z}`);
      if (!collision.blocked(x, z, 0.2)) pts.push([x, z, y]);
      last = y;
    }
  }
  const todo = pts.filter((p) => p[2] < 0.3), seen = new Set(todo);
  assert.ok(todo.length, 'a way starts at the street');
  while (todo.length) { const a = todo.pop(); for (const b of pts) if (!seen.has(b) && Math.hypot(a[0] - b[0], a[1] - b[1]) < 1.2) { seen.add(b); todo.push(b); } }
  assert.ok(seen.size > pts.length * 0.9, `${seen.size} of ${pts.length} points are joined`);
  assert.ok([...seen].some((p) => p[2] > H.topH - 0.3), 'the top is reached');
  assert.equal(walk.y(H.x, H.z), H.topH);
});

test('the climbing park: its yard is level and joined to the hill\'s ways, its walls are solid', () => {
  const mid = (p) => [0, 1].map((k) => p.reduce((s, q) => s + q[k] / p.length, 0)), yard = data.areas.find((a) => a.n === 'climb').p, seen = new Set();
  const [x0, x1] = [-590, -520], [z0, z1] = [-135, -95], todo = [[-1106, -222]]; // half metres, in the yard
  while (todo.length) {
    const [i, j] = todo.pop(), k = i + ',' + j, x = i / 2, z = j / 2;
    if (seen.has(k) || x < x0 || x > x1 || z < z0 || z > z1 || collision.blocked(x, z, 0.2)) continue;
    seen.add(k); todo.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
  }
  assert.ok(H.trails.some((t) => t.p.some(([x, z]) => seen.has(Math.round((H.x + x) * 2) + ',' + Math.round((H.z + z) * 2)))), `${seen.size} spots`);
  assert.equal(walk.y(-553, -111), 0);
  for (const w of data.walls) { assert.ok(inPoly(...mid(w.p), yard)); assert.ok(collision.blocked(...mid(w.p), 0.2)); }
});

test('its slope off the ways is shut, and the pavilion stands on the top, open to walk into', () => {
  const p = data.pavilion.p, x = p.reduce((s, q) => s + q[0] / p.length, 0), z = p.reduce((s, q) => s + q[1] / p.length, 0);
  assert.ok(!collision.blocked(x, z, 0.2) && walk.y(x, z) === H.topH);
  let shut = 0, n = 0;
  for (let i = 0; i < data.bushes.length; i += 2) { n++; if (collision.blocked(data.bushes[i], data.bushes[i + 1], 0.2)) shut++; }
  assert.ok(shut > n * 0.8, `${shut} of ${n}`);
});

test('it all draws, light enough for a phone', () => {
  const g = build({ scene: new THREE.Scene(), data, lowSpec: true });
  g.update({ x: H.x, z: H.z }, 0.016);
  let tris = 0, draws = 0;
  g.group.traverseVisible((o) => { if (!o.isMesh) return; draws++; tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); assert.ok(o.geometry.attributes.position.array.every(Number.isFinite), o.name); });
  assert.ok(tris < 90e3 && draws < 40, `${Math.round(tris / 1000)}k triangles, ${draws} draws`);
  g.update({ x: 2000, z: 0 }, 0.016);
  assert.equal(g.group.visible, false);
});

test('the guide leads up the hill, and following it on foot gets there', () => {
  const R = 0.35, me = R * 0.57, nav = new NavGrid(collision.polys.map((q) => q.p), map.roads, { minX: H.x - 300, minZ: H.z - 300, maxX: H.x + 300, maxZ: H.z + 300 }, { r: me + 0.05, cell: 1, decks: map.decks, free: (x, z) => !collision.blocked(x, z, me + 0.05) });
  nav.hills(walk.tops, walk.ways);
  const [tx, tz] = PLACES.find((p) => p.id === 'p-climb').pt2 || [-569.2, -90.3];
  // (as main.js walks: toward the point 2.5 m ahead, a side-step when stuck)
  for (const from of [[-561, -141], [-669, -58], [-500, -141], [-470, -60]]) {
    let [x, z] = from, poly = nav.route(x, z, tx, tz), stuck = 0, side = 0, dir = 1, n = 0;
    assert.ok(poly, `a route from ${from}`);
    while (Math.hypot(x - tx, z - tz) > 3 && n++ < 6000) {
      const [ax, az] = aimAlong(poly, x, z, nav.free), l = Math.hypot(ax - x, az - z) || 1, s = 0.075;
      let ux = (ax - x) / l, uz = (az - z) / l;
      if (side > 0) { side--; [ux, uz] = [ux * 0.3 - uz * dir, uz * 0.3 + ux * dir]; }
      const [nx, nz] = collision.move(x, z, ux * s, uz * s, me);
      stuck = Math.hypot(nx - x, nz - z) > s * 0.3 ? 0 : stuck + 1;
      [x, z] = [nx, nz];
      if (stuck > 15) { stuck = 0; side = 21; dir = -dir; poly = nav.route(x, z, tx, tz); }
    }
    assert.ok(Math.hypot(x - tx, z - tz) <= 3, `from ${from}: stopped at ${x.toFixed(1)},${z.toFixed(1)}`);
    assert.ok(n * 0.075 < 420, `from ${from}: ${Math.round(n * 0.075)} m`);
  }
});
