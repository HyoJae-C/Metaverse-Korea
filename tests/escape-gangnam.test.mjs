import test from 'node:test';
import assert from 'node:assert/strict';
import { makePuzzle, cluesFor, check, traceLight, ready, NEED, GANGNAM, PRESS } from '../src/core/escape-gangnam-rules.js';

// A seeded random, so a failure can be replayed.
const seeded = (s) => () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);

test('gangnam: every answer checks, for many teams', () => {
  for (let s = 1; s <= 300; s++) {
    const p = makePuzzle(seeded(s));
    for (let k = 0; k < GANGNAM.puzzles; k++) assert.equal(check(p, k, p.ans[k]).right, true, `seed ${s} puzzle ${k}`);
    assert.equal(check(p, 0, '0000').right, p.ans[0] === '0000');
  }
});

test('gangnam: the mirrors start wrong, and the answer lights the sensor through red', () => {
  for (let s = 1; s <= 300; s++) {
    const { board } = makePuzzle(seeded(s));
    assert.equal(traceLight(board, board.start).hit, false, `seed ${s}`);
    const end = traceLight(board, board.solution);
    assert.ok(end.hit && end.red, `seed ${s}`);
    assert.equal(board.mirrors.filter((m) => !m.fixed).length >= 4, true);
  }
});

test('gangnam: it takes all three tells to find the real painting', () => {
  const tells = ['detail', 'size', 'sketch'];
  for (let s = 1; s <= 300; s++) {
    const p = makePuzzle(seeded(s));
    const real = p.paintings.find((x) => x.real);
    const fit = (x, t) => (t === 'sketch' ? x.sketch : x[t] === real[t]);
    assert.equal(p.paintings.filter((x) => tells.every((t) => fit(x, t))).length, 1);
    for (const skip of tells) {
      const left = p.paintings.filter((x) => tells.filter((t) => t !== skip).every((t) => fit(x, t)));
      assert.ok(left.length >= 2, `seed ${s}: without ${skip} only ${left.length}`);
    }
  }
});

test('gangnam: one badge fits both the lanyard and the time', () => {
  for (let s = 1; s <= 300; s++) {
    const p = makePuzzle(seeded(s));
    const fits = p.badges.filter((b) => b.color === p.cctv.color && b.in <= p.cctv.at && p.cctv.at <= b.out);
    assert.equal(fits.length, 1);
    assert.equal(String(fits[0].paddle), p.ans[5]);
  }
});

test('gangnam: lot estimates differ, and the ★ crate is the real one', () => {
  for (let s = 1; s <= 200; s++) {
    const p = makePuzzle(seeded(s));
    assert.equal(new Set(p.cards.map((c) => c.won)).size, 5);
    const crate = p.crates.find((c) => c.lot === p.star);
    assert.equal(`${crate.temp}${p.hum}`, p.ans[1]);
    assert.notEqual(p.crates[0].temp, p.crates[1].temp);
    assert.deepEqual(crate.size, p.paintings.find((x) => x.real).size);
  }
});

test('gangnam: a wrong real painting costs time, more in a team', () => {
  const p = makePuzzle(seeded(7));
  const wrong = p.paintings.find((x) => !x.real).shape;
  assert.deepEqual(check(p, 6, wrong, { n: 1 }), { right: false, penalty_ms: 60000, lock_ms: 10000 });
  assert.equal(check(p, 6, wrong, { n: 3 }).penalty_ms, 120000);
  assert.equal(check(p, 0, 'x', { n: 3 }).penalty_ms, 0);
  assert.equal(GANGNAM.mins(1), 35);
  assert.equal(GANGNAM.mins(2), 30);
  assert.deepEqual(PRESS.map((x) => x.k), [1, 6, 10]);
});

test('gangnam: clues are dealt in a team and all mine alone', () => {
  const p = makePuzzle(seeded(3));
  const alone = cluesFor(p, 0, 0, 1);
  assert.ok(alone.notes.every((x) => x));
  assert.ok(alone.crates && alone.star && alone.hum);
  const all = (1 << 11) - 1;
  const team = [0, 1, 2].map((me) => cluesFor(p, all, me, 3));
  for (let i = 0; i < 4; i++) assert.equal(team.filter((c) => c.notes[i]).length, 1);
  assert.equal(team.filter((c) => c.photo.value != null).length, 1);
  assert.equal(team.filter((c) => c.photo.size != null).length, 1);
  // Never the answer itself: no 'real' flag, no forger, no solution.
  const text = JSON.stringify(team);
  assert.ok(!text.includes('"real"') && !text.includes('forger') && !text.includes('solution'));
  // The order of the puzzles.
  assert.equal(ready(0, 6), false);
  assert.equal(ready(NEED[6], 6), true);
});
