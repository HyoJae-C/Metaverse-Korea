import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { streetStrings, flagLines, onString, bulbCount, placeAt, pickStyles, STYLE_COUNT, PLACES } from '../src/core/xmas-streets.js';
import { STYLES, doorGeometry } from '../src/game/xmas-doors.js';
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

test('one alley in each place gets strings, tied over head height and clear of the ground', () => {
  const lines = streetStrings(map);
  for (const p of PLACES) assert.ok(lines.filter((l) => l.place === p).length >= 4, p.id);
  for (const l of lines) {
    assert.ok(onString(l, 0.5)[1] - 1.05 - 0.25 > 2.3, 'what hangs there is over your head');
    assert.ok(l.a[1] <= 5.6 && bulbCount(l) >= 3);
  }
});

test('strings end at a wall, across an alley only, and not up a hill', () => {
  const lines = streetStrings(map);
  const toWall = ([x, , z]) => Math.min(...map.buildings.flatMap((b) => b.p.map(([ax, az], i) => {
    const [bx, bz] = b.p[(i + 1) % b.p.length], dx = bx - ax, dz = bz - az;
    const k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(ax + dx * k - x, az + dz * k - z);
  })));
  for (const l of lines) assert.ok(toWall(l.a) < 0.1 && toWall(l.b) < 0.1);
  assert.equal(streetStrings(map, () => false).length, 0);
  for (const l of lines) assert.ok(Math.hypot(l.a[0] - l.b[0], l.a[2] - l.b[2]) < 16, 'only across an alley');
});

test('Itaewon trees dress up, but not up the hill', () => {
  const crowns = [[-1400, 265, 1, 1, 0, 'round'], [-1390, 180, 1, 1, 0, 'round']];
  assert.equal(pickTrees(crowns, [], 2).length, 2);
  assert.deepEqual(pickTrees(crowns, [], 2, (x, z) => z > 200).map((t) => t.i), [0]);
  assert.equal(placeAt(-1400, 265).id, 'itaewon');
  assert.equal(placeAt(500, 500), null);
});

test('shop doors: twelve kinds, no two neighbours alike, a few without', () => {
  const doors = json('stores.json').stores.filter((s) => s.at && s.category !== 'home' && placeAt(...s.at)).map((s) => s.at);
  const styles = pickStyles(doors);
  assert.equal(STYLES.length, STYLE_COUNT);
  for (const p of PLACES) {
    const mine = styles.filter((_, i) => placeAt(...doors[i]) === p), dressed = mine.filter((s) => s >= 0);
    assert.equal(new Set(dressed).size, 12, `${p.id} has every kind`);
    const none = (mine.length - dressed.length) / mine.length;
    assert.ok(none > 0.03 && none < 0.3, `${p.id} ${none}`);
  }
  doors.forEach(([x, z], i) => {
    if (styles[i] < 0) return;
    const [near] = doors.map(([a, b], j) => [Math.hypot(a - x, b - z), j]).filter(([, j]) => j !== i).sort((p, q) => p[0] - q[0]);
    assert.notEqual(styles[near[1]], styles[i]);
  });
});

test('each dressing stands on the ground, stays by the wall and is light', () => {
  for (let i = 0; i < STYLE_COUNT; i++) {
    const g = doorGeometry(i, { half: 1.2, top: 2.6, out: 0.18, side: 1 });
    g.computeBoundingBox();
    const { min, max } = g.boundingBox;
    assert.ok(min.y > -0.06 && max.y < 3.1 && max.z < 1.4 && min.x > -2.6 && max.x < 2.6, `${STYLES[i].id} ${JSON.stringify(g.boundingBox)}`);
    assert.ok(g.attributes.position.count / 3 < 1400, `${STYLES[i].id} ${g.attributes.position.count / 3} triangles`);
  }
});

test('the flags of the world hang between World Food Street\'s strings', () => {
  const flags = flagLines(map), lights = streetStrings(map).filter((l) => l.place.id === 'itaewon');
  assert.ok(flags.length >= 5);
  const mid = (l) => onString(l, 0.5);
  for (const f of flags) for (const l of lights) assert.ok(Math.hypot(mid(f)[0] - mid(l)[0], mid(f)[2] - mid(l)[2]) > 3);
});
