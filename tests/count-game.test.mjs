import test from 'node:test';
import assert from 'node:assert/strict';
import { judge, clockText } from '../src/core/count-game.js';

test('ten seconds, a tenth either way, wins; what the clock shows is what counts', () => {
  assert.ok(judge(10).win && judge(9.9).win && judge(10.1).win && judge(10.104).win);
  assert.ok(!judge(9.89).win && !judge(10.11).win);
  assert.deepEqual([judge(9.8).side, judge(9.8).gap, judge(10.2).side], ['early', 0.2, 'late']);
  assert.equal(clockText(2.5), '2.50');
  assert.equal(clockText(3.2), '?.??');
});
