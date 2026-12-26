// Seokchon Lake's real shore and the 57% island (?scale=quarter): src/game/quarter-lake.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BUILT, PEOPLE_Q } from '../src/core/world-scale.js';
import { quarterLake } from '../src/game/quarter-lake.js';
import { mergeDistricts } from '../src/core/districts.js';
import { CollisionMap, pointInPoly } from '../src/core/collision.js';
import { STAMPS } from '../src/data/stamps.js';

const R = new URL('../public/regions/another-seoul/', import.meta.url);
const read = (f) => JSON.parse(readFileSync(new URL(f, R), 'utf8'));
const lake = read(`quarter/lake${BUILT}.json`);
const offset = read('region.json').districts.find((d) => d.id === 'songpa').offset;
const make = () => {
  const map = mergeDistricts([{ id: 'songpa', offset, map: read('districts/songpa.json') }]);
  return { map, q: quarterLake(map, structuredClone(lake)) };
};
const area = (p) => Math.abs(p.reduce((s, [x, z], i) => { const [a, b] = p[(i + 1) % p.length]; return s + x * b - a * z; }, 0)) / 2;
const world = (o, [x, z]) => { const k = o.k || 1, c = Math.cos(o.ry) * k, s = Math.sin(o.ry) * k; return [o.at[0] + x * c + z * s, o.at[1] - x * s + z * c]; };

test('the lake is its real size, on one shore, with the island in it', () => {
  const { map } = make(), shores = map.landmarks.filter((l) => l.type === 'lakeshore');
  assert.equal(shores.length, 1);
  assert.ok(Math.abs(area(shores[0].lakes[0].shore) - 10539) < 60, 'the real lake at 1/4 is 10,539 m2');
  assert.equal(map.areas.filter((a) => a.sunk).length, 2);
});

test('the island room is as small as the people, on the island drawn in the lake, and its doors come along', () => {
  const { q } = make(), stores = read('stores.json').stores.filter((s) => s.id.startsWith('another-land'));
  q.park(stores);
  const { open } = stores.find((s) => s.open), drawn = lake.parks.at(-1);
  assert.ok(Math.abs(open.k - PEOPLE_Q) < 1e-3);
  for (const p of open.lawn) { const [x, z] = world(open, p); assert.ok(Math.min(...drawn.map(([a, b]) => Math.hypot(a - x, b - z))) < 0.15); }
  for (const s of stores) assert.ok(pointInPoly(...s.at, drawn), s.id);
});

test('you can cross the bridge and walk round the lake, but not onto the water', () => {
  const { map } = make(), col = new CollisionMap(map.blockers.concat(map.buildings)), r = 0.35 * PEOPLE_Q;
  const road = (en) => map.roads.find((o) => o.n?.en === en);
  for (const en of ['Modu Land Bridge', 'Seokchon Lake walk', 'Songpa-daero']) {
    const { p } = road(en);
    for (let i = 1; i < p.length; i++) for (let t = 0; t <= 1; t += 0.05) {
      const x = p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, z = p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t;
      if (Math.hypot(x - 1035, z - 960) < 150) assert.ok(!col.blocked(x, z, r), `${en} at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    }
  }
  for (let z = 978; z < 983; z += 0.1) assert.ok(!col.blocked(973, z, r), `onto the island at z ${z.toFixed(1)}`);
  assert.ok(col.blocked(1015, 1000, r) && col.blocked(1085, 926, r));
  const stamp = make().q.stamps(STAMPS).find((s) => s.id === 'seokchon').place.at;
  assert.ok(!col.blocked(...stamp, 0.6));
  assert.deepEqual(STAMPS.find((s) => s.id === 'seokchon').place.at, [958, 1071]); // (today's game keeps its own)
});
