import test from 'node:test';
import assert from 'node:assert/strict';
import { ClawSim, PIT, HOME } from '../src/core/claw3d.js';
import { CLAW_KINDS, RARE, FULL, fill } from '../src/core/claw-kinds.js';

const seeded = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
const run = (sim, sec, stick) => { const out = []; for (let i = 0; i < sec * 60; i++) { sim.step(1 / 60, stick?.()); out.push(...sim.events.splice(0)); } return out; };
const goTo = (sim, x, z) => () => ({ x: Math.max(-1, Math.min(1, (x - sim.claw.cx) * 3)), z: Math.max(-1, Math.min(1, (z - sim.claw.cz) * 3)) });

test('a full machine settles inside the glass', () => {
  const rand = seeded(3), sim = new ClawSim({ kinds: CLAW_KINDS, rand });
  sim.pour([...fill(FULL - 1, rand), RARE]);
  run(sim, 5);
  assert.ok(sim.bodies.length >= FULL - 2); // (one may roll into the chute)
  for (const b of sim.bodies) {
    assert.ok(b.p.every(Number.isFinite));
    assert.ok(Math.abs(b.c[0]) < PIT.w / 2 && Math.abs(b.c[2]) < PIT.d / 2 && b.c[1] > -2.2 && b.c[1] < 4, b.kind);
  }
});

test('a lone bear, lined up, is lifted; an empty spot gives nothing', () => {
  const sim = new ClawSim({ kinds: CLAW_KINDS, rand: seeded(5) });
  sim.add('plush-bear', 1, 0.1, -1, [0, 0, 0, 1]);
  run(sim, 1);
  sim.start();
  const b = sim.bodies[0];
  run(sim, 3, () => goTo(sim, b.c[0], b.c[2])());
  sim.press();
  assert.ok(run(sim, 14).some((e) => e.type === 'lift'));
  const none = new ClawSim({ kinds: CLAW_KINDS, rand: seeded(5) });
  none.add('plush-bear', -2, 0.1, -2, [0, 0, 0, 1]);
  none.start();
  run(none, 3, goTo(none, 2, 1));
  none.press();
  const done = run(none, 14).find((e) => e.type === 'done');
  assert.deepEqual([done.caught, done.lifted], [0, false]);
});

test('time running out drops the claw; it comes home', () => {
  const sim = new ClawSim({ kinds: CLAW_KINDS, rand: seeded(1) });
  assert.ok(sim.start());
  assert.equal(sim.start(), false);
  run(sim, 40);
  assert.equal(sim.phase, 'idle');
  assert.ok(Math.hypot(sim.claw.x - HOME.x, sim.claw.z - HOME.z) < 0.2);
});

test('one that rolls into the chute before the claw goes down is nobody\'s: it goes back in', () => {
  const sim = new ClawSim({ kinds: CLAW_KINDS, rand: seeded(2) });
  sim.add('plush-bear', HOME.x, 1, HOME.z);
  const ev = run(sim, 4);
  assert.equal(ev.filter((e) => e.type === 'win').length, 0);
  assert.equal(sim.bodies.length, 1);
  assert.ok(sim.bodies[0].c[1] > 0);
});
