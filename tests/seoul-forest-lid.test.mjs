// Seoul Forest on the street and as a room: its real ground is closed
// (core/seoul-forest-lid.js) on the real joined map at the live size, every
// gate can be walked to from the station and from Seongsu Bridge's road, and
// in the room every gate, gallery and stand can be walked to from every gate.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadRegionMap } from '../src/core/districts.js';
import { CollisionMap } from '../src/core/collision.js';
import { loadQuarter, quarterFetch } from '../src/game/quarter-map.js';
import { FOREST_ID, GATES, LIDS, inLids, lidEdge, inPoly, edgeDist } from '../src/core/seoul-forest-lid.js';
import { WALKS, LAND, LAKE, WETLAND, ECO_POND } from '../src/data/seoul-forest-plan.js';
import { BOOTH, CLEAR, DEER, GALLERIES, HILL, HOUSE, ITEMS, STAMP } from '../src/core/seoul-forest-places.js';
import { STAMPS } from '../src/data/stamps.js';

const R = new URL('../public/regions/another-seoul/', import.meta.url);
const read = (f) => JSON.parse(readFileSync(new URL(f, R)));
const region = read('region.json'), { stores } = read('stores.json');
const get = async (f) => read(f);
const map = await loadQuarter(await loadRegionMap(region, quarterFetch(get)), region, get);
const park = stores.find((s) => s.id === FOREST_ID);
const doors = [{ at: park.at, face: park.face }, ...park.doors];
const osm = JSON.parse(readFileSync(new URL('../scripts/data/seoul-forest-osm.json', import.meta.url)));
const inLand = (x, z) => inPoly(x, z, LAND[0]) && !LAND.slice(1).some((p) => inPoly(x, z, p));

test('the shop data has the gates where the lid has them, facing out', () => {
  assert.equal(doors.length, 6);
  GATES.forEach((g, i) => {
    assert.ok(lidEdge(...g.at) < 0.1, `${g.id}: on the lid's edge (${lidEdge(...g.at)})`);
    assert.ok(Math.hypot(doors[i].at[0] - g.ring[0], doors[i].at[1] - g.ring[1]) < 0.02, g.id);
    assert.ok(Math.abs(doors[i].face - g.face) < 0.002 && !inLids(...g.ring), g.id);
    assert.ok(inLand(g.x, g.z), `${g.id}: you stand in the room's land`);
  });
});

test('the lid is the real park, nothing of ours stands in it, and no street runs through it', () => {
  for (const p of LIDS) for (const [x, z] of p) assert.ok(osm.park.some((q) => inPoly(x, z, q) || edgeDist(x, z, q) < 3), `${x},${z}`);
  assert.ok(!map.buildings.some((b) => b.p.every(([x, z]) => inLids(x, z))), 'no building under it');
  for (const r of map.roads) if (r.k !== 'walk' && r.k !== 'service') for (const [x, z] of r.p) assert.ok(!inLids(x, z), `${r.k} ${x},${z}`);
  for (const l of map.landmarks) if (l.type !== 'forestlid' && Number.isFinite(l.x)) assert.ok(!inLids(l.x, l.z), `${l.type} ${l.x},${l.z}`);
});

// Everywhere you can walk to from (x, z), by half metres.
function flood(blocked, [x, z], [x0, z0, x1, z1]) {
  const S = 0.5, key = (i, k) => i * 10000 + k, q = [[Math.round(x / S), Math.round(z / S)]], seen = new Set([key(...q[0])]);
  while (q.length) {
    const [i, k] = q.pop();
    for (const [a, b] of [[i + 1, k], [i - 1, k], [i, k + 1], [i, k - 1]]) {
      if (a * S < x0 || a * S > x1 || b * S < z0 || b * S > z1 || seen.has(key(a, b)) || blocked(a * S, b * S)) continue;
      seen.add(key(a, b)); q.push([a, b]);
    }
  }
  return ([X, Z], r = 0.6) => { const i = Math.round(X / S), k = Math.round(Z / S), n = Math.ceil(r / S); for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) if (seen.has(key(i + a, k + b))) return true; return false; };
}

test('every gate can be walked to from the station, and none of the wood', () => {
  const box = [-620, -230, -200, 260], solid = new CollisionMap([...map.buildings, ...(map.blockers || [])].filter((b) => b.p.some(([x, z]) => x > box[0] - 50 && x < box[2] + 50 && z > box[1] - 50 && z < box[3] + 50)));
  const reach = flood((x, z) => solid.blocked(x, z, 0.15), park.at, box);
  GATES.forEach((g) => assert.ok(reach(g.ring), g.id));
  for (const e of region.subway.stations.find((s) => s.id === 'seoul-forest-station').exits) assert.ok(reach(e.at, 3), `exit ${e.n}`);
  assert.ok(!reach([-346, 20]) && !reach([-490, 30]) && !reach([-340, -140]), 'no way into the wood');
  const zone = read('zones.json').zones.find((z) => z.id === 'A-7').at, start = region.spawn.starts.find((s) => s.k === 'heal').at;
  assert.ok(reach(zone) && reach(start), 'the meeting sign and the start');
});

test('in the room: its walks join every gate, and the things to see stand clear of water, walks and each other', () => {
  const near = (x, z) => Math.min(...WALKS.map((w) => { let d = Infinity; for (let i = 1; i < w.length - 2; i += 2) d = Math.min(d, edgeDist(x, z, [[w[i], w[i + 1]], [w[i + 2], w[i + 3]]])); return d - w[0] / 2; }));
  for (const g of GATES) assert.ok(near(g.x, g.z) < 1.5, `${g.id} on a walk (${near(g.x, g.z).toFixed(1)})`);
  const wet = (x, z) => [LAKE, WETLAND, ECO_POND].some((p) => inPoly(x, z, p));
  for (const [n, x, z] of [['deer', DEER.x, DEER.z], ['hill', HILL.x, HILL.z], ['greenhouse', HOUSE.x, HOUSE.z], ['booth', BOOTH.x, BOOTH.z], ['stamp', ...STAMP.at], ...GALLERIES.flatMap((g) => [[g.id, g.x, g.z], [g.id + ' door', g.dx, g.dz]]), ...ITEMS.filter((l) => l.type === 'sign').map((l) => [l.title.en, l.x, l.z])]) assert.ok(inLand(x, z) && !wet(x, z), `${n} ${x},${z}`);
  GALLERIES.forEach((g, i) => { for (const h of GALLERIES.slice(i + 1)) assert.ok(Math.hypot(g.x - h.x, g.z - h.z) > 8, `${g.n}${h.n}`); const s = stores.find((q) => q.id === g.id); assert.ok(s.inside === FOREST_ID && Math.hypot(s.at[0] - g.x, s.at[1] - g.z) < 0.1 && Math.hypot(s.go[0] - park.at[0], s.go[1] - park.at[1]) < 0.1, g.id); });
  assert.ok(CLEAR.length > 20);
  assert.deepEqual(STAMPS.find((s) => s.id === 'seoul-forest').place.at, STAMP.at);
  const has = new Set(ITEMS.map((l) => l.mark || l.type).concat('tandemrental'));
  for (const k of map.landmarks.find((l) => l.type === 'forestlid').inside) assert.ok(has.has(k), k);
});
