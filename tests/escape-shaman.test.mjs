import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/core/escape-shaman-rules.js';

const seeded = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const ALL = (1 << R.puzzles) - 1;

test('shaman: every answer can be worked out from what one player is shown', () => {
  for (let s = 1; s <= 300; s++) {
    const p = R.makePuzzle(seeded(s));
    const c = R.cluesFor(p, ALL, 0, 1, { found: [...p.charmHide, ...p.moved] });
    // 0: the calendar notes → last digits.
    assert.equal(p.ans[0], c.notes.map((x) => R.nthDate(c.calendar.start, x.wd, x.nth) % 10).join(''));
    for (const x of c.notes) assert.ok(R.nthDate(c.calendar.start, x.wd, x.nth) <= 28);
    // 1: the sticks are the animals' places, rat = 1.
    assert.deepEqual(p.ans[1], c.clients.map((x) => R.ANIMALS.indexOf(R.ANIMALS[x.animal]) + 1));
    assert.equal(new Set(p.ans[1]).size, 3);
    // 2: the charm's numbers.
    assert.equal(p.ans[2], c.charm.digits.join(''));
    assert.equal(c.charm.hide.length, 5);
    // 3: each colour to its direction's wall, yellow in the middle.
    const dirOf = (slot) => (slot === 4 ? 'C' : R.wallDir(slot, c.shrine.north));
    R.FIVE.forEach((f, i) => {
      assert.equal(dirOf(p.ans[3][i]), f.dir);
      assert.ok(R.GENERALS[f.dir].includes(f.hanja));
    });
    assert.equal(new Set(p.ans[3]).size, 5);
    // 5: month, day, the period's first hour.
    const sl = c.slip;
    assert.equal(p.ans[5], String(sl.month).padStart(2, '0') + String(sl.day).padStart(2, '0') + String(R.SI_START[sl.si]).padStart(2, '0'));
    assert.equal(sl.year[0] % 2, sl.year[1] % 2, 'a real year of the sixty');
    // 6: the fan.
    assert.deepEqual(p.ans[6], c.fan);
    // 8: the name from its Hanja, set from the tiles.
    const name = R.NAMES.find((x) => x.hanja.join('') === c.diary.pages.slice(0, 2).join(''));
    assert.equal(p.ans[8], name.name);
    const need = [...p.ans[8]].flatMap(R.jamo);
    const left = [...c.diary.tiles];
    for (const j of need) { const i = left.indexOf(j); assert.ok(i >= 0); left.splice(i, 1); }
    // 9: from the weekday's element, round the cycle.
    assert.ok(c.born.day >= 2 && c.born.day <= 6);
    const from = R.FIVE.findIndex((f) => f.element === R.DAYS[c.born.day]);
    assert.deepEqual(p.ans[9], [0, 1, 2, 3, 4].map((i) => R.FIVE[(from + i) % 5].color));
  }
});

test('shaman: the right tries pass and wrong ones do not', () => {
  const p = R.makePuzzle(seeded(3));
  for (let k = 0; k < R.puzzles; k++) assert.ok(R.check(p, k, p.ans[k]), `puzzle ${k}`);
  assert.ok(R.check(p, 8, [...p.ans[8]].map(R.jamo)), 'the name set as jamo blocks');
  assert.ok(!R.check(p, 0, '0000'.replace(/./g, (_, i) => (Number(p.ans[0][i]) + 1) % 10)));
  assert.ok(!R.check(p, 4, p.moved.slice(0, 3)));
  assert.ok(!R.check(p, 9, [...p.ans[9]].reverse()));
});

test('shaman: alone I see every piece; in a team they are dealt out', () => {
  const p = R.makePuzzle(seeded(11));
  const solo = R.cluesFor(p, ALL, 0, 1);
  assert.ok(solo.notes.every(Boolean) && solo.shrine.generals && solo.shrine.north != null && solo.fan);
  assert.ok(solo.diary.pages.every(Boolean) && solo.born.lines.every((x) => x != null));
  for (const n of [2, 3, 4]) {
    const views = Array.from({ length: n }, (_, me) => R.cluesFor(p, ALL, me, n));
    for (let i = 0; i < 4; i++) assert.equal(views.filter((v) => v.notes[i]).length, 1);
    assert.equal(views.filter((v) => v.fan).length, 1);
    assert.ok(!views.some((v) => v.shrine.generals && v.shrine.north != null), 'painting and compass in different hands');
  }
});

test('shaman: nothing of a puzzle not reached is shown', () => {
  const p = R.makePuzzle(seeded(5));
  assert.deepEqual(Object.keys(R.cluesFor(p, 0, 0, 1)).sort(), ['calendar', 'notes']);
  const mid = R.cluesFor(p, 1 | 2 | 4 | 8, 0, 1, { found: [p.moved[1]] });
  assert.equal(mid.slip.month, p.slip.month);
  assert.equal(mid.slip.day, null);
  assert.equal(mid.diary, undefined);
  assert.equal(mid.born, undefined);
});

test('shaman: what each puzzle needs first', () => {
  const ready = (done, k) => !((done >> k) & 1) && (done & R.need[k]) === R.need[k];
  assert.ok(ready(0, 0) && !ready(0, 1));
  assert.ok(ready(15, 4) && ready(15, 6), 'after the flags: the dark and the fan, either first');
  assert.ok(!ready(15 | 64, 8) && ready(15 | 16 | 32 | 64 | 128, 8));
  assert.ok(ready(511, 9));
  assert.equal(R.need.length, R.puzzles);
});

test('shaman: jamo round trip', () => {
  for (const s of ['명', '월', '금', '옥', '수']) assert.equal(R.compose(R.jamo(s)), s);
  assert.deepEqual(R.jamo('명'), ['ㅁ', 'ㅕ', 'ㅇ']);
  assert.deepEqual(R.SI_START.slice(0, 2), [23, 1]);
  assert.equal(R.SI_START[6], 11);
});
