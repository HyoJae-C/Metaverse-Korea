import test from 'node:test';
import assert from 'node:assert/strict';
import { heartLockSpots, HEART_LOCK } from '../src/core/cablecar.js';

// The notes on the summit heart flickered where two overlapped on one plane
// (Yozi 2026-11-29). Any two notes on one face that could touch must sit at
// different depths.
test('overlapping notes on the love-lock heart never share a depth', () => {
  const spots = heartLockSpots();
  assert.ok(spots.length >= 150 && spots.length <= HEART_LOCK.n);
  const reach = Math.hypot(HEART_LOCK.w, HEART_LOCK.h);
  for (let i = 0; i < spots.length; i++) for (let j = i + 1; j < spots.length; j++) {
    const a = spots[i], b = spots[j];
    if (Math.sign(a.z) !== Math.sign(b.z) || Math.hypot(a.x - b.x, a.y - b.y) >= reach) continue;
    assert.ok(Math.abs(Math.abs(a.z) - Math.abs(b.z)) >= 0.005, `notes ${i} and ${j} overlap at one depth`);
  }
  for (const s of spots) assert.ok(Math.abs(s.z) - HEART_LOCK.d / 2 > 0.11 + 0.005, 'a note sits off the frame (its face at 0.11)');
});
