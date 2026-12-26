// All of Seoul is open ground at the all-1/4 size (game/quarter-city.js), and
// drawn on the map (game/map-fill.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadRegionMap } from '../src/core/districts.js';
import { computeBounds } from '../src/core/world.js';
import { CollisionMap, pointInPoly } from '../src/core/collision.js';
import { loadQuarter, quarterFetch } from '../src/game/quarter-map.js';
import { outsideCity } from '../src/game/quarter-city.js';
import { tilePaths } from '../src/game/map-fill.js';

const R = new URL('../public/regions/another-seoul/', import.meta.url);
const read = (f) => JSON.parse(readFileSync(new URL(f, R)));
const fetchJson = async (f) => read(f);
const seoul = read('seoul.json'), region = read('region.json');
const map = await loadRegionMap(region, quarterFetch(fetchJson));
await loadQuarter(map, region, fetchJson);

test('no land inside a gu is closed; past the city\'s edge it is', () => {
  const shut = new CollisionMap(map.blockers.filter((b) => b.d === 'closed'));
  let inside = 0, outside = 0;
  for (let x = -6800; x < 3200; x += 70) for (let z = -4700; z < 3600; z += 70) {
    const on = seoul.gu.some((d) => pointInPoly(x, z, d.p));
    if (on) { // (the edge itself goes by 10 m squares)
      if (![[12, 0], [-12, 0], [0, 12], [0, -12]].every(([a, b]) => seoul.gu.some((d) => pointInPoly(x + a, z + b, d.p)))) continue;
      inside++; assert.ok(!shut.blocked(x, z, 0.1), `${x},${z} is closed`); } else if (shut.blocked(x, z, 0.1)) outside++;
  }
  assert.ok(inside > 6000 && outside > 6000, `${inside} ${outside}`);
});

test('the ground and the walk reach every gu', () => {
  const b = computeBounds(map);
  for (const d of seoul.gu) for (const [x, z] of d.p) assert.ok(x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ, d.id);
});

test('a road out of the city stays open, a crack between two gu is not the edge', () => {
  const box = (x0, x1) => ({ p: [[x0, 0], [x1, 0], [x1, 100], [x0, 100]] });
  const shut = (rows) => new CollisionMap(rows.map((p) => ({ p })));
  const c = shut(outsideCity([box(0, 100), box(115, 200)], [[260, 50]]));
  assert.ok(!c.blocked(107, 50, 0.1) && !c.blocked(260, 50, 1));
  assert.ok(c.blocked(-50, 50, 0.1) && c.blocked(300, 50, 0.1) && c.blocked(50, -50, 0.1));
});

test('a tile as paths: every lane and house of it', () => {
  class Path { constructor() { this.n = 0; this.pts = []; } moveTo(x, z) { this.n++; this.pts.push([x, z]); } lineTo(x, z) { this.pts.push([x, z]); } closePath() {} }
  const index = read('quarter/fill/index.json'), d = read(`quarter/fill/${index.tiles[100].join('_')}.json`), t = tilePaths(d, index, Path);
  assert.equal(t.houses.n, d.b.length);
  assert.equal(t.lanes.reduce((a, p) => a + p.n, 0), d.r.length);
  assert.ok(t.houses.pts.every(([x, z]) => x > -60 && x < 560 && z > -60 && z < 560));
  assert.equal(index.map.file, 'map.png');
});
