// The pictures out of the taxi's windshield (src/game/taxi-views.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { VIEWS, VIEWS_A_RIDE, pickSome } from '../src/game/taxi-views.js';

const dir = new URL('../public/assets/taxi/view/', import.meta.url);

test('every view has its picture, and every picture is used', () => {
  const all = [...VIEWS.day, ...VIEWS.night];
  for (const v of all) assert.ok(existsSync(new URL(`${v}.webp`, dir)), v);
  assert.deepEqual(readdirSync(dir).map((f) => f.replace('.webp', '')).sort(), [...all].sort());
});

test('a ride shows different places, those not in the last ride first', () => {
  for (const list of Object.values(VIEWS)) {
    let last = [];
    for (let n = 0; n < 50; n++) {
      const now = pickSome(list, VIEWS_A_RIDE, last);
      assert.equal(new Set(now).size, VIEWS_A_RIDE);
      const repeats = now.filter((v) => last.includes(v)).length;
      assert.equal(repeats, last.length ? Math.max(0, 2 * VIEWS_A_RIDE - list.length) : 0);
      last = now;
    }
  }
});
