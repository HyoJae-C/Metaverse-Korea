// Seoul Botanic Park's lid (core/botanic-lid.js) on the real joined map at the
// live size: nothing of the garden is left under it on the street, and every
// gate, the greenhouse's door and the stamp can be walked to.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadRegionMap } from '../src/core/districts.js';
import { CollisionMap } from '../src/core/collision.js';
import { loadQuarter, quarterFetch } from '../src/game/quarter-map.js';
import { LID, GATES, GLASS_DOOR, inLid, edgeDist, outside } from '../src/core/botanic-lid.js';
import { STAMPS } from '../src/data/stamps.js';

const R = new URL('../public/regions/another-seoul/', import.meta.url);
const read = (f) => JSON.parse(readFileSync(new URL(f, R)));
const region = read('region.json'), { stores } = read('stores.json');
const get = async (f) => read(f);
const map = await loadQuarter(await loadRegionMap(region, quarterFetch(get)), region, get);
const [ox, oz] = region.districts.find((d) => d.id === 'magok').offset;
const l = map.landmarks.find((q) => q.type === 'botanic');
const garden = stores.find((s) => s.id === 'seoul-botanic-garden'), glass = stores.find((s) => s.id === 'seoul-botanic-greenhouse');
const doors = [{ at: garden.at, face: garden.face }, ...garden.doors];
const near = (p) => p.some(([x, z]) => Math.abs(x - ox) < 260 && Math.abs(z - oz) < 300);
const solid = new CollisionMap([...map.buildings, ...(map.blockers || [])].filter((b) => near(b.p)));

test('the shop data has the gates where the lid has them, facing out', () => {
  assert.equal(doors.length, GATES.length);
  GATES.forEach((g, i) => {
    assert.ok(edgeDist(...g.at) < 0.1, `${g.id}: on the lid's edge`);
    assert.ok(Math.hypot(doors[i].at[0] - ox - g.ring[0], doors[i].at[1] - oz - g.ring[1]) < 0.02, g.id);
    assert.ok(Math.abs(doors[i].face - g.ry) < 0.002 && !inLid(...g.ring), g.id);
  });
  const c = Math.cos(GLASS_DOOR.a) * GLASS_DOOR.ring, s = Math.sin(GLASS_DOOR.a) * GLASS_DOOR.ring;
  assert.ok(Math.hypot(glass.at[0] - l.x - c, glass.at[1] - l.z - s) < 0.02 && Math.abs(glass.face - (Math.PI / 2 - GLASS_DOOR.a)) < 0.002, "the greenhouse's own door");
});

test('nothing of the garden is left under the lid, and what is outside stays', () => {
  const under = ([x, z]) => inLid(l.x + x - ox, l.z + z - oz);
  for (const k of ['trees', 'beds', 'reeds', 'benches']) assert.ok(!l[k].some(under), k);
  assert.ok(l.trees.length > 60 && l.benches.length >= 4, `the Open Forest: ${l.trees.length} trees, ${l.benches.length} benches`);
  for (const r of map.roads.filter((q) => q.d === 'magok' && q.k === 'walk' && !q.approx)) for (const [x, z] of r.p) assert.ok(!inLid(x - ox, z - oz) || edgeDist(x - ox, z - oz) < 1.1, 'no walk under it');
  assert.ok(solid.blocked(ox - 40, oz + 20, 0.2) && solid.blocked(l.x, l.z, 0.2), 'you cannot walk into it, or into the glass');
  for (const id of ['botanic-cactus-house', 'info-magok']) { const s = map.quarterShops[id]?.[0] || stores.find((q) => q.id === id).at; assert.ok(!inLid(s[0] - ox, s[1] - oz), id); }
  for (const e of region.subway.stations.find((s) => s.id === 'magongnaru-station').exits) assert.ok(!inLid(e.at[0] - ox, e.at[1] - oz) && edgeDist(e.at[0] - ox, e.at[1] - oz) > 3, `exit ${e.n}`);
});

test('a walk under the lid is cut at its edge', () => {
  const p = outside([[-120, 0], [80, 0]]);
  assert.equal(p.length, 2);
  for (const q of p) for (const [x, z] of q) assert.ok(!inLid(x, z));
  assert.ok(LID.length > 40);
});

test('every gate, the door of the glass and the stamp can be walked to from the station', () => {
  const S = 0.5, key = (i, k) => i * 10000 + k, at = ([x, z]) => [Math.round((x - ox) / S), Math.round((z - oz) / S)];
  const start = at(garden.doors[0].at), seen = new Set([key(...start)]), q = [start];
  while (q.length) {
    const [i, k] = q.pop();
    for (const [a, b] of [[i + 1, k], [i - 1, k], [i, k + 1], [i, k - 1]]) {
      if (Math.abs(a * S) > 240 || Math.abs(b * S) > 280 || seen.has(key(a, b)) || solid.blocked(ox + a * S, oz + b * S, 0.15)) continue;
      seen.add(key(a, b)); q.push([a, b]);
    }
  }
  const stamp = STAMPS.find((s) => s.id === 'botanic').place.at, exit = region.subway.stations.find((s) => s.id === 'magongnaru-station').exits[0].at;
  const reach = (p) => { const [i, k] = at(p); for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) if (seen.has(key(i + a, k + b))) return true; return false; };
  for (const [n, p] of [...doors.map((d, i) => [GATES[i].id, d.at]), ['glass', glass.at], ['stamp', stamp], ['exit 3', exit]]) assert.ok(reach(p), n);
});
