import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nearestCarRoad, canCallTaxi, PICKUP_MAX } from '../src/core/taxi.js';
import { mergeDistricts } from '../src/core/districts.js';

const roads = [
  { k: 'primary', w: 16, p: [[0, 0], [100, 0]] },
  { k: 'walk', w: 3, p: [[0, 30], [100, 30]] },
];
test('a taxi stops at the nearest car road, not a lane', () => {
  const r = nearestCarRoad(roads, 50, 31);
  assert.equal(r.z, 0);
  assert.equal(r.d, 31 - 8);
  assert.deepEqual([r.ux, r.uz], [1, 0]);
});
test('too far from a car road: no taxi', () => {
  assert.equal(canCallTaxi(roads, 50, 8 + PICKUP_MAX), true);
  assert.equal(canCallTaxi(roads, 50, 9 + PICKUP_MAX), false);
  assert.equal(canCallTaxi([], 0, 0), false);
});
test('Seoul: no taxi on the Namsan summit, one at Seongsu Station', () => {
  const R = new URL('../public/regions/another-seoul/', import.meta.url);
  const reg = JSON.parse(readFileSync(new URL('region.json', R)));
  const parts = reg.districts.map((d) => ({ ...d, map: JSON.parse(readFileSync(new URL(d.map, R))) }));
  const m = mergeDistricts(parts, reg.links, reg.water, [], reg.base ? JSON.parse(readFileSync(new URL(reg.base, R))) : null);
  const namsan = m.landmarks.find((l) => l.type === 'namsan');
  assert.equal(canCallTaxi(m.roads, namsan.x, namsan.z), false);
  assert.equal(canCallTaxi(m.roads, 40, 6), true);
});
test('why no taxi: inside, up the mountain, far from a road', async () => {
  const { whyNoTaxi } = await import('../src/core/taxi.js');
  assert.equal(whyNoTaxi({ outdoors: false, roads, x: 50, z: 0 }), 'taxi.outside');
  assert.equal(whyNoTaxi({ outdoors: true, mountain: true, roads, x: 50, z: 0 }), 'bukhan.noTaxi');
  assert.equal(whyNoTaxi({ outdoors: true, roads, x: 50, z: 200 }), 'taxi.noRoad');
  assert.equal(whyNoTaxi({ outdoors: true, roads, x: 50, z: 10 }), null);
});
test('the cab code shared with the people near', async () => {
  const { cabCode, parseCab } = await import('../src/game/taxi-car.js');
  const at = { sx: 12.34, sz: -5.6, ux: 0.6, uz: -0.8 };
  const c = parseCab(cabCode(1, at));
  assert.equal(c.kind, 1);
  assert.deepEqual([c.at.sx, c.at.sz], [12.3, -5.6]);
  assert.ok(Math.abs(c.at.ux - 0.6) < 0.01 && Math.abs(c.at.uz + 0.8) < 0.01);
  assert.deepEqual(parseCab(cabCode(2)), { kind: 2 });
  for (const bad of [null, '', '4', '1', '1:1:2', '3:a:b:c:d', 'x'.repeat(80)]) assert.equal(parseCab(bad), null);
});
