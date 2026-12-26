// Boramae Park at the all-1/4 size (game/quarter-places-west.js,
// tools/seoul-city/build_boramae.py): on foot from Singil, the park open, and
// what is drawn.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { loadRegionMap } from '../src/core/districts.js';
import { CollisionMap, pointInPoly } from '../src/core/collision.js';
import { cellsOf } from '../src/game/quarter-fill.js';
import { loadQuarter } from '../src/game/quarter-map.js';
import { build } from '../src/game/boramae-grounds.js';

const R = new URL('../public/regions/another-seoul/', import.meta.url);
const read = (f) => JSON.parse(readFileSync(new URL(f, R)));
const region = read('region.json'), fetchJson = async (f) => read(f);
const map = await loadRegionMap(region, fetchJson);
await loadQuarter(map, region, fetchJson);
const { data } = map.quarterPlaces.find((s) => s.id === 'boramae');
const collision = new CollisionMap(map.buildings), RADIUS = 0.2;
collision.add(map.blockers);
{ // The filled-in houses beside the opened land, solid as in game/quarter-fill.js.
  const index = read('quarter/fill/index.json'), T = index.tile, near = ([x, z]) => data.open.some(([x0, z0, x1, z1]) => x > x0 - 10 && x < x1 + 10 && z > z0 - 10 && z < z1 + 10);
  for (const [tx, tz] of index.tiles) {
    if ((tx + 1) * T < -3150 || tx * T > -2750 || (tz + 1) * T < 940 || tz * T > 1550) continue;
    for (const c of cellsOf(read(`quarter/fill/${tx}_${tz}.json`), [tx, tz], index).values()) collision.add(c.list.filter((b) => near(b.p[0]) && !b.p.some(([x, z]) => pointInPoly(x, z, data.ground[0]))));
  }
}

test('on foot from Singil: every street there is clear', () => {
  for (const r of data.roads) {
    for (let i = 1; i < r.p.length; i++) {
      const [ax, az] = r.p[i - 1], [bx, bz] = r.p[i], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.3);
      for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; assert.ok(!collision.blocked(x, z, RADIUS), `${r.n.en} is shut at ${x.toFixed(1)}, ${z.toFixed(1)}`); }
    }
  }
  const main = data.roads[0].p[0];
  assert.ok(map.roads.some((r) => r.d === 'base' && r.n?.en === 'Yeouidaebang-ro' && r.p.some(([x, z]) => Math.hypot(x - main[0], z - main[1]) < 3) && r.p[0] !== main), 'it goes on from the one that was there');
});

test('from the street into the park and round it', () => { // a flood over half metres
  const seen = new Set(), [sx, sz] = data.roads[0].p[0], key = (i, j) => i + ',' + j, S = 0.5, [x0, z0, x1, z1] = [-3110, 940, -2790, 1540];
  const queue = [[Math.round(sx / S), Math.round(sz / S)]]; seen.add(key(...queue[0]));
  for (let q = 0; q < queue.length; q++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const i = queue[q][0] + a, j = queue[q][1] + b, x = i * S, z = j * S;
    if (x < x0 || x > x1 || z < z0 || z > z1 || seen.has(key(i, j)) || collision.blocked(x, z, RADIUS)) continue;
    seen.add(key(i, j)); queue.push([i, j]);
  }
  let n = 0, got = 0;
  for (const l of Object.values(data.paths).flat()) for (let i = 0; i < l.length; i += 2) { n++; if (seen.has(key(Math.round(l[i] / S), Math.round(l[i + 1] / S)))) got++; }
  assert.ok(got > n * 0.93, `${got} of ${n} points of the paths can be reached`);
  assert.ok(collision.blocked(-3060, 1477, RADIUS), 'the pond');
  for (const q of data.planes) assert.ok(collision.blocked(q.x, q.z, RADIUS), q.n);
});

test('nothing guarded, and the memorials are plain stones, not sculptures', () => {
  assert.deepEqual(data.art, []);
  assert.equal(data.stones.length, 2);
  for (const q of data.stones) assert.ok(collision.blocked(...q, RADIUS));
  assert.ok(!/military|부대|사령부/.test(JSON.stringify(data)));
});

test('it all draws, light enough for a phone', () => {
  const g = build({ scene: new THREE.Scene(), data, lowSpec: true });
  g.update({ x: -2989, z: 1437 }, 0.1);
  let tris = 0, draws = 0;
  g.group.traverse((o) => { if (!o.isMesh || !o.visible) return; draws++; tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); assert.ok(o.geometry.attributes.position.array.every(Number.isFinite), o.name); });
  assert.ok(tris < 60e3 && draws < 40, `${Math.round(tris / 1000)}k triangles, ${draws} draws`);
});
