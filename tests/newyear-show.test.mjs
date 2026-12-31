import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isGameNight } from '../src/core/show-clock.js';
import { BOSINGAK } from '../src/data/bosingak.js';
import { MIDNIGHT, SHOW, PHOTO, DAWN, END, nightAt, fillAt, countAt, wallAt, newYearProgram } from '../src/core/newyear-show.js';

test('midnight in Korea, the numbers and the light', () => {
  assert.equal(new Date(MIDNIGHT).toISOString(), '2026-12-31T15:00:00.000Z');
  assert.deepEqual([-10.5, -10, -9.5, -0.5, 0, 6.9, 7].map(countAt), [null, 10, 10, 1, 0, 0, null]);
  assert.deepEqual([-61, -30, 0].map(fillAt), [0, 0.5, 1]);
});

test('night all over Seoul from the end of its own to the end of the show, then the first morning', () => {
  assert.equal(isGameNight(MIDNIGHT - 1201e3), true); assert.equal(isGameNight(MIDNIGHT - 1199e3), false); // 23:40
  for (let t = -1201; t <= DAWN[0]; t += 5) assert.equal(nightAt(t), 1, String(t));
  assert.equal(nightAt(DAWN[1]), 0);
  assert.ok(END > DAWN[1]);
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
  for (let t = -240; t < DAWN[0]; t++) assert.ok(wallAt(t), String(t));
});

test('Bosingak rings after the tower\'s fireworks, all 33 strokes still at night', () => {
  const { starts, strikes, gap, comeOut } = BOSINGAK.newYear, from = starts[0] * 60;
  assert.ok(from - SHOW >= 600 && from - SHOW <= 660, 'ten minutes after the last shell (Yozi)');
  assert.ok(from - comeOut > SHOW && from + strikes * gap < DAWN[0]);
});
