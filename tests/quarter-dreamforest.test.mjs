// Dream Forest at the all-1/4 size (game/quarter-places-east.js,
// tools/seoul-city/build_dreamforest.py): the way there, its hills and the
// observatory you walk up, and what is drawn.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { loadRegionMap } from '../src/core/districts.js';
import { CollisionMap, pointInPoly } from '../src/core/collision.js';
import { addPlaces } from '../src/game/quarter-places.js';
import { EAST } from '../src/game/quarter-places-east.js';
import { createNanjiWalk } from '../src/game/nanji-walk.js';
import { build } from '../src/game/dreamforest-grounds.js';

const R = new URL('../public/regions/another-seoul/', import.meta.url);
const read = (f) => JSON.parse(readFileSync(new URL(f, R)));
const data = read('quarter/places/dreamforest.json');
const map = await loadRegionMap(read('region.json'), async (f) => read(f));
const ends = map.roads.filter((r) => r.d === 'base').flatMap((r) => [r.p[0], r.p.at(-1)]);
await addPlaces(map, async (f) => read(f), EAST.filter((s) => s.id === 'dreamforest'));
const collision = new CollisionMap(map.buildings);
collision.add(map.blockers);
for (const d of map.decks) collision.addDeck(d);
const walk = createNanjiWalk({ landmarks: map.landmarks, collision });

// Points every half metre along a line.
function* along(p) {
  for (let i = 1; i < p.length; i++) {
    const [ax, az] = p[i - 1], [bx, bz] = p[i], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5);
    for (let k = i === 1 ? 0 : 1; k <= n; k++) yield [ax + (bx - ax) * k / n, az + (bz - az) * k / n];
  }
}

test('the real roads lead there from the last road of the base map', () => {
  const [first] = data.roads;
  assert.ok(ends.some(([x, z]) => Math.hypot(x - first.p[0][0], z - first.p[0][1]) < 2));
  let shut = 0, n = 0;
  for (const r of data.roads) for (const [x, z] of along(r.p)) { n++; if (collision.blocked(x, z, 0.2)) shut++; }
  assert.ok(n > 2000 && shut === 0, `${shut} of ${n} points of the roads are shut`);
});

test('every way up its hills can be walked, with no jump', () => {
  for (const H of data.hills) for (const t of H.trails) {
    let last = null;
    for (const [x, z] of along(t.p)) {
      const y = walk.y(H.x + x, H.z + z);
      assert.ok(last == null || Math.abs(y - last) < 0.7, `${H.id}: a step of ${y - last} at ${H.x + x},${H.z + z}`);
      last = y;
    }
  }
});

test('the observatory: up its stair to the deck, as high as the real one, and no way off its edge', () => {
  const H = data.hills.find((h) => h.id === 'observatory'), W = ([x, z]) => [H.x + x, H.z + z], stair = H.trails[0].p.map(W);
  for (const [x, z] of along([...stair, [H.x, H.z]])) assert.ok(!collision.blocked(x, z, 0.2), `${x},${z}`);
  assert.ok(Math.abs(walk.y(H.x, H.z) - 49.7 / 4) < 0.01);
  for (const [x, z] of H.top) {
    const [ix, iz] = W([x * 0.95, z * 0.95]);
    assert.equal(walk.y(ix, iz), H.topH);
    assert.ok(collision.blocked(...W([x * 1.15, z * 1.15]), 0.2));
  }
});

test('the park is open: its paths, and the boardwalks over the pond', () => {
  const pairs = (l) => l.reduce((p, v, i) => (i % 2 ? p.at(-1).push(v) : p.push([v]), p), []);
  let shut = 0, n = 0;
  for (const l of [...data.paths.foot, ...data.bridges]) for (const [x, z] of along(pairs(l))) { n++; if (collision.blocked(x, z, 0.2)) shut++; }
  assert.ok(shut < n * 0.05, `${shut} of ${n} points of the paths are shut`);
  const pond = map.areas.find((a) => a.n?.en === 'Wolyeongji Pond').p, mid = pond.reduce((s, q) => [s[0] + q[0] / pond.length, s[1] + q[1] / pond.length], [0, 0]);
  assert.ok(pointInPoly(...mid, pond) && collision.blocked(...mid, 0.2));
});

test('it all draws, light enough for a phone', () => {
  const g = build({ scene: new THREE.Scene(), data, groundY: () => 0, lowSpec: true });
  g.update({ x: -320, z: -2130 }, 0.016);
  let tris = 0, draws = 0;
  g.group.traverseVisible((o) => { if (!o.isMesh) return; draws++; tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); assert.ok(o.geometry.attributes.position.array.every(Number.isFinite), o.name); });
  assert.ok(tris < 100e3 && draws < 50, `${Math.round(tris / 1000)}k triangles, ${draws} draws`);
  g.update({ x: -4000, z: -700 }, 0.016);
  assert.equal(g.group.visible, false);
});
