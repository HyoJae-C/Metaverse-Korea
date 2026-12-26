// The Anyangcheon's park and Gocheok Sky Dome at the all-1/4 size
// (game/quarter-places-west.js, tools/seoul-city/build_anyangcheon.py and
// build_gocheok.py): on foot from Mokdong, over the river and on to the dome,
// and what is drawn.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { loadRegionMap } from '../src/core/districts.js';
import { CollisionMap, pointInPoly } from '../src/core/collision.js';
import { cellsOf } from '../src/game/quarter-fill.js';
import { loadQuarter } from '../src/game/quarter-map.js';
import { build } from '../src/game/anyangcheon-grounds.js';
import { build as buildDome } from '../src/game/gocheok-grounds.js';

const R = new URL('../public/regions/another-seoul/', import.meta.url);
const read = (f) => JSON.parse(readFileSync(new URL(f, R)));
const region = read('region.json'), fetchJson = async (f) => read(f);
const map = await loadRegionMap(region, fetchJson);
await loadQuarter(map, region, fetchJson);
const place = (id) => map.quarterPlaces.find((s) => s.id === id).data, data = place('anyangcheon'), dome = place('gocheok');
const open = [...data.open, ...dome.open], ground = [...data.ground, ...dome.ground];
const collision = new CollisionMap(map.buildings), RADIUS = 0.2;
collision.add(map.blockers);
for (const d of map.decks) collision.addDeck(d);
{ // The filled-in houses beside the opened land, solid as in game/quarter-fill.js.
  const index = read('quarter/fill/index.json'), T = index.tile, near = ([x, z]) => open.some(([x0, z0, x1, z1]) => x > x0 - 10 && x < x1 + 10 && z > z0 - 10 && z < z1 + 10);
  for (const [tx, tz] of index.tiles) {
    if ((tx + 1) * T < -4250 || tx * T > -3750 || (tz + 1) * T < 600 || tz * T > 1400) continue;
    for (const c of cellsOf(read(`quarter/fill/${tx}_${tz}.json`), [tx, tz], index).values()) collision.add(c.list.filter((b) => near(b.p[0]) && !b.p.some(([x, z]) => ground.some((g) => pointInPoly(x, z, g)))));
  }
}

const seen = new Set(), S = 0.5, key = (x, z) => Math.round(x / S) + ',' + Math.round(z / S);
{ // Everywhere you can walk to from Mokdong's end of Anyangcheon-ro, by half metres.
  const [sx, sz] = data.roads[0].p[0], [x0, z0, x1, z1] = [-4240, 600, -3780, 1400], queue = [[Math.round(sx / S), Math.round(sz / S)]];
  seen.add(queue[0].join());
  for (let q = 0; q < queue.length; q++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const i = queue[q][0] + a, j = queue[q][1] + b, x = i * S, z = j * S;
    if (x < x0 || x > x1 || z < z0 || z > z1 || seen.has(i + ',' + j) || collision.blocked(x, z, RADIUS)) continue;
    seen.add(i + ',' + j); queue.push([i, j]);
  }
}

test('the streets to the park and the dome are clear', () => {
  for (const r of [...data.roads, ...dome.roads]) for (const [x, z] of r.p) assert.ok(!collision.blocked(x, z, RADIUS) && seen.has(key(x, z)), `${r.n.en} is shut at ${x}, ${z}`);
});

test('both banks can be reached on foot, the river cannot', () => {
  let n = 0, got = 0;
  for (const l of Object.values(data.paths).flat()) for (let i = 0; i < l.length; i += 2) { n++; if (seen.has(key(l[i], l[i + 1]))) got++; }
  assert.ok(got > n * 0.93, `${got} of ${n} points of the paths can be reached`);
  for (const l of data.low) for (const q of l) assert.ok(seen.has(key(...q)), `the footbridge at ${q}`);
  assert.ok(collision.blocked(-3924, 860, RADIUS), 'the river');
});

test('round the dome, not through it', () => {
  const mid = dome.dome.reduce((s, q) => [s[0] + q[0] / dome.dome.length, s[1] + q[1] / dome.dome.length], [0, 0]);
  assert.ok(collision.blocked(...mid, RADIUS));
  const round = dome.dome.filter(([x, z]) => seen.has(key(mid[0] + (x - mid[0]) * 1.08, mid[1] + (z - mid[1]) * 1.08)));
  assert.ok(round.length > dome.dome.length * 0.8, `${round.length} of ${dome.dome.length} corners`);
  assert.ok(Math.abs(dome.h - 62 / 4) < 0.1);
});

for (const [name, make, d, budget] of [['the park', build, data, 90e3], ['the dome', buildDome, dome, 12e3]]) test(`${name} draws, light enough for a phone`, () => {
  globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }) }) };
  const g = make({ scene: new THREE.Scene(), data: d, lowSpec: true });
  g.update({ x: (d.box[0] + d.box[2]) / 2, z: (d.box[1] + d.box[3]) / 2 }, 0.1);
  let tris = 0, draws = 0;
  g.group.traverse((o) => { if (!o.isMesh || !o.visible) return; draws++; tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); assert.ok(o.geometry.attributes.position.array.every(Number.isFinite), o.name); });
  assert.ok(tris < budget && draws < 40, `${Math.round(tris / 1000)}k triangles, ${draws} draws`);
});
