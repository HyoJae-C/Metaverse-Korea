import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { streetStrings, onString, bulbCount, placeAt, PLACES } from '../src/core/xmas-streets.js';
import { pickTrees } from '../src/core/xmas-trees.js';

const dir = new URL('../public/regions/another-seoul/', import.meta.url);
const json = (f) => JSON.parse(readFileSync(new URL(f, dir)));
const map = { roads: [], buildings: [], landmarks: [] };
for (const d of json('region.json').districts.filter((e) => PLACES.some((p) => p.id === e.id))) {
  const part = json(d.map), [ox, oz] = d.offset, move = (o) => ({ ...o, p: o.p.map(([x, z]) => [x + ox, z + oz]) });
  map.roads.push(...part.roads.map(move));
  map.buildings.push(...part.buildings.map(move));
  map.landmarks.push(...part.landmarks.map((l) => ({ ...l, x: l.x + ox, z: l.z + oz })));
}

test('every place gets strings, tied over head height and clear of the ground', () => {
  const lines = streetStrings(map);
  for (const p of PLACES) assert.ok(lines.filter((l) => l.place === p).length >= 15, p.id);
  for (const l of lines) {
    assert.ok(onString(l, 0.5)[1] - 0.55 - 0.42 > 2.3, 'the star hangs over your head');
    assert.ok(l.a[1] <= 5.6 && bulbCount(l) >= 3);
  }
});

test('strings end at a wall, and keep off hills and tall things', () => {
  const lines = streetStrings(map);
  const toWall = ([x, , z]) => Math.min(...map.buildings.flatMap((b) => b.p.map(([ax, az], i) => {
    const [bx, bz] = b.p[(i + 1) % b.p.length], dx = bx - ax, dz = bz - az;
    const k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(ax + dx * k - x, az + dz * k - z);
  })));
  for (const l of lines) assert.ok(toWall(l.a) < 0.1 && toWall(l.b) < 0.1);
  assert.equal(streetStrings(map, () => false).length, 0);
  const [m] = [onString(lines[0], 0.5)];
  assert.ok(streetStrings(map, undefined, [[m[0], m[2], 3]]).length < lines.length);
});

test('Itaewon trees dress up, but not up the hill', () => {
  const crowns = [[-1400, 265, 1, 1, 0, 'round'], [-1390, 180, 1, 1, 0, 'round']];
  assert.equal(pickTrees(crowns, [], 2).length, 2);
  assert.deepEqual(pickTrees(crowns, [], 2, (x, z) => z > 200).map((t) => t.i), [0]);
  assert.equal(placeAt(-1400, 265).id, 'itaewon');
  assert.equal(placeAt(500, 500), null);
});
