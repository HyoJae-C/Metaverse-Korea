// Olympic Park and Children's Grand Park as they really lie at the all-1/4
// size (game/quarter-places-remade.js, tools/seoul-city/build_park.py).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { mergeDistricts } from '../src/core/districts.js';
import { applyQuarter } from '../src/game/quarter-map.js';
import { shrinkLandmarks } from '../src/game/quarter-landmarks.js';
import { addPlaces } from '../src/game/quarter-places.js';
import { REMADE } from '../src/game/quarter-places-remade.js';
import { build } from '../src/game/park-grounds.js';
import { pointInPoly } from '../src/core/collision.js';

const read = (f) => JSON.parse(readFileSync(new URL('../public/regions/another-seoul/' + f, import.meta.url)));
const region = read('region.json'), parts = ['olympic-park', 'grand-park', 'seongsu'].map((id) => { const d = region.districts.find((q) => q.id === id); return { id, map: read(d.map), offset: d.offset }; });
const map = mergeDistricts(parts);
for (const id of ['olympic-park', 'grand-park']) applyQuarter(map, id, read(`quarter/${id}.json`), region.districts.find((d) => d.id === id).offset);
shrinkLandmarks(map);
await addPlaces(map, async (f) => read(f), REMADE);
const [olympic, cgp] = REMADE.map((r) => read(`quarter/places/${r.id}.json`));
const lm = (t) => map.landmarks.find((l) => l.type === t);
const walls = [...map.buildings, ...map.blockers].filter((b) => b.d !== 'closed');
const hits = (x, z) => walls.filter((b) => pointInPoly(x, z, b.p));

test('what the game keeps there stands in its park, and its doors are clear', () => {
  for (const [data, types] of [[olympic, ['peacegate', 'skatepark', 'basketball', 'lonetree', 'poolhall']], [cgp, ['cgpgate', 'zooentrance']]]) for (const t of types) assert.ok(pointInPoly(lm(t).x, lm(t).z, data.ground[0]), t);
  for (const id of ['olympic-park-pool', 'info-olympic-park', 'cgp-zoo', 'info-grand-park']) { const [[x, z]] = map.quarterShops[id]; assert.deepEqual(hits(x, z), [], id); }
  assert.deepEqual(hits(...map.quarterTroupe), []);
});

test('you walk through both gates', () => {
  for (const l of [lm('peacegate'), lm('cgpgate')]) for (const v of [-3, -1, 0, 1, 3]) assert.deepEqual(hits(l.x + Math.sin(l.ry) * v, l.z + Math.cos(l.ry) * v), [], `${l.type} ${v}`);
});

test("today's inside is gone", () => {
  assert.ok(!lm('zoofence'));
  assert.equal(map.areas.filter((a) => ['olympic-park', 'grand-park'].includes(a.d)).length, 0);
});

test('both draw, light enough for a phone', () => {
  for (const data of [olympic, cgp]) {
    const scene = new THREE.Scene(), g = build({ scene, data, lowSpec: true });
    g.update({ x: (data.box[0] + data.box[2]) / 2, z: (data.box[1] + data.box[3]) / 2 }, 0.016);
    let tris = 0, draws = 0;
    g.group.traverse((o) => { if (!o.isMesh || !o.visible) return; draws++; tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); });
    assert.ok(tris < 90e3 && draws < 40, `${Math.round(tris / 1000)}k triangles, ${draws} draws`);
  }
});
