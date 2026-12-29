// Walk 1, run 1.5, bike 3 on the street (Yozi 2026-12-29, 1:2:4 before; core/world-scale.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

globalThis.location = { hostname: 'moduseoul.com', search: '' };
const { ON_FOOT, BIKE_K, PACE_K } = await import('../src/core/world-scale.js');
const { BIKES } = await import('../src/core/bike-garage.js').then((m) => ({ BIKES: m.BIKE_MODELS }));
const { WALK_MS, BIKE_MS } = await import('../src/core/trip-times.js');
const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');

test('walking, running, the bikes and the car each go faster than the one before', () => {
  assert.equal(ON_FOOT.run / ON_FOOT.walk, 1.5);
  assert.ok(Math.abs(BIKE_MS / ON_FOOT.walk - 3) < 1e-9);
  const car = +main.match(/const CAR = (\d+)/)[1] * PACE_K;
  const best = Math.max(...BIKES.map((b) => b.speed)) * BIKE_K * PACE_K;
  assert.ok(ON_FOOT.steady > ON_FOOT.walk && ON_FOOT.steady < ON_FOOT.run);
  assert.ok(best > BIKE_MS && best < car, `${best} m/s under the car's ${car}`);
});

test("the map card's walk time goes by the walk", () => assert.equal(WALK_MS, ON_FOOT.walk));
