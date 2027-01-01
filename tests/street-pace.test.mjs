// Walk 2.25, run 3.5, bike 5.5 / 6.5 / 7.5 m/s on the street (Yozi 2026-12-30; core/world-scale.js, core/bike-gear.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

globalThis.location = { hostname: 'moduseoul.com', search: '' };
const { ON_FOOT, BIKE_K, PACE_K } = await import('../src/core/world-scale.js');
const { BIKES } = await import('../src/core/bike-garage.js').then((m) => ({ BIKES: m.BIKE_MODELS }));
const { createGear, GEAR_MS, kmh, kmhRange } = await import('../src/core/bike-gear.js');
const { WALK_MS, BIKE_MS } = await import('../src/core/trip-times.js');
const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');

test('walking, running, the bikes and the car each go faster than the one before', () => {
  assert.equal(ON_FOOT.run, 3.5);
  assert.ok(Math.abs(BIKE_MS - GEAR_MS[1]) < 1e-9 && GEAR_MS[0] > ON_FOOT.run);
  const car = +main.match(/const CAR = (\d+)/)[1] * PACE_K;
  const best = Math.max(...BIKES.map((b) => b.speed)) * BIKE_K * PACE_K * GEAR_MS[2] / GEAR_MS[1];
  assert.ok(ON_FOOT.steady > ON_FOOT.walk && ON_FOOT.steady < ON_FOOT.run);
  assert.ok(best > BIKE_MS && best < car, `${best} m/s under the car's ${car}`);
});

test("the map card's walk time goes by the walk", () => assert.equal(WALK_MS, ON_FOOT.walk));

test('the gears: second at first, round and round, and remembered', () => {
  const m = new Map(), st = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  const g = createGear(st), ms = () => +(g.k * BIKE_MS).toFixed(6);
  assert.deepEqual([g.n, ms()], [2, 6.5]);
  assert.deepEqual([g.next(), ms()], [3, 7.5]);
  assert.deepEqual([g.next(), ms()], [1, 5.5]);
  assert.equal(createGear(st).n, 1);
  m.set('mk.bikeGear', 'x'); assert.equal(createGear(st).n, 2);
});

test("the bag's and the shops' km/h are what the gear button shows", () => {
  for (const b of BIKES) for (const n of [1, 2, 3]) assert.ok(Math.abs(kmh(b.speed, n) - b.speed * BIKE_K * PACE_K * (GEAR_MS[n - 1] / GEAR_MS[1]) * 3.6) < 1e-9);
  assert.equal(kmhRange(13.5), `${Math.round(GEAR_MS[0] * 3.6)}–${Math.round(GEAR_MS[2] * 3.6)} km/h`);
});
