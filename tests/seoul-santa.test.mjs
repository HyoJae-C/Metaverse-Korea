import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PASSES, FLIGHT, passAt } from '../src/game/seoul-santa.js';

test('Santa crosses Seoul at 23:48 and 23:56 KST on Christmas night only', () => {
  assert.equal(new Date(PASSES[0]).toISOString(), '2026-12-25T14:48:00.000Z');
  assert.equal(passAt(PASSES[0] - 1000), null);
  assert.equal(passAt(PASSES[0] + 5000).t, 5);
  assert.equal(passAt(PASSES[1] + FLIGHT * 1000), null);
  assert.equal(passAt(Date.UTC(2026, 11, 25, 14, 52)), null);
});
