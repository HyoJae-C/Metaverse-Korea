import test from 'node:test';
import assert from 'node:assert/strict';
import { ClawSim, PIT, HOME, REACH } from '../src/core/claw3d.js';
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

test('none is left where the claw can\'t get it: slopes bring it in from the glass', () => {
  for (const kind of Object.keys(CLAW_KINDS)) for (const [x, z] of [[2.7, -2.2], [2.7, 2.2], [-2.7, -2.2]]) {
    const sim = new ClawSim({ kinds: CLAW_KINDS, rand: seeded(5) });
    sim.add(kind, x, 0.6, z, [0, 0, 0, 1]);
    run(sim, 4);
    const [cx, , cz] = sim.bodies[0].c;
    assert.ok(Math.abs(cx) < REACH.x + 0.65 && Math.abs(cz) < REACH.z + 0.65, `${kind} at ${cx.toFixed(2)}, ${cz.toFixed(2)}`);
  }
});

test('one wedged across the chute slips through', () => {
  const sim = new ClawSim({ kinds: CLAW_KINDS, rand: seeded(5) });
  sim.add('plush-bungeo', -2.35, 2, 1.9, [0, 0.38, 0, 0.92]);
  sim.start(); sim.phase = 'open'; sim.phaseT = 0;
  assert.ok(run(sim, 6).some((e) => e.type === 'win'));
});

test('every plushie and giant is an item and a home piece you can have several of, and none can be sold', async () => {
  const { PLUSHIES, giantOf } = await import('../src/core/plushies.js');
  const { ITEMS, canHaveMany } = await import('../src/core/inventory.js');
  const { furnitureById, buildFurniture, isSmall } = await import('../src/core/furniture.js');
  await import('../src/core/furniture-shop.js'); // (how the shops' pieces are drawn)
  const { sellableFurniture } = await import('../src/core/used-furniture.js');
  for (const k of Object.keys(CLAW_KINDS)) assert.ok(PLUSHIES[k] && (k === RARE || PLUSHIES[giantOf(k)]), k);
  for (const id of Object.keys(PLUSHIES)) {
    assert.ok(ITEMS[id]?.plush && canHaveMany(id) && furnitureById(id)?.item === id, id);
    assert.equal(isSmall(id), !PLUSHIES[id].giant, id);
    assert.equal(Object.keys(ITEMS[id].name).length, 11, id);
  }
  const ids = Object.keys(PLUSHIES);
  assert.deepEqual(sellableFurniture({ inventory: { list: () => ids, count: () => 2 }, items: ITEMS, receipts: { get: () => ({ paid: 1000, op: 'x' }), copies: () => 2 }, canHaveMany, pct: 50 }), []);
  assert.ok(buildFurniture('plush-bear').children.length > 0);
  const { homePlush } = await import('../src/ui/claw3d-models.js');
  for (const [id, p] of Object.entries(PLUSHIES)) {
    const g = homePlush(p.kind).geometry;
    g.computeBoundingBox();
    const b = g.boundingBox;
    assert.ok(Math.abs(b.min.y) < 1e-6 && (b.max.x - b.min.x) * p.k < p.size[0] + 0.1 && (b.max.z - b.min.z) * p.k < p.size[1] + 0.25, `${id} stands on its own floor space`);
  }
});
