// The convenience store's crate (core/merge.js): drop, merge, sell, overflow.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROUND_SEC, BOX_W, BOX_H, GOODS, TOP, PTS_MERGE, PTS_SOLD, PTS_MOVE_MAX, FULL_PTS, dropKinds, newRound, clampX, drop, step, scoreOf, plausible } from '../src/core/merge.js';

const seeded = (s = 1) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const run = (st, sec) => { const ev = []; for (let i = 0; i < sec * 60; i++) { step(st, 1 / 60); ev.push(...st.events); st.events.length = 0; } return ev; };

test('goods grow, and later stages hand out more kinds', () => {
  for (let i = 1; i < GOODS.length; i++) assert.ok(GOODS[i].r > GOODS[i - 1].r);
  assert.equal(dropKinds(1), 3);
  assert.equal(dropKinds(10), 4);
  assert.ok(GOODS[TOP].r * 2 < BOX_W);
});

test('a dropped thing stays inside the crate', () => {
  const st = newRound(seeded(3), 1);
  drop(st, -5, seeded(4)); drop(st, 99, seeded(5));
  assert.equal(st.moves, 2);
  run(st, 3);
  for (const it of st.items) {
    assert.ok(it.x >= GOODS[it.kind].r - 0.01 && it.x <= BOX_W - GOODS[it.kind].r + 0.01);
    assert.ok(it.y <= BOX_H - GOODS[it.kind].r + 0.05);
  }
  assert.equal(clampX(-1, 0), GOODS[0].r);
});

test('two of the same that touch become the next one, for points', () => {
  const st = newRound(seeded(1), 1);
  st.hand = 0; drop(st, 3, seeded(1));
  run(st, 2);
  st.hand = 0; drop(st, 3, seeded(1));
  const ev = run(st, 2);
  assert.ok(ev.some((e) => e.type === 'merge'));
  assert.equal(st.items.length, 1);
  assert.equal(st.items[0].kind, 1);
  assert.equal(st.pts, PTS_MERGE[1]);
});

test('two of the biggest are sold and leave the crate', () => {
  const st = newRound(seeded(1), 1);
  st.moves = 5;
  st.items.push({ id: 901, kind: TOP, x: 1.8, y: BOX_H - GOODS[TOP].r, vx: 0, vy: 0, born: 0 }, { id: 902, kind: TOP, x: 4.9, y: BOX_H - GOODS[TOP].r, vx: 0, vy: 0, born: 0 });
  const ev = run(st, 2);
  assert.ok(ev.some((e) => e.type === 'sold'));
  assert.equal(st.items.length, 0);
  assert.equal(st.pts, PTS_SOLD);
});

test('a played round: points never pass what the server allows', () => {
  for (const stage of [1, 5, 10]) {
    const rand = seeded(stage * 7), st = newRound(rand, stage);
    for (let s = 0; s < ROUND_SEC; s++) { drop(st, rand() * BOX_W, rand); run(st, 1); }
    assert.ok(st.pts > 0, 'stage ' + stage);
    assert.ok(plausible(st.pts, st.moves, ROUND_SEC), 'stage ' + stage);
    assert.ok(st.pts <= st.moves * PTS_MOVE_MAX);
  }
  assert.equal(scoreOf(FULL_PTS * 2), 1);
  assert.equal(plausible(10000, 3, 60), false);
});
