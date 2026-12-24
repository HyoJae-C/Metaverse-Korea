import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SLOT, OMEN, VISIT, TROT, RING, PATIENCE, LUNGE, HEAL, GRACE, visitAt, elkAt, crossness, lungeAt } from '../src/core/arctic-elk.js';

const DAY = Date.UTC(2026, 11, 24);

test('the elk comes once in every slot, wholly inside it, the same for everyone', () => {
  for (let i = 0; i < 200; i++) {
    const v = visitAt(DAY + i * SLOT);
    assert.deepEqual(v, visitAt(DAY + i * SLOT + SLOT - 1));
    assert.ok(v.start >= v.k * SLOT && v.start + (OMEN + VISIT) * 1000 < (v.k + 1) * SLOT);
    assert.equal(elkAt(v.start - 1000), null);
    assert.equal(elkAt(v.start + 1000).phase, 'omen'); // steps in the woods first
    assert.equal(elkAt(v.start + (OMEN + VISIT + 1) * 1000), null);
  }
  assert.ok(VISIT > 45 && VISIT < 80);
});

test('it trots without jumps, stops to paw the snow, and starts and ends in the woods', () => {
  for (const k of [0, 1]) { // both ways round
    const v = visitAt(DAY + k * SLOT);
    let was = null, paws = 0;
    for (let s = OMEN; s < OMEN + VISIT; s += 0.1) {
      const e = elkAt(v.start + s * 1000);
      if (was) assert.ok(Math.hypot(e.x - was.x, e.z - was.z) < TROT * 0.1 * 1.6, `a jump at ${s}`);
      paws += e.phase === 'paw';
      was = e;
    }
    assert.ok(paws > 80);
    assert.ok(elkAt(v.start + OMEN * 1000).x < -50 && was.x < -50);
  }
});

test('it walks through nothing: no house, tree, lamp or bench on its way', async () => {
  const any = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : any), apply: () => any, set: () => true });
  const had = globalThis.document, warn = console.warn;
  globalThis.document = { createElement: () => ({ getContext: () => any, style: {}, width: 0, height: 0 }) };
  console.warn = () => {};
  let colliders;
  try { colliders = (await import('../src/core/arctic-site.js')).buildArctic({}).colliders; } finally { globalThis.document = had; console.warn = warn; }
  assert.ok(colliders.length > 80);
  const start = visitAt(DAY).start;
  for (let s = OMEN; s < OMEN + VISIT; s += 0.1) {
    const e = elkAt(start + s * 1000);
    if (e.x < -44) continue; // coming over the drifts at the edge
    for (const { p } of colliders) {
      const xs = p.map((q) => q[0]), zs = p.map((q) => q[1]);
      const d = Math.hypot(Math.max(Math.min(...xs) - e.x, 0, e.x - Math.max(...xs)), Math.max(Math.min(...zs) - e.z, 0, e.z - Math.max(...zs)));
      assert.ok(d > 0.8, `${d.toFixed(2)} m from something at ${e.x.toFixed(1)}, ${e.z.toFixed(1)}`);
    }
  }
});

test('cross only with whoever stays in the ring; never while they are busy', () => {
  const stay = (dist, secs, free = false) => { let c = 0; for (let t = 0; t < secs; t += 0.05) c = crossness(c, dist, 0.05, free); return c; };
  assert.equal(stay(RING - 1, PATIENCE + 0.1), 1);
  assert.ok(stay(RING - 1, PATIENCE * 0.8) < 1);
  assert.equal(stay(2, PATIENCE / 2 + 0.1), 1); // right by it: sooner
  assert.equal(stay(RING + 0.1, 20), 0);
  assert.equal(stay(1, 20, true), 0); // fishing, on a shift, sitting, or just done
  assert.ok(crossness(0.8, RING + 1, 0.5, false) < 0.8); // out of the ring: it calms down
  // Walking straight out from the elk's side (4.2 m/s against its trot) gets you away in time.
  assert.ok((RING - 1.5) / 4.2 < PATIENCE);
});

test('a charge ends where it aimed; the hospital is 30 seconds, the grace a few', () => {
  assert.deepEqual(lungeAt(0, 0, 5, 3, 0), { x: 0, z: 0, done: false });
  assert.deepEqual(lungeAt(0, 0, 5, 3, LUNGE), { x: 5, z: 3, done: true });
  assert.equal(HEAL, 30); // (Yozi 12-24: "30초간 치료")
  assert.ok(GRACE >= 3 && GRACE <= 8); // ("몇 초 뒤에는 공격 대상에")
});

test('the rescue: thrown, dazed, onto the sled, away; the sled never jumps', async () => {
  const { rescueAt, AIR, THERE, LOADED, AWAY, RESCUE_NEAR } = await import('../src/core/arctic-elk.js');
  assert.deepEqual([0, AIR + 0.1, THERE + 0.1, LOADED + 0.1].map((t) => rescueAt(t, 15).phase), ['air', 'down', 'load', 'go']);
  assert.ok(AWAY <= 7, 'short: half a minute in bed follows');
  let was = null;
  for (let t = 0; t < AWAY; t += 1 / 60) {
    const { sled } = rescueAt(t, 15);
    if (sled != null) { assert.ok(sled >= RESCUE_NEAR - 1e-6 && sled <= 15 + 1e-6); if (was != null) assert.ok(Math.abs(sled - was) < 0.4, `at ${t}`); }
    was = sled;
  }
  assert.ok(rescueAt(AWAY, 15).over);
});

test('the rescue sled comes along an open line, round what stands in the way', async () => {
  const { rescueWay } = await import('../src/core/arctic-elk.js');
  const home = { x: 0, z: 30 }, wall = [{ p: [[-3, 5], [3, 5], [3, 6], [-3, 6]] }];
  assert.deepEqual(rescueWay(0, 0, home), { ry: 0, len: 15 });
  const w = rescueWay(0, 0, home, wall);
  assert.equal(w.len, 15); assert.ok(Math.abs(w.ry) > 0.3 && Math.abs(w.ry) < 1.2, `${w.ry}`);
});
