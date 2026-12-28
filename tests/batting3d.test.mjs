import test from 'node:test';
import assert from 'node:assert/strict';
import { FEEL, HALL, BOARD, KINDS, makePitch, ballAt, strike, fly, call, distance } from '../src/core/batting3d.js';

const mid = () => 0.5, plate = [0, 0.63, 0];

test('a pitch leaves the machine and crosses the plate inside the strike zone', () => {
  let r = 0.01;
  const rand = () => (r = (r * 16807) % 1);
  for (let i = 0; i < 200; i++) {
    const p = makePitch(100, true, rand);
    assert.ok(KINDS[p.kind]);
    ballAt(p, 0).forEach((v, k) => assert.ok(Math.abs(v - p.from[k]) < 1e-9));
    ballAt(p, 1).forEach((v, k) => assert.ok(Math.abs(v - p.to[k]) < 1e-9));
    assert.ok(Math.abs(p.to[0]) <= 0.18 && p.to[1] >= 0.45 && p.to[1] <= 0.81);
  }
  assert.equal(makePitch(140, false, rand).kind, 'fast', 'no breaking balls unless you ask for them');
  assert.ok(makePitch(140, false, mid).T < makePitch(80, false, mid).T);
});

test('a perfect tap is a home run at every height of the zone', () => {
  for (const y of [0.45, 0.63, 0.81]) for (const x of [-0.18, 0, 0.18]) assert.equal(call(fly(strike(-FEEL.lead, 0, 0, mid), [x, y, 0])), 'homerun', `${x}, ${y}`);
});

test('timing pulls or pushes the ball, the spot lifts or tops it', () => {
  assert.equal(strike(-0.3, 0, 0).miss, 'early');
  assert.equal(strike(0.3, 0, 0).miss, 'late');
  assert.equal(strike(0, FEEL.dx + 0.01, 0).miss, 'place');
  const early = strike(-0.1, 0, 0, mid), late = strike(0.08, 0, 0, mid);
  assert.ok(early.spray < 0 && late.spray > 0);
  assert.equal(call(fly(late, plate)), 'foul', 'into the side net');
  assert.ok(strike(0, 0, -0.1, mid).launch > strike(0, 0, 0.1, mid).launch, 'under the ball lifts it');
  assert.equal(call(fly(strike(-FEEL.lead, 0, 0.2, mid), plate)), 'weak', 'over the ball: a grounder');
});

test('the ball stays inside the nets, and the board is what makes a home run', () => {
  const f = fly(strike(-FEEL.lead, 0, 0, mid), plate);
  for (const [x, y, z] of f.pts) assert.ok(Math.abs(x) <= HALL.half && y >= 0 && y <= HALL.top && z >= HALL.back);
  assert.equal(f.first, 'back');
  const at = (x, y) => call({ first: 'back', at: 0.6, spot: [x, y, HALL.back] });
  assert.equal(at(BOARD.x, BOARD.y), 'homerun');
  assert.equal(at(BOARD.x + BOARD.w / 2 + 0.1, BOARD.y), 'hit');
  assert.ok(distance('homerun', { e: 0, q: 1 }, mid) >= 100 && distance('hit', { q: 1 }, mid) < 100);
  assert.equal(distance('foul', { q: 1 }), 0);
});
