// Chapter 2 of 「웃음이 남은 자리」 (core/escape-cheshire-garden.js): each step
// has its way through, and nobody can be shut in by a wrong move.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SEATS, DOOR_SEAT, GUESTS, seatsAtFirst, free, ring, takeCup, putCup, wayOpen, TREES, makeGarden, water, push, meAtFirst, garden } from '../src/core/escape-cheshire-garden.js';

// Every state the moves can lead to.
function reach(start, moves) {
  const seen = new Map([[JSON.stringify(start), start]]), next = new Map(), todo = [start];
  while (todo.length) {
    const s = todo.pop(), k = JSON.stringify(s), out = moves(s).filter(Boolean);
    next.set(k, out.map((q) => JSON.stringify(q)));
    for (const q of out) { const j = JSON.stringify(q); if (!seen.has(j)) { seen.set(j, q); todo.push(q); } }
  }
  return { seen, next };
}
// Can the end be reached from each of them?
function allLead({ seen, next }, end) {
  const good = new Set([...seen].filter(([, s]) => end(s)).map(([k]) => k));
  for (let more = true; more;) { more = false; for (const [k, out] of next) if (!good.has(k) && out.some((q) => good.has(q))) { good.add(k); more = true; } }
  return [...seen.keys()].filter((k) => !good.has(k));
}
const places = [...Array(SEATS).keys()];
const teaMoves = (s) => [ring(s), ...places.flatMap((i) => [takeCup(s, i), putCup(s, i)])];

test('at the bell all three move on, and never two to one place', () => {
  let s = seatsAtFirst();
  assert.ok(!free(s, DOOR_SEAT), 'the way is shut at first');
  for (let i = 0; i < 20; i++) {
    const was = s.at;
    s = ring(s);
    assert.equal(new Set(s.at).size, GUESTS.length);
    assert.ok(s.at.every((x, k) => x === (was[k] + 1) % SEATS));
  }
});

test('the bell alone never keeps the way open; the cup taken while the place is free does', () => {
  let s = seatsAtFirst();
  assert.equal(takeCup(s, DOOR_SEAT), null);
  for (let i = 0; i < 20; i++) { assert.ok(!wayOpen(s)); s = ring(s); }
  s = seatsAtFirst();
  while (!free(s, DOOR_SEAT)) s = ring(s);
  s = takeCup(s, DOOR_SEAT);
  for (let i = 0; i < 20; i++) { assert.ok(wayOpen(s)); s = ring(s); }
  for (const other of places.filter((i) => i !== DOOR_SEAT)) {
    let q = seatsAtFirst();
    while (!free(q, other)) q = ring(q);
    assert.ok(!wayOpen(takeCup(q, other)), 'another place\'s cup does not do it');
  }
});

test('no order of cups and bells shuts the player out', () => {
  assert.deepEqual(allLead(reach(seatsAtFirst(), teaMoves), wayOpen), []);
});

test('one tree runs white under water, and only that one moves', () => {
  for (let i = 0; i < 50; i++) {
    const g = makeGarden(() => i / 50), runs = [...Array(TREES).keys()].filter((k) => water(g, k) === 'runs');
    assert.deepEqual(runs, [g.white]);
    assert.ok(g.white > 0 && g.white < TREES - 1);
    assert.deepEqual([...Array(TREES).keys()].filter((k) => push(g, k)), [g.white]);
  }
});

test('the mushroom: small only on top of the wall gets through, and every state can still get there', () => {
  const moves = (m) => ['left', 'right', 'eatLeft', 'eatRight', 'up', 'down', 'through'].map((w) => garden(m, w));
  const way = ['left', 'up', 'eatLeft', 'through'].reduce((m, w) => garden(m, w), meAtFirst());
  assert.equal(way.on, 'out');
  assert.equal(garden(garden(meAtFirst(), 'up'), 'through'), null, 'a large body does not fit');
  assert.equal(garden(garden(garden(meAtFirst(), 'left'), 'eatLeft'), 'up'), null, 'a small one does not get up');
  assert.deepEqual(allLead(reach(meAtFirst(), moves), (m) => m.on === 'out'), []);
});
