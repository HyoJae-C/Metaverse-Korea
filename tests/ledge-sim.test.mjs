import test from 'node:test';
import assert from 'node:assert/strict';
import { PIT } from '../src/core/claw3d.js';
import { LedgeSim, LEDGE } from '../src/core/ledge-sim.js';
import { StackSim, STACK_FULL } from '../src/core/stack-sim.js';
import { PushSim, DROPS, isMini } from '../src/core/push-sim.js';
import { BarsSim, midKinds, boxKinds, boxOf } from '../src/core/bars-sim.js';
import { ThreadSim, HIT } from '../src/core/thread-sim.js';
import { createStock } from '../src/core/claw-stock.js';
import { CLAW_KINDS } from '../src/core/claw-kinds.js';

const seeded = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
const run = (sim, sec) => { const out = []; for (let i = 0; i < sec * 60; i++) { sim.step(1 / 60); out.push(...sim.events.splice(0)); } return out; };
const make = (seed = 3) => { const s = new LedgeSim({ kinds: CLAW_KINDS, rand: seeded(seed) }); s.trap = true; return s; };
const BACK = Object.keys(CLAW_KINDS).filter((k) => !CLAW_KINDS[k].rare);

test('plushies dropped on the shelf stay on it', () => {
  const sim = make();
  for (let i = 0; i < 12; i++) sim.add(BACK[i % BACK.length], (i % 4) * 1.5 - 2.2, 1 + i * 0.4, -2 + (i % 3) * 1.1);
  assert.equal(run(sim, 5).filter((e) => e.type === 'win').length, 0);
  for (const b of sim.bodies) {
    assert.ok(b.p.every(Number.isFinite));
    assert.ok(b.c[1] > 0 && b.c[2] < LEDGE.z && Math.abs(b.c[0]) < PIT.w / 2, `${b.kind} ${b.c}`);
  }
});

test('one leaning on the lip stays; one pushed over it is won, once', () => {
  const sim = make();
  sim.add('plush-bear', 0, 0.1, LEDGE.z - 1, [0, 0, 0, 1]);
  run(sim, 2);
  assert.equal(sim.bodies.length, 1);
  sim.gate = false;
  sim.add('plush-bear', 0, 1.5, LEDGE.z + 0.8, [0, 0, 0, 1]);
  assert.equal(run(sim, 4).filter((e) => e.type === 'win').length, 1);
  assert.equal(sim.bodies.length, 1);
});

test('the gate holds the heap until the first round', () => {
  const sim = new StackSim({ kinds: CLAW_KINDS, rand: seeded(8) });
  sim.heap(Array.from({ length: STACK_FULL }, (_, i) => BACK[i % BACK.length]));
  assert.equal(run(sim, 5).filter((e) => e.type === 'win').length, 0);
  assert.equal(sim.bodies.length, STACK_FULL);
});

test('the pusher: a round is three tiny plushies, and those are nobody\'s prize', () => {
  const sim = new PushSim({ kinds: CLAW_KINDS, rand: seeded(4) });
  assert.ok(sim.start());
  let dropped = 0;
  const seen = [];
  for (let i = 0; i < 1500 && sim.phase !== 'idle'; i++) { if (sim.press()) dropped++; sim.step(1 / 60); seen.push(...sim.events.splice(0)); }
  assert.equal(dropped, DROPS);
  assert.ok(seen.some((e) => e.type === 'done'));
  assert.ok(seen.every((e) => e.type !== 'win' || !isMini(e.kind)));
});

test('bars: a present laid across stays up; one turned along them falls through', () => {
  for (const seed of [1, 2, 3, 4]) {
    const sim = new BarsSim({ kinds: boxKinds(CLAW_KINDS), rand: seeded(seed) });
    sim.lay('plush-bear');
    run(sim, 3);
    assert.equal(sim.bodies.length, 1);
  }
  const sim = new BarsSim({ kinds: boxKinds(CLAW_KINDS), rand: seeded(6) });
  sim.add(boxOf('plush-bear'), 0, 2.6, 0, [0, Math.SQRT1_2, 0, Math.SQRT1_2]);
  assert.deepEqual(run(sim, 4).filter((e) => e.type === 'win').map((e) => e.kind), [boxOf('plush-bear')]);
});

test('cutter: a hair off and the thread holds; right on it, the plushie is yours', () => {
  const sim = new ThreadSim({ kinds: midKinds(CLAW_KINDS), rand: seeded(2) }), r = sim.hang('plush-bear', 0);
  const cutAt = (x) => { sim.start(); sim.x = x; sim.to('shut'); return run(sim, 5); };
  for (const x of [1, HIT + 0.01, -HIT - 0.01]) assert.equal(cutAt(x).filter((e) => e.type === 'win').length, 0);
  assert.ok(r.body);
  assert.equal(cutAt(-HIT + 0.005).filter((e) => e.type === 'win').length, 1);
});

test('a machine remembers how things lie, but only until the hour strikes', () => {
  let t = 0;
  const s = createStock({ key: 'a', full: () => ['x', 'y'], every: 1000, now: () => t });
  s.note([1, 2]);
  s.take('x');
  assert.deepEqual([s.list(), s.noted()], [['y'], [1, 2]]);
  t = 1000;
  assert.deepEqual([s.list(), s.noted()], [['x', 'y'], undefined]);
});
