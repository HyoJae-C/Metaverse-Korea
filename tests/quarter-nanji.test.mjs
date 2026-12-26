// Nanji as it really lies (?scale=quarter, game/quarter-nanji.js,
// tools/seoul-city/build_nanji.py): the opened land, the hill you walk up, and
// what is drawn there.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { loadRegionMap } from '../src/core/districts.js';
import { CollisionMap } from '../src/core/collision.js';
import { inPoly } from '../src/core/skypark-ground.js';
import { openLand } from '../src/game/quarter-open.js';
import { quarterNanji } from '../src/game/quarter-nanji.js';
import { skyparkHeight } from '../src/core/skypark-ground.js';
import { createNanjiWalk } from '../src/game/nanji-walk.js';
import { buildParkGrounds, homePlate } from '../src/game/park-grounds.js';

const R = new URL('../public/regions/another-seoul/', import.meta.url);
const read = (f) => JSON.parse(readFileSync(new URL(f, R)));
const data = read('quarter/nanji.json');
const map = quarterNanji(await loadRegionMap(read('region.json'), async (f) => read(f)), data);
const real = map.landmarks.find((l) => l.type === 'nanjiparks');
const collision = new CollisionMap(map.buildings);
collision.add(map.blockers);
for (const d of map.decks) collision.addDeck(d);
const walk = createNanjiWalk({ landmarks: map.landmarks, collision });

test('opening land cuts the squares out of the closed rectangles and leaves the rest', () => {
  const rect = [[0, 0], [30, 0], [30, 20], [0, 20]];
  assert.deepEqual(openLand([rect], [[100, 0, 110, 10]]), [rect]);
  assert.deepEqual(openLand([rect], [[10, 0, 20, 10]]), [[[0, 0], [10, 0], [10, 10], [0, 10]], [[20, 0], [30, 0], [30, 10], [20, 10]], [[0, 10], [30, 10], [30, 20], [0, 20]]]);
});

test('Noeul Park: up its road and its stairs to the level top, with no jump on the way', () => {
  const H = real.hill;
  assert.ok(H.topH > 15 && H.topH < 24, `${H.topH}`);
  for (const t of H.trails) for (let i = 1; i < t.p.length; i++) {
    const [ax, az] = t.p[i - 1], [bx, bz] = t.p[i], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5);
    for (let k = 0, last = null; k <= n; k++) {
      const x = H.x + ax + (bx - ax) * k / n, z = H.z + az + (bz - az) * k / n, y = walk.y(x, z);
      assert.ok(last == null || Math.abs(y - last) < (t.steps ? 0.9 : 0.6), `a step of ${y - last} at ${x},${z}`);
      last = y;
    }
  }
  assert.equal(walk.y(H.x, H.z), H.topH);
  assert.ok(!collision.blocked(H.x, H.z, 0.2));
  const side = H.foot.find(([x, z]) => x > 40 && !H.trails.some((t) => t.p.some((q) => Math.hypot(q[0] - x, q[1] - z) < 20)));
  assert.ok(collision.blocked(H.x + side[0] * 0.93, H.z + side[1] * 0.93, 0.2), 'its slope is shut');
});

test('the parks are open: every path and tent can be walked to', () => {
  let shut = 0, n = 0;
  for (const l of Object.values(data.paths).flat()) for (let i = 0; i < l.length; i += 2) { n++; if (collision.blocked(l[i], l[i + 1], 0.2)) shut++; }
  assert.ok(shut < n * 0.08, `${shut} of ${n} points of the paths are shut`);
  for (const [x, z] of [...data.camp.tents, ...data.camp.fires]) {
    assert.ok(!collision.blocked(x, z, 0.2), `${x},${z}`);
    assert.ok(inPoly(x, z, data.camp.p));
  }
  assert.ok(collision.blocked(data.stadium.x, data.stadium.z, 0.2));
});

test('the baseball diamonds have their home plate in the corner', () => {
  for (const { p } of data.pitches.filter((q) => q.t === 'baseball')) {
    const h = homePlate(p);
    assert.ok(Math.abs(h.a[0] * h.b[0] + h.a[1] * h.b[1]) < 0.35);
    for (const [a, b] of [[8, 8], [5, 2], [2, 5]]) assert.ok(inPoly(h.at[0] + h.a[0] * a + h.b[0] * b, h.at[1] + h.a[1] * a + h.b[1] * b, p));
  }
});

test('it all draws, light enough for a phone, and trees stand off the paths', () => {
  const scene = new THREE.Scene(), g = buildParkGrounds({ scene, real, y: walk.y, lowSpec: true });
  g.update({ x: -4050, z: -700 }, 0.016);
  let tris = 0, draws = 0;
  g.group.traverse((o) => { if (!o.isMesh || !o.visible) return; draws++; tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); assert.ok(o.geometry.attributes.position.array.every(Number.isFinite), o.name); });
  assert.ok(tris < 90e3 && draws < 45, `${Math.round(tris / 1000)}k triangles, ${draws} draws`);
  assert.ok(g.counts.tents > 40 && g.counts.cars > 100);
  g.update({ x: 0, z: 0 }, 0.016);
  assert.equal(g.group.visible, false);
});

test("another place's hill is climbed the same way", () => {
  const h = { ...real.hill, type: 'placehill', x: 5000, z: 5000, huts: [[[5000, 5000], [5001, 5000], [5001, 5001]]] }, decks = [], added = [];
  const w = createNanjiWalk({ landmarks: [...map.landmarks, h], collision: { addDeck: (p) => decks.push(p), add: (l) => added.push(...l) } });
  assert.equal(w.y(5000, 5000), real.hill.topH);
  assert.ok(decks.some((p) => p.some(([x]) => x > 4000)) && added.some((b) => b.p === h.huts[0]));
});

test('stairs in the air (ease 0) leave the ground beside them alone', () => {
  const l = { grid: { x0: -20, z0: -20, cell: 10, w: 5, h: 5, m: Array(25).fill(20) }, top: [], topH: 9, foot: [[-20, -20], [20, -20], [20, 20], [-20, 20]] };
  const at = (ease, x) => skyparkHeight({ ...l, trails: [{ w: 2, p: [[0, -5, 9], [0, 5, 9]], ...ease }] }, x, 0);
  assert.equal(at({ ease: 0 }, 0.5), 9);
  assert.equal(at({ ease: 0 }, 1.5), 2);
  assert.ok(at({}, 1.5) > 2);
});
