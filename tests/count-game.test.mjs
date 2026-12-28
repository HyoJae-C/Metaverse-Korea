import test from 'node:test';
import assert from 'node:assert/strict';
import { createStock, waitText } from '../src/core/claw-stock.js';
import { judge, clockText } from '../src/core/count-game.js';

test('only 10.00 on the clock wins, and what the clock shows is what counts', () => {
  assert.ok(judge(10).win && judge(10.0099).win);
  assert.ok(!judge(9.9999).win && !judge(10.01).win);
  for (let t = 9.9; t < 10.1; t += 0.0007) assert.equal(judge(t).win, clockText(t) === '10.00', String(t));
  assert.deepEqual([judge(9.8).side, judge(9.8).gap, judge(10.2).side], ['early', 0.2, 'late']);
  assert.deepEqual([judge(9.995).gap, judge(10.015).gap], [0.01, 0.01]);
});

test('a machine keeps what is left, even reopened, and fills again only when the hour strikes', () => {
  const HOUR = 3600e3, kept = {}, storage = { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } };
  let t = 500 * HOUR + 20 * 60e3;
  const open = (key) => createStock({ key, storage, now: () => t, full: () => ['a', 'a', 'b'] });
  open('x').take('a');
  assert.deepEqual(open('x').list(), ['a', 'b']);
  assert.deepEqual(open('y').list(), ['a', 'a', 'b'], 'each machine has its own');
  open('x').take('a'); open('x').take('b'); open('x').take('b');
  assert.deepEqual(open('x').list(), []);
  assert.equal(waitText(open('x').wait()), '40:00');
  t = 501 * HOUR - 1;
  assert.deepEqual(open('x').list(), []);
  t += 1;
  assert.deepEqual(open('x').list(), ['a', 'a', 'b']);
});
