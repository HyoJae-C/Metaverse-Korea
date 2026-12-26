// Jamsil Sports Complex at the all-1/4 size (game/quarter-places-east.js,
// tools/seoul-city/build_jamsil.py): from the ballpark into the Olympic Stadium,
// round the grounds, and what is drawn.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { loadRegionMap } from '../src/core/districts.js';
import { CollisionMap } from '../src/core/collision.js';
import { loadQuarter } from '../src/game/quarter-map.js';
import { addPlaces } from '../src/game/quarter-places.js';
import { EAST } from '../src/game/quarter-places-east.js';
import { build } from '../src/game/jamsil-grounds.js';

const R = new URL('../public/regions/another-seoul/', import.meta.url);
const read = (f) => JSON.parse(readFileSync(new URL(f, R)));
const data = read('quarter/places/jamsil.json'), S = data.stadium_, region = read('region.json');
const map = await loadRegionMap(region, async (f) => read(f));
await loadQuarter(map, region, async (f) => read(f));
if (!map.quarterPlaces?.some((p) => p.id === 'jamsil')) await addPlaces(map, async (f) => read(f), EAST.filter((s) => s.id === 'jamsil'));
const collision = new CollisionMap(map.buildings);
collision.add(map.blockers);

// Everywhere you can walk to from Olympic-ro, on a 0.5 m grid.
const [x0, z0, x1, z1] = data.box, seen = new Set(), todo = [[800, 1860]];
while (todo.length) {
  const [i, j] = todo.pop(), k = i + ',' + j, x = i / 2, z = j / 2;
  if (seen.has(k) || x < x0 - 5 || x > x1 + 5 || z < z0 - 5 || z > z1 + 5 || collision.blocked(x, z, 0.2)) continue;
  seen.add(k); todo.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
}
const at = (x, z) => seen.has(Math.round(x * 2) + ',' + Math.round(z * 2));

test('you can walk into the Olympic Stadium by each of its four gates, and not through its stands', () => {
  assert.ok(at(S.x, S.z), 'the middle of the field');
  S.out.forEach((r, i) => {
    const a = i / S.out.length * Math.PI * 2, d = (r + S.in[i]) / 2, open = at(S.x + Math.cos(a) * d, S.z + Math.sin(a) * d);
    if (S.gates.includes(i)) assert.ok(open, `gate ${i}`);
    else if (!S.gates.some((g) => Math.abs(g - i) % 71 <= 1)) assert.ok(!open, `the stand at ${i}`);
  });
});

test('its paths and Asia Park are open, the halls and Modu Ballpark stay shut', () => {
  let on = 0, n = 0;
  for (const l of [...data.paths.foot, ...data.paths.drive]) for (let i = 0; i < l.length; i += 2) { n++; if (at(l[i], l[i + 1])) on++; }
  assert.ok(on > n * 0.8, `${on} of ${n}`);
  for (const h of data.halls) { const c = h.p.reduce((s, q) => [s[0] + q[0] / h.p.length, s[1] + q[1] / h.p.length], [0, 0]); assert.ok(!at(...c), h.k); }
  assert.ok(!at(357, 902));
  assert.ok(map.landmarks.some((l) => l.type === 'dome'), 'the ballpark is there');
});

test('it all draws, light enough for a phone', () => {
  const g = build({ scene: new THREE.Scene(), data, lowSpec: true });
  g.update({ x: S.x, z: S.z }, 0.016);
  let tris = 0, draws = 0;
  g.group.traverseVisible((o) => { if (!o.isMesh) return; draws++; tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); assert.ok(o.geometry.attributes.position.array.every(Number.isFinite), o.name); });
  assert.ok(tris < 60e3 && draws < 45, `${Math.round(tris / 1000)}k triangles, ${draws} draws`);
  g.update({ x: -2000, z: 0 }, 0.016);
  assert.equal(g.group.visible, false);
});
