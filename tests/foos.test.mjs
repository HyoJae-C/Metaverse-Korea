// Foosball at home (core/foos.js): the ball stays on the table, games end, a kick goes forward.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BALL_R, FIELD, GOALS, MEN, RODS, bot, kick, manZ, newGame, step } from '../src/core/foos.js';

const seeded = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);

test('men never slide through the side walls', () => {
  for (const [, n] of RODS) for (const s of [-1, 1]) for (let i = 0; i < n; i++) assert.ok(Math.abs(manZ(n, i, s)) + 0.028 <= FIELD.z, `${n} men`);
  for (const n of [2, 3, 4]) assert.ok(MEN[n].slide * 2 + 0.06 >= MEN[n].gap, `${n} men cover the gaps between them`);
});

test('bots play games to the end, and the better one wins more', () => {
  let wins = 0, longest = 0;
  for (let n = 0; n < 24; n++) {
    const g = newGame(seeded(n + 1)), a = {}, b = {};
    while (!g.over && g.t < 900) {
      bot(g, 0, 1, a, 1 / 60); bot(g, 1, 0, b, 1 / 60); step(g, 1 / 60);
      assert.ok(Math.abs(g.ball.z) <= FIELD.z && Math.abs(g.ball.x) <= FIELD.x + 2 * BALL_R + 0.01 && Number.isFinite(g.ball.vx));
    }
    assert.ok(g.over, 'the game ended');
    assert.equal(Math.max(...g.score), GOALS);
    wins += g.over.won === 0; longest = Math.max(longest, g.t);
  }
  assert.ok(wins >= 15, `${wins} of 24`);
  assert.ok(longest < 600, `${longest} s`);
  if (process.env.SHOW) console.log(wins, longest);
});

test('a kick sends the ball at the other goal, and not twice at once', () => {
  for (const team of [0, 1]) {
    const g = newGame(seeded(3)), [x, n] = RODS.find((r) => r[2] === team && r[1] === 3), ahead = team ? -1 : 1;
    g.wait = 0; g.ball = { x: x + ahead * 0.038, z: manZ(n, 1), vx: 0, vz: 0 };
    assert.equal(kick(g, team), true);
    assert.equal(kick(g, team), false);
    assert.ok(step(g, 1 / 60).includes('kick'));
    assert.ok(g.ball.vx * ahead > 1);
  }
});
