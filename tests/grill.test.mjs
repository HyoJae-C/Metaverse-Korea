import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Grill, sideScore, stageOf, medalFor, Medals, grillSync, parseGrillSync, DONE, GOLDEN, BURNT, STRIPS, PIECES, SLICES, CUT_SPEED, SLOW, FAST } from '../src/core/grill-game.js';

const cutAll = (g) => { for (let k = 0; k < STRIPS; k++) for (let p = 0; p < PIECES - 1; p++) g.seams[g.seamIndex(k, p)] = true; };

test('seven stages: edible from 4, 4 to 6 all full marks, 7 burnt is zero', () => {
  assert.deepEqual([0, 1.5, 2.9, DONE, GOLDEN, 5.9, BURNT, 7].map(stageOf), [1, 2, 3, 4, 5, 6, 7, 7]);
  assert.equal(sideScore(DONE), 1); // (taste: just done is as right as golden)
  assert.equal(sideScore(GOLDEN), 1);
  assert.equal(sideScore(BURNT - 0.01), 1);
  assert.equal(sideScore(BURNT), 0);
  assert.equal(sideScore(0), 0);
  assert.ok(sideScore(2.5) > 0.5 && sideScore(2.5) < 1);
});

test('stages 1 to 4 go slowly, 4 to 7 quickly', () => {
  const g = new Grill(() => 0.5);
  const s = g.slices[0];
  let t = 0;
  while (s.sides[0] < DONE) { g.step(0.05); t += 0.05; }
  const toDone = t;
  while (s.sides[0] < BURNT) { g.step(0.05); t += 0.05; }
  const window = t - toDone;
  assert.ok(toDone > 6.5 && toDone < 9.5, 'to stage 4 ' + toDone);
  assert.ok(window > 3 && window < 4.5, 'stage 4 to 7 ' + window);
  assert.ok(FAST[0] > SLOW[0] * 1.8);
});

test('two whole strips: a strip flips as one, and only a piece cut free is served', () => {
  const g = new Grill(() => 0.5);
  assert.equal(g.slices.length, SLICES);
  assert.deepEqual(g.group(1), [0, 1, 2, 3]);
  g.flip(2);
  assert.deepEqual(g.slices.slice(0, 4).map((s) => s.down), [1, 1, 1, 1]);
  assert.equal(g.slices[4].down, 0); // (the other strip stays)
  assert.equal(g.serve(0), null);
  assert.equal(g.slices[0].served, false);
});

test('the scissors work from stage 4 on, once per cut, and cut pieces cook faster', () => {
  const g = new Grill(() => 0.5);
  assert.equal(g.cut(0, 1), false); // (raw: not yet)
  for (const s of g.slices) s.sides[0] = DONE;
  assert.equal(g.cut(0, 1), true);
  assert.equal(g.cut(0, 1), false);
  assert.deepEqual(g.group(0), [0, 1]);
  assert.deepEqual(g.group(3), [2, 3]);
  g.flip(0);
  assert.deepEqual(g.slices.slice(0, 4).map((s) => s.down), [1, 1, 0, 0]);
  const a = g.slices[2].sides[0], b = g.slices[4].sides[0];
  g.step(1);
  assert.ok(Math.abs((g.slices[2].sides[0] - a) - (g.slices[4].sides[0] - b) * CUT_SPEED) < 1e-9);
  g.cut(0, 0);
  assert.equal(g.serve(0), 1 / 2); // (one side done, the other raw)
});

test('perfect timing gives gold; leaving it on burns it', () => {
  const g = new Grill(() => 0.5);
  cutAll(g);
  for (const s of g.slices) s.sides = [GOLDEN, DONE];
  g.slices.forEach((_, i) => g.serve(i));
  assert.equal(g.done, true);
  assert.equal(g.score, 100);
  assert.equal(medalFor(g.score), 'gold');
  const b = new Grill(() => 0.5);
  b.step(30); // never flipped
  cutAll(b);
  b.slices.forEach((_, i) => b.serve(i));
  assert.equal(medalFor(b.score), null);
  assert.equal(medalFor(80), 'silver');
  assert.equal(medalFor(60), 'bronze');
});

test('medals keep the best one and pay money for each new tier once', () => {
  const store = new Map();
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  const m = new Medals(storage);
  assert.equal(m.add('grill', 'bronze'), 5000);
  assert.equal(m.add('grill', 'bronze'), 0);
  assert.equal(m.add('grill', 'gold'), 17000); // silver + gold
  assert.equal(m.add('grill', 'silver'), 0);
  assert.equal(new Medals(storage).best('grill'), 'gold');
});

test('grill sync round-trips what others need to see', () => {
  const g = new Grill(() => 0.5);
  g.step(9);
  g.cut(1, 2);
  g.flip(7);
  g.step(1);
  const back = parseGrillSync(grillSync(7, g));
  assert.equal(back.seatIndex, 7);
  assert.deepEqual(back.seams, g.seams);
  assert.equal(back.slices[7].down, 1);
  assert.equal(back.slices[6].down, 0);
  assert.ok(Math.abs(back.slices[0].sides[0] - g.slices[0].sides[0]) <= 0.5);
  assert.equal(stageOf(back.slices[0].sides[0]), stageOf(g.slices[0].sides[0]));
  assert.equal(back.hold, null);
  assert.equal(parseGrillSync(grillSync(7, g, 1)).hold, 1);
  g.step(60); // burnt to the max still fits one character
  assert.ok(parseGrillSync(grillSync(0, g)));
  assert.equal(grillSync(-1, g), undefined);
  for (const bad of ['', '1.00a00', 'x.00' + 'a00'.repeat(8), '1.00' + 'z00'.repeat(8), '1.ff' + 'a00'.repeat(8), '1.00' + 'a0f'.repeat(8)]) assert.equal(parseGrillSync(bad), null);
});
