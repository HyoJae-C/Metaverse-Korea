// Seonyudo Park at the all-1/4 size (game/quarter-places-west.js,
// tools/seoul-city/build_seonyudo.py): the way there over its two bridges, the
// gardens, and what is drawn.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { loadRegionMap } from '../src/core/districts.js';
import { CollisionMap } from '../src/core/collision.js';
import { bridgeY, deckHeight } from '../src/core/han-bridges.js';
import { loadQuarter } from '../src/game/quarter-map.js';
import { build } from '../src/game/seonyudo-grounds.js';

const R = new URL('../public/regions/another-seoul/', import.meta.url);
const read = (f) => JSON.parse(readFileSync(new URL(f, R)));
const region = read('region.json'), fetchJson = async (f) => read(f);
const map = await loadRegionMap(region, fetchJson);
await loadQuarter(map, region, fetchJson);
const data = map.quarterPlaces.find((s) => s.id === 'seonyudo').data;
const collision = new CollisionMap(map.buildings);
collision.add(map.blockers);
for (const d of map.decks) collision.addDeck(d);
const y = (x, z) => bridgeY(map.bridges, x, z), RADIUS = 0.2;

// Walks a line: nothing in the way, and no jump in height.
function walk(pts, step = 0.25, jump = 0.35) {
  let last = null;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], n = Math.ceil(Math.hypot(bx - ax, bz - az) / step);
    for (let k = 0; k <= n; k++) {
      const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n, h = y(x, z);
      assert.ok(!collision.blocked(x, z, RADIUS), `shut at ${x.toFixed(1)}, ${z.toFixed(1)}`);
      assert.ok(last == null || Math.abs(h - last) < jump, `a step of ${(h - last).toFixed(2)} at ${x.toFixed(1)}, ${z.toFixed(1)}`);
      last = h;
    }
  }
}

test('Yanghwa Bridge: on foot from Hapjeong to the island and on to Yangpyeong-ro', () => {
  walk(data.roads.flatMap((r) => r.p));
  const north = data.bridges[0], mid = north.pts[Math.floor(north.pts.length / 2)];
  assert.ok(y(...mid) > 5, 'high enough for the boats');
});

test('Seonyugyo: over its arch to the lookout deck, and down the stairs into the park', () => {
  const [deck, span, stair] = data.bridges.filter((b) => b.own);
  walk([[span.pts[0][0] - 0.8, span.pts[0][1] + 1.1], ...span.pts, stair.pts[0], stair.pts[1]]);
  walk([stair.pts[0], [deck.pts[1][0] - 0.3, deck.pts[1][1] + 0.5]]);
  assert.equal(y(...deck.pts[0]), 2);
  const [[ax, az], [bx, bz]] = deck.pts;
  assert.ok(collision.blocked((ax + bx) / 2 - (bz - az) / deck.len * 2.6, (az + bz) / 2 + (bx - ax) / deck.len * 2.6, RADIUS), 'nobody walks under it');
});

test('a bridge with no shape of its own keeps its height', () => {
  const b = { len: 100, low: 0, top: 5.5, ramp: [20, 20] };
  assert.deepEqual([0, 10, 50, 90, 100].map((s) => deckHeight(b, s)), [0, 2.75, 5.5, 2.75, 0]);
  assert.deepEqual([-1, 0, 5, 10, 12].map((s) => deckHeight({ ...b, ys: [[0, 1], [10, 3]] }, s)), [1, 1, 2, 3, 3]);
});

test('the island and the bank are open, the river is not', () => {
  let shut = 0, n = 0;
  for (const l of Object.values(data.paths).flat()) for (let i = 0; i < l.length; i += 2) { n++; if (collision.blocked(l[i], l[i + 1], RADIUS)) shut++; }
  assert.ok(shut < n * 0.05, `${shut} of ${n} points of the paths are shut`);
  for (const q of [[-3440, -20], [-3480, 60], [-3330, 60], [-3338, 160], [-3600, -80]]) assert.ok(collision.blocked(...q, RADIUS), `${q}`);
  for (const p of data.solid) for (const h of data.houses) assert.ok(!h.p.some((q) => Math.hypot(q[0] - p[0][0], q[1] - p[0][1]) < 0.3));
});

test('nothing of what was only to look at is left there', () => {
  assert.ok(!map.landmarks.some((l) => l.which === 'yanghwa'));
  assert.equal(map.areas.filter((a) => a.k === 'park' && a.n?.en === 'Seonyudo Park').length, 1);
  assert.ok(!map.areas.some((a) => a.d === 'mangwon' && a.k === 'park' && a.p.some(([x, z]) => Math.hypot(x + 3440, z - 30) < 60)));
});

test('it all draws, light enough for a phone', () => {
  const g = build({ scene: new THREE.Scene(), data, lowSpec: true });
  g.update({ x: -3440, z: 30 });
  let tris = 0, draws = 0;
  g.group.traverse((o) => { if (!o.isMesh || !o.visible) return; draws++; tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); assert.ok(o.geometry.attributes.position.array.every(Number.isFinite), o.name); });
  assert.ok(tris < 60e3 && draws < 30, `${Math.round(tris / 1000)}k triangles, ${draws} draws`);
  g.update({ x: 0, z: 0 });
  assert.equal(g.group.visible, false);
});
