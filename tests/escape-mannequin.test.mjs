import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as R from '../src/core/escape-mannequin-rules.js';
import { ESCAPE_ROOMS } from '../src/core/escape-rules.js';
import { createRules, lookOf } from '../src/game/escape-mannequin-floor.js';

const seeded = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const sql = readFileSync(new URL('../supabase/280_escape_mannequin.sql', import.meta.url), 'utf8');

test('every game can be played: each step told in turn, and never out of turn', () => {
  const rnd = seeded(20270101), kOf = (s) => s.k ?? R.BETWEEN[s.what];
  for (let n = 0; n < 200; n++) {
    const p = R.makePuzzle(rnd), st = { done: 0, extra: {} };
    assert.notEqual(p.who[1], p.depth[2], 'the deepest never stands in the middle');
    assert.ok(p.dir.includes(true) && p.dir.includes(false));
    for (const [i, s] of R.STEPS.entries()) {
      assert.equal(R.stepsDone(st.done, st.extra.got), i);
      const later = R.STEPS[i + 1 + Math.floor(rnd() * (R.STEPS.length - i - 1))];
      if (later && kOf(later) > kOf(s)) assert.equal(R.act(p, st, later.what, later.arg?.(p)).status, 'stage', `${later.what} before ${s.what}`);
      if (s.arg) assert.ok(R.act(p, st, s.what, {}).wrong, s.what);
      const r = R.act(p, st, s.what, s.arg?.(p));
      if (r.extra) st.extra = r.extra;
      st.done |= r.set_done || 0;
      assert.deepEqual(R.act(p, st, s.what, s.arg?.(p)), {}, 'told twice, nothing more');
    }
    assert.equal(st.done, 2 ** R.PUZZLES - 1);
  }
});

test('an operator\'s master key skips what lies between', () => {
  assert.equal(R.STEPS[R.stepsDone(0b11, []) - 1].id, 'handle');
  assert.equal(R.STEPS[R.stepsDone(0b111, []) - 1].id, 'through');
});

test('the one in the first room comes out after me, and none goes back in', () => {
  const { s, next } = createRules(R.makePuzzle(seeded(3))), m = s.men[0];
  s.torch = s.open = true;
  assert.ok(m.z > 17, 'it stands in the first room');
  for (let i = 0; i < 40; i++) { const c = next(m, 12, 9); if (c) [m.x, m.z] = c; }
  assert.ok(Math.hypot(m.x - 12, m.z - 9) < 2, String([m.x, m.z]));
  for (const o of s.men.slice(0, 2)) for (let i = 0; i < 40; i++) { const c = next(o, 12, 18); if (c) [o.x, o.z] = c; assert.ok(o.z < 17, String([o.x, o.z])); }
});

test('in the staff room every look has one answer', () => {
  for (const [order, box] of R.CHAINS) {
    assert.equal(new Set(order).size, 7);
    assert.ok(box >= 0 && box < R.LOCKERS);
  }
  assert.equal(new Set(R.CHAINS.map(String)).size, R.CHAINS.length);
  const s = createRules(R.makePuzzle(seeded(7))).s.staff;
  assert.ok(s.chain.length >= 5 && s.box >= 0);
  assert.equal(typeof lookOf, 'function');
});

test('the server has the same numbers and the same chains', () => {
  assert.deepEqual(JSON.parse(sql.match(/chains jsonb := '([^']+)'/)[1]), R.CHAINS);
  const row = sql.match(/values \('mannequin', (\d+), array\[([\d, ]+)\], array\[\]::int\[\], (\d+), (\d+), (\d+), (\d+), true\)/);
  assert.deepEqual([+row[1], row[2].split(', ').map(Number), +row[3], +row[5], +row[6]], [R.PUZZLES, R.NEED, R.rules.mins, R.rules.hints, R.rules.fee]);
  assert.deepEqual(sql.match(/v_box int := \(array\[([\d, ]+)\]/)[1].split(', ').map(Number), R.BOX_PICKS);
});

test('all it says is there in its four languages, step by step', async () => {
  assert.equal(ESCAPE_ROOMS.mannequin.store, 'dongdaemun-mannequin-escape');
  const words = await Promise.all(['en', 'ko', 'ja', 'zh'].map((l) => import(`../src/i18n/escape/mannequin/${l}.js`).then((m) => m.default)));
  const src = ['stage', 'back', 'deep'].map((f) => readFileSync(new URL(`../src/game/escape-mannequin-${f}.js`, import.meta.url), 'utf8')).join('\n');
  const used = [...[...src.matchAll(/say\('(\w+)'[,)]/g)].map((m) => 'say.' + m[1]), ...[...src.matchAll(/\['(\w+)', (?:\(\) =>|reach)/g)].map((m) => 'do.' + m[1]), ...Array.from({ length: 12 }, (_, k) => [`puz.${k}`, `hint.where.${k}`, `hint.how.${k}`, `hint.do.${k}`]).flat()];
  assert.ok(used.length > 90);
  for (const w of words) {
    assert.deepEqual(Object.keys(w), Object.keys(words[0]));
    for (const k of used) assert.ok(w['escape.mannequin.' + k], k);
  }
});
