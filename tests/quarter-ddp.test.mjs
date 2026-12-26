// DDP at its real size and place (?scale=quarter): src/game/quarter-sites.js,
// quarter/ddp.json (tools/seoul-city/build_ddp.py).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PEOPLE_Q } from '../src/core/world-scale.js';
import { applyQuarter } from '../src/game/quarter-map.js';
import { withSite, ddpMoves } from '../src/game/quarter-sites.js';
import { mergeDistricts } from '../src/core/districts.js';
import { CollisionMap, pointInPoly } from '../src/core/collision.js';
import { blockersOf, outsideOf } from '../src/core/subway.js';
import { landmarkPlaces } from '../src/game/landmark-search.js';
import { STAMPS } from '../src/data/stamps.js';

const ctx = new Proxy({}, { get: (t, k) => (k === 'measureText' ? () => ({ width: 10 }) : () => {}) });
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
const { nearestFacade } = await import('../src/core/storefronts.js');

const R = 0.35 * PEOPLE_Q, root = new URL('../public/regions/another-seoul/', import.meta.url);
const read = (f) => JSON.parse(readFileSync(new URL(f, root), 'utf8'));
const region = read('region.json'), ddp = read('quarter/ddp.json'), offset = region.districts.find((d) => d.id === 'euljiro').offset;
const moves = ddpMoves(region, ddp);
const map = mergeDistricts([{ id: 'euljiro', offset, map: withSite(read('districts/euljiro.json'), ddp) }]);
applyQuarter(map, 'euljiro', read('quarter/euljiro.json'), offset);
const exit = region.subway.stations.find((s) => s.id === 'ddp-station').exits.find((e) => e.n === 1);
const body = map.buildings.filter((b) => b.n?.en === 'Dongdaemun Design Plaza');
const col = new CollisionMap(map.buildings.concat(map.blockers, blockersOf(exit)));
const area = (p) => Math.abs(p.reduce((s, [x, z], i) => { const [a, b] = p[(i + 1) % p.length]; return s + x * b - a * z; }, 0)) / 2;
const spots = { door: moves.stores['ddp-hall'][0], plaza: ddp.zones['G-1'], stamp: ddp.stamps.ddp };

test('one DDP, at its real size at 1/4, drawn on the ground you bump into', () => {
  assert.equal(body.length, 1);
  const drawn = map.landmarks.filter((l) => l.type === 'ddp');
  assert.equal(drawn.length, 1);
  const [l] = drawn, at = l.outline.map(([x, z]) => [l.x + x * l.sc[0], l.z + z * l.sc[0]]);
  assert.ok(Math.abs(area(at) - 1418) < 10, `${area(at)} m2`);
  const more = area(body[0].p) - area(at); // (the way in's glass box stands out of the curve)
  assert.ok(more > 0 && more < 25, `${more} m2 more`);
  const door = nearestFacade(map.buildings, ...spots.door);
  assert.ok(Math.hypot(door.x - (l.x + l.door[0] * l.sc[0]), door.z - (l.z + l.door[1] * l.sc[0])) < 1 && door.nx > 0.99, 'the hall\'s door is on that glass');
  for (const [x, z] of l.core) assert.ok(pointInPoly(l.x + x * l.sc[0], l.z + z * l.sc[0], body[0].p), 'the inner line is inside');
  assert.ok(!map.landmarks.some((q) => q.type === 'citywall' && pointInPoly(q.x, q.z, body[0].p)), 'the wall is not in it');
});

test('from the subway you can walk to the hall, the meeting spot, the stamp and the wall', () => {
  const out = outsideOf(exit), step = 0.4, seen = new Set(), todo = [[0, 0]], reach = new Set();
  assert.ok(!col.blocked(out.x, out.z, R), 'the exit opens');
  const left = new Map(Object.entries({ ...spots, wall: [-986.5, -631], north: [-1006, -662] }));
  while (todo.length && left.size) {
    const [i, j] = todo.pop(), key = `${i},${j}`, x = out.x + i * step, z = out.z + j * step;
    if (seen.has(key) || x < -1060 || x > -945 || z < -680 || z > -570) continue;
    seen.add(key);
    if (col.blocked(x, z, R)) continue;
    for (const [n, p] of left) if (Math.hypot(p[0] - x, p[1] - z) < step) { reach.add(n); left.delete(n); }
    todo.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
  }
  assert.deepEqual([...left.keys()], []);
  for (const [n, p] of Object.entries(spots)) assert.ok(!col.blocked(...p, n === 'stamp' ? 0.5 : R), n);
});

test('its hall, meeting spot, stamp and search spot move with it; today\'s lists stay', () => {
  assert.deepEqual(moves.stamps(STAMPS).find((s) => s.id === 'ddp').place.at, spots.stamp);
  assert.deepEqual(STAMPS.find((s) => s.id === 'ddp').place.at, [-976, -577]);
  assert.deepEqual(moves.zones([{ id: 'G-1', at: [0, 0] }, { id: 'A', at: [1, 1] }]).map((z) => z.at), [spots.plaza, [1, 1]]);
  const go = landmarkPlaces(map.landmarks).find((s) => s.key === 'ddp');
  assert.ok(!col.blocked(go.x, go.z, R));
});
