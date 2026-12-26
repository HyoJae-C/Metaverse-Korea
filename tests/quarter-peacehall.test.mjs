// Kyung Hee University at the all-1/4 size (game/quarter-places-east.js,
// tools/seoul-city/build_peacehall.py): the road there from the base map, the
// walk up to the Peace Hall, and what is drawn.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { loadRegionMap } from '../src/core/districts.js';
import { CollisionMap } from '../src/core/collision.js';
import { addPlaces } from '../src/game/quarter-places.js';
import { EAST } from '../src/game/quarter-places-east.js';
import { createNanjiWalk } from '../src/game/nanji-walk.js';
import { build } from '../src/game/peacehall-grounds.js';

const R = new URL('../public/regions/another-seoul/', import.meta.url);
const read = (f) => JSON.parse(readFileSync(new URL(f, R)));
const data = read('quarter/places/peacehall.json'), [H] = data.hills, base = read('base.json');
const map = await loadRegionMap(read('region.json'), async (f) => read(f));
await addPlaces(map, async (f) => read(f), EAST.filter((s) => s.id === 'peacehall'));
const collision = new CollisionMap(map.buildings);
collision.add(map.blockers);
for (const p of map.decks) collision.addDeck(p); // (the bridge over Jeongneungcheon)
const walk = createNanjiWalk({ landmarks: map.landmarks, collision });

// Everywhere you can walk to from the base map's end of Wangsan-ro, on a 0.5 m grid.
const [x0, , x1] = data.box, start = data.roads[0].p[0], seen = new Set(), todo = [start.map((v) => Math.round(v * 2))];
while (todo.length) {
  const [i, j] = todo.pop(), k = i + ',' + j, x = i / 2, z = j / 2;
  if (seen.has(k) || x < x0 - 320 || x > x1 + 20 || z > -900 || z < data.box[1] - 5 || collision.blocked(x, z, 0.2)) continue;
  seen.add(k); todo.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
}
const at = (x, z) => seen.has(Math.round(x * 2) + ',' + Math.round(z * 2));

test('the real roads lead from the base map to the front of both halls', () => {
  const [e] = base.roads.flatMap((r) => r.p.map((q) => [Math.hypot(q[0] - start[0], q[1] - start[1]), r])).sort((a, b) => a[0] - b[0]);
  assert.ok(e[0] < e[1].w / 2, `they begin on a road of the base map: ${e[0].toFixed(1)} m from its line, ${e[1].w} m wide`);
  for (const l of data.landmarks) {
    const f = l.d / 2 + 1.5;
    assert.ok(at(l.x + Math.sin(l.ry) * f, l.z + Math.cos(l.ry) * f), `the front of ${l.kind}`);
    assert.ok(!at(l.x, l.z), `${l.kind} is solid`);
  }
});

test('the ways up the hill have no jump, and its top is above the Peace Hall\'s doors', () => {
  for (const t of H.trails) for (let i = 1; i < t.p.length; i++) {
    const [a, b] = [t.p[i - 1], t.p[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5);
    let last = null;
    for (let k = 0; k <= n; k++) {
      const y = walk.y(H.x + a[0] + (b[0] - a[0]) * k / n, H.z + a[1] + (b[1] - a[1]) * k / n);
      assert.ok(last == null || Math.abs(y - last) < 0.75, `a step of ${y - last}`); last = y;
    }
  }
  assert.ok(H.topH > 8);
});

test('it all draws, light enough for a phone', () => {
  const g = build({ scene: new THREE.Scene(), data, lowSpec: true });
  g.update({ x: -62, z: -1485 }, 0.016);
  let tris = 0, draws = 0;
  g.group.traverseVisible((o) => { if (!o.isMesh) return; draws++; tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); assert.ok(o.geometry.attributes.position.array.every(Number.isFinite), o.name); });
  assert.ok(tris < 90e3 && draws < 45, `${Math.round(tris / 1000)}k triangles, ${draws} draws`);
  g.update({ x: 2000, z: 0 }, 0.016);
  assert.equal(g.group.visible, false);
});
