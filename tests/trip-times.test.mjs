import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tripTimes, tripClock, TAXI_S, STATION_S } from '../src/core/trip-times.js';
import { taxiFare } from '../src/core/taxi.js';
import { FARE } from '../src/core/subway.js';

test('walk, bike and taxi for 1 km', () => {
  const r = tripTimes(0, 0, 1000, 0);
  assert.equal(r.walk.won, 0);
  assert.equal(r.bike.won, 0);
  assert.ok(Math.abs(r.walk.s - 200) < 1); // 1,300 m of streets at 6.5 m/s
  assert.ok(r.bike.s < r.walk.s / 2);
  assert.equal(r.taxi.won, taxiFare(0, 0, 1000, 0));
  assert.equal(r.taxi.s, TAXI_S);
  assert.equal(r.subway, undefined);
});

test('a faster bike is quicker', () => {
  assert.ok(tripTimes(0, 0, 1000, 0, { bike: 16 }).bike.s < tripTimes(0, 0, 1000, 0).bike.s);
});

test('subway takes the shorter way round the loop', () => {
  const r = tripTimes(0, 0, 3000, 0, { trip: { a: 100, b: 100, stops: { from: 1, to: 9, n: 10 } } });
  assert.equal(r.subway.won, FARE);
  assert.equal(r.subway.stops, 2);
  assert.ok(r.subway.s > STATION_S && r.subway.s < r.walk.s);
});

test('clock words', () => {
  assert.deepEqual(tripClock(12), { sec: 10 });
  assert.deepEqual(tripClock(2), { sec: 5 });
  assert.deepEqual(tripClock(58), { min: 1, sec: 0 });
  assert.deepEqual(tripClock(200), { min: 3, sec: 30 });
  assert.deepEqual(tripClock(1000), { min: 17 });
});
