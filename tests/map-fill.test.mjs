// The filled-in city on the map (game/map-fill.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tilePaths } from '../src/game/map-fill.js';

const read = (f) => JSON.parse(readFileSync(new URL('../public/regions/another-seoul/' + f, import.meta.url)));

test('a tile as paths: every lane and house of it', () => {
  class Path { constructor() { this.n = 0; this.pts = []; } moveTo(x, z) { this.n++; this.pts.push([x, z]); } lineTo(x, z) { this.pts.push([x, z]); } closePath() {} }
  const index = read('quarter/fill/index.json'), d = read(`quarter/fill/${index.tiles[100].join('_')}.json`), t = tilePaths(d, index, Path);
  assert.equal(t.houses.n, d.b.length);
  assert.equal(t.lanes.reduce((a, p) => a + p.n, 0), d.r.length);
  assert.ok(t.houses.pts.every(([x, z]) => x > -60 && x < 560 && z > -60 && z < 560));
  assert.equal(index.map.file, 'map.png');
});
