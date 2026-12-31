import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameHour } from '../src/core/show-clock.js';
import { daylight } from '../src/core/weather.js';
import { sunsetAt } from '../src/core/sunset-sky.js';
import { BOSINGAK, newYearRinging } from '../src/data/bosingak.js';
import { MIDNIGHT, SHOW, PHOTO, LIGHTS_OUT, HANDOVER, SUNRISE, SHOWS, showStart, TOWER_END, ALERT, NIGHT, END, hourAt, fillAt, countAt, wallAt, newYearProgram } from '../src/core/newyear-show.js';

test('midnight in Korea, the numbers and the light', () => {
  assert.equal(new Date(MIDNIGHT).toISOString(), '2026-12-31T15:00:00.000Z');
  assert.deepEqual([-10.5, -10, -9.5, -0.5, 0, 6.9, 7].map(countAt), [null, 10, 10, 1, 0, 0, null]);
  assert.deepEqual([-61, -30, 0].map(fillAt), [0, 0.5, 1]);
});

test('night all over Seoul until the real morning, then the first sunrise at its real time', () => {
  assert.equal(hourAt(NIGHT - 1), null); assert.equal(hourAt(END), null);
  for (let t = NIGHT + 1; t <= 27600; t += 7) assert.equal(daylight(hourAt(t)), 0, String(t)); // 23:37-7:40
  for (const t of [NIGHT, HANDOVER]) assert.ok(Math.abs(((hourAt(t + 0.1) - gameHour(MIDNIGHT + t * 1000) + 36) % 24) - 12) < 0.05, 'the clock does not jump');
  const real = (Date.UTC(2026, 11, 31, 22, 47) - MIDNIGHT) / 1000; // 7:47 KST
  assert.ok(Math.abs(SUNRISE - real) <= 90);
  const s = sunsetAt(hourAt(SUNRISE)); assert.ok(s.k === 1 && s.side === -1 && Math.abs(s.elev) < 0.5);
});

test('the bursts: in order, over by the end, gold only at photo time, few enough at once for a phone', () => {
  const tip = 139, list = newYearProgram(tip);
  assert.deepEqual(list, newYearProgram(tip)); // the same on every screen
  let gap = 0;
  list.forEach((b, i) => { if (i) { assert.ok(b.t >= list[i - 1].t); if (list[i - 1].t >= 0) gap = Math.max(gap, b.t - list[i - 1].t); } assert.ok(b.h > 0 && b.h < tip * 1.4); });
  assert.ok(list[0].t >= -151 && !list.some((b) => b.t > -118 && b.t < 0) && list.at(-1).t < SHOW);
  assert.ok(gap < 3.5, `no quiet stretch (${gap})`);
  for (const b of list) if (b.r != null && !b.out) assert.ok(b.r > 50 && Math.abs(b.a - 0.72) < 0.4, 'only the lake fires from the ground');
  assert.ok(!list.some((b) => ['ring', 'double', 'spiral', 'tree', 'star'].includes(b.kind)));
  assert.deepEqual([...new Set(list.filter((b) => b.t > PHOTO[0] + 0.5 && b.t < PHOTO[1]).map((b) => b.kind))], ['willow']);
});

test('the wall: red and counting for the last minute, the year at midnight', () => {
  assert.equal(wallAt(-300), null);
  assert.deepEqual([wallAt(-59.5), wallAt(-0.5), wallAt(0)], [{ number: 60 }, { number: 1 }, { words: '2027' }]);
  for (let t = -240; t < LIGHTS_OUT; t++) assert.ok(wallAt(t), String(t));
});

test('Bosingak rings after the tower\'s fireworks, all 33 strokes still at night', () => {
  const { starts, strikes, gap, comeOut } = BOSINGAK.newYear, from = starts[0] * 60;
  assert.ok(from - SHOW >= 600 && from - SHOW <= 660, 'ten minutes after the last shell (Yozi)');
  assert.ok(from - comeOut > SHOW && from + strikes * gap < LIGHTS_OUT);
  // Again after the show at 4:30 (Yozi), not the one at 3:50, and only in 2027.
  const at = SHOWS.map((s) => newYearRinging(MIDNIGHT + (s + from) * 1000)?.stroke ?? null);
  assert.deepEqual(at, [0, null, 0]);
  assert.equal(newYearRinging(MIDNIGHT + (365 * 86400 + SHOWS[2] + from) * 1000), null);
});

test('the first sunrise: drums that quicken up to the sun, a sun bigger than any other day\'s', async () => {
  const { DRUMS, FIRST_SUN } = await import('../src/game/newyear-sunrise.js');
  const { SUNSETS } = await import('../src/core/sunset-sky.js');
  assert.ok(DRUMS.length > 15 && DRUMS.length < 60 && DRUMS.at(-1) < 0);
  for (let i = 2; i < DRUMS.length; i++) assert.ok(DRUMS[i] - DRUMS[i - 1] <= DRUMS[i - 1] - DRUMS[i - 2] + 0.02);
  assert.deepEqual(Object.keys(FIRST_SUN).sort(), Object.keys(SUNSETS[0]).sort());
  assert.ok(SUNSETS.every((s) => s.disc < FIRST_SUN.disc));
});

test('the tower\'s show again at 3:50 and 4:30 KST, each dark before the next one\'s notice', () => {
  assert.deepEqual(SHOWS.map((s) => new Date(MIDNIGHT + s * 1000 + 9 * 3600e3).toISOString().slice(11, 16)), ['00:00', '03:50', '04:30']);
  SHOWS.forEach((s, i) => { if (i) assert.ok(s - ALERT > SHOWS[i - 1] + LIGHTS_OUT + 40); assert.equal(showStart(s - ALERT), s); assert.equal(showStart(s + LIGHTS_OUT + 40), s); });
  assert.equal(showStart(-2000), 0);
  assert.ok(SHOWS.at(-1) + TOWER_END < HANDOVER - 60, 'over before the sunrise');
});
