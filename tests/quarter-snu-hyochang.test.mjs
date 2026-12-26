// Seoul National University's gate and Hyochang Park at the all-1/4 size
// (game/quarter-places-west.js, tools/seoul-city/build_snu.py and
// build_hyochang.py): on foot from the streets there were, and what is drawn.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { loadRegionMap } from '../src/core/districts.js';
import { CollisionMap, pointInPoly } from '../src/core/collision.js';
import { cellsOf } from '../src/game/quarter-fill.js';
import { loadQuarter } from '../src/game/quarter-map.js';
import { build as buildSnu } from '../src/game/snu-grounds.js';
import { build as buildHyochang } from '../src/game/hyochang-grounds.js';

const R = new URL('../public/regions/another-seoul/', import.meta.url);
const read = (f) => JSON.parse(readFileSync(new URL(f, R)));
const region = read('region.json'), fetchJson = async (f) => read(f);
const map = await loadRegionMap(region, fetchJson);
await loadQuarter(map, region, fetchJson);
const place = (id) => map.quarterPlaces.find((s) => s.id === id).data, snu = place('snu'), hyo = place('hyochang');
const open = [...snu.open, ...hyo.open], ground = [...snu.ground, ...hyo.ground];
const collision = new CollisionMap(map.buildings), RADIUS = 0.2;
collision.add(map.blockers);
for (const d of map.decks) collision.addDeck(d);
{ // The filled-in houses beside the opened land, solid as in game/quarter-fill.js.
  const index = read('quarter/fill/index.json'), T = index.tile, near = ([x, z]) => open.some(([x0, z0, x1, z1]) => x > x0 - 10 && x < x1 + 10 && z > z0 - 10 && z < z1 + 10);
  for (const [tx, tz] of index.tiles) {
    if (!((tx + 1) * T > -2420 && tx * T < -1950 && (((tz + 1) * T > 1580 && tz * T < 2230) || ((tz + 1) * T > -150 && tz * T < 240)))) continue;
    for (const c of cellsOf(read(`quarter/fill/${tx}_${tz}.json`), [tx, tz], index).values()) collision.add(c.list.filter((b) => near(b.p[0]) && !b.p.some(([x, z]) => ground.some((g) => pointInPoly(x, z, g)))));
  }
}

const S = 0.5, key = (x, z) => Math.round(x / S) + ',' + Math.round(z / S);
// Everywhere you can walk to from (sx, sz) inside a box, by half metres.
function flood([sx, sz], [x0, z0, x1, z1]) {
  const queue = [[Math.round(sx / S), Math.round(sz / S)]], seen = new Set([queue[0].join()]);
  for (let q = 0; q < queue.length; q++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const i = queue[q][0] + a, j = queue[q][1] + b, x = i * S, z = j * S;
    if (x < x0 || x > x1 || z < z0 || z > z1 || seen.has(i + ',' + j) || collision.blocked(x, z, RADIUS)) continue;
    seen.add(i + ',' + j); queue.push([i, j]);
  }
  return seen;
}
const middle = (p) => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];

test("down Gwanak-ro to the university's gate, and through it", () => {
  const seen = flood(snu.roads[0].p[0], [-2420, 1590, -2150, 2230]);
  for (const q of snu.roads[0].p) assert.ok(seen.has(key(...q)), `Gwanak-ro is shut at ${q}`);
  const { x, z, w } = snu.gate;
  for (const dz of [-2, 0, 2]) assert.ok(seen.has(key(x + w * 0.19, z + dz)), `under the gate at ${dz}`);
  assert.ok(collision.blocked(x - w * 0.24, z, RADIUS), 'its column is solid');
  assert.ok(Math.abs(w - 4.55) < 0.1, 'as wide as the real one');
});

test('from Baekbeom-ro into Hyochang Park and round it', () => {
  const seen = flood(hyo.roads[0].p[0], [-2190, -100, -1950, 230]);
  for (const r of hyo.roads) for (const q of r.p) assert.ok(seen.has(key(...q)), `${r.n.en} is shut at ${q}`);
  let n = 0, got = 0;
  for (const l of Object.values(hyo.paths).flat()) for (let i = 0; i < l.length; i += 2) { n++; if (seen.has(key(l[i], l[i + 1]))) got++; }
  assert.ok(got > n * 0.9, `${got} of ${n} points of the paths can be reached`);
  assert.ok(collision.blocked(...middle(hyo.field), RADIUS), 'the stadium is looked at from outside');
});

test('nothing of the graves, the shrine or the statues is made up', () => {
  assert.deepEqual(hyo.art, []);
  assert.ok(hyo.approx['left out']);
  assert.ok(!hyo.houses.some((h) => Math.hypot(middle(h.p)[0] + 2100, middle(h.p)[1] + 21) < 4), 'the shrine is not a plain house');
});

for (const [name, make, d] of [['the gate', buildSnu, snu], ['Hyochang Park', buildHyochang, hyo]]) test(`${name} draws, light enough for a phone`, () => {
  const g = make({ scene: new THREE.Scene(), data: d, lowSpec: true });
  g.update({ x: (d.box[0] + d.box[2]) / 2, z: (d.box[1] + d.box[3]) / 2 }, 0.1);
  let tris = 0, draws = 0;
  g.group.traverse((o) => { if (!o.isMesh || !o.visible) return; draws++; tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); assert.ok(o.geometry.attributes.position.array.every(Number.isFinite), o.name); });
  assert.ok(tris < 40e3 && draws < 40, `${Math.round(tris / 1000)}k triangles, ${draws} draws`);
});
