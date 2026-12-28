import test from 'node:test';
import assert from 'node:assert/strict';
import { judge, clockText } from '../src/core/count-game.js';

test('only 10.00 on the clock wins, and what the clock shows is what counts', () => {
  assert.ok(judge(10).win && judge(10.0099).win);
  assert.ok(!judge(9.9999).win && !judge(10.01).win);
  for (let t = 9.9; t < 10.1; t += 0.0007) assert.equal(judge(t).win, clockText(t) === '10.00', String(t));
  assert.deepEqual([judge(9.8).side, judge(9.8).gap, judge(10.2).side], ['early', 0.2, 'late']);
  assert.deepEqual([judge(9.995).gap, judge(10.015).gap], [0.01, 0.01]);
});
