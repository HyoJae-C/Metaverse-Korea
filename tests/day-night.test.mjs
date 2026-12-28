// Day and night follow the game's own four-hour day (core/show-clock.js,
// core/weather.js): 22.5 minutes of morning, 155 of day, 22.5 of sunset and 40
// of night, the same for everyone wherever they live.
import test from 'node:test';
import assert from 'node:assert/strict';
import { daylight, darkness } from '../src/core/weather.js';
import { CYCLE_MS, NIGHT_FROM, SHOW_FROM, SKY_SUN, gameHour, cycleNumber, cycleStart } from '../src/core/show-clock.js';
import { fireworksAt } from '../src/core/fireworks-show.js';
import { droneShowAt } from '../src/core/drone-show.js';
import { paradeAt } from '../src/core/lantern-parade.js';

const MIN = 60e3;
const C0 = cycleStart(cycleNumber(Date.UTC(2026, 10, 9))); // a cycle's start
const at = (m, k = 0) => C0 + k * CYCLE_MS + m * MIN; // m minutes into cycle k

test('a four-hour day: 22.5 morning, 155 day, 22.5 sunset, 40 night', () => {
  assert.equal(CYCLE_MS, 240 * MIN);
  assert.equal(NIGHT_FROM, 200 * MIN);
  assert.ok(Math.abs(gameHour(at(0)) - 5.3) < 1e-9); // the morning begins in the dark before sunrise
  assert.ok(Math.abs(gameHour(at(22.5)) - 8) < 1e-9);
  assert.ok(Math.abs(gameHour(at(177.5)) - 16.5) < 1e-9);
  assert.ok(Math.abs(gameHour(at(200)) - 18.7) < 1e-9);
  assert.ok(Math.abs(gameHour(at(239.99)) - 5.3) < 0.01);
  for (let m = 1; m < 480; m++) {
    const dh = ((gameHour(at(m)) - gameHour(at(m - 1)) + 24) % 24);
    assert.ok(dh > 0 && dh < 0.5, `the clock runs on smoothly at ${m}`);
  }
});

test('daylight: full day at noon, night at midnight, a dusk in between', () => {
  assert.equal(daylight(12, SKY_SUN), 1);
  assert.equal(daylight(0, SKY_SUN), 0);
  assert.equal(daylight(22, SKY_SUN), 0);
  const dusk = daylight(SKY_SUN.set, SKY_SUN);
  assert.ok(dusk > 0.2 && dusk < 0.8, String(dusk));
});

test('darkness: day in the day, real dark all night, light again in the morning', () => {
  assert.equal(darkness(at(60)), 0); // the day
  assert.ok(darkness(at(192)) > 0.1 && darkness(at(192)) < 0.9, 'the sunset darkens');
  for (let m = 200; m < 240; m += 2) assert.equal(darkness(at(m)), 1, `night at ${m}`);
  assert.ok(darkness(at(20)) === 0, 'day by the end of the morning');
});

test('shows are rare: the lantern parade at 19:10 KST, then fireworks or drones at 23:10 KST, day by day', () => {
  const D0 = cycleStart(cycleNumber(Date.UTC(2026, 10, 13, 7))); // 2026-11-13 15:40 KST
  const shows = [...Array(12).keys()].map((k) => {
    const t = D0 + k * CYCLE_MS + SHOW_FROM + 5 * MIN;
    assert.equal(darkness(t), 1, 'in the dark');
    return fireworksAt(t) ? 'F' : droneShowAt(t) ? 'D' : paradeAt(t) ? 'L' : '-';
  }).join('');
  assert.equal(shows, 'LF----LD----', '(from 6:40 UTC, 15:40 KST, two days)');
  // the parade and the fireworks / drones start when they always have
  assert.equal(new Date(D0 + SHOW_FROM).toISOString(), '2026-11-13T10:10:00.000Z');
  assert.equal(new Date(D0 + CYCLE_MS + SHOW_FROM).toISOString(), '2026-11-13T14:10:00.000Z');
  // both done before the morning
  assert.ok(SHOW_FROM + 23 * MIN < CYCLE_MS);
});
