// Chapter 2 of 「웃음이 남은 자리」 (core/escape-cheshire-garden.js): each step
// has its way through, and nobody can be shut in by a wrong move.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SEATS, DOOR_SEAT, LEAVES, GUESTS, seatsAtFirst, free, ring, takeCup, putCup, wayOpen, TREES, drawWhite, SHOVE_MS, meAtFirst, garden } from '../src/core/escape-cheshire-garden.js';
import { rules, act } from '../src/core/escape-cheshire-rules.js';
import en from '../src/i18n/escape/cheshire/en.js';
import ko from '../src/i18n/escape/cheshire/ko.js';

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
// From which of them can the end not be reached?
function stuck({ seen, next }, end) {
  const good = new Set([...seen].filter(([, s]) => end(s)).map(([k]) => k));
  for (let more = true; more;) { more = false; for (const [k, out] of next) if (!good.has(k) && out.some((q) => good.has(q))) { good.add(k); more = true; } }
  return [...seen.keys()].filter((k) => !good.has(k));
}
const places = [...Array(SEATS).keys()];
const teaMoves = (s) => [ring(s), ...places.flatMap((i) => [takeCup(s, i), putCup(s, i)])];

test('at the gong all three move on, and never two to one place', () => {
  let s = seatsAtFirst();
  assert.ok(!free(s, DOOR_SEAT), 'the way is shut at first');
  for (let i = 0; i < 20; i++) {
    const was = s.at;
    s = ring(s);
    assert.equal(new Set(s.at).size, GUESTS.length);
    assert.ok(s.at.every((x, k) => x === (was[k] + 1) % SEATS));
  }
});

test('the gong alone never opens the screen; nor does a cup taken from another place', () => {
  let s = seatsAtFirst(), top = 0;
  for (let i = 0; i < 40; i++) { s = ring(s); top = Math.max(top, s.leaf); }
  assert.ok(top > 0 && top < LEAVES, `${top}`);
  for (const other of places.filter((i) => i !== DOOR_SEAT)) {
    let q = seatsAtFirst();
    while (!free(q, other)) q = ring(q);
    q = takeCup(q, other);
    for (let i = 0; i < 40; i++) { q = ring(q); assert.ok(!wayOpen(q), `place ${other}`); }
  }
});

test('the cup taken from the place before the screen: nobody sits there again, and it opens', () => {
  let s = seatsAtFirst();
  assert.equal(takeCup(s, DOOR_SEAT), null, 'nobody gives up the cup they drink from');
  while (!free(s, DOOR_SEAT)) s = ring(s);
  s = takeCup(s, DOOR_SEAT);
  for (let i = 0; i < LEAVES; i++) { s = ring(s); assert.ok(free(s, DOOR_SEAT)); }
  assert.ok(wayOpen(s));
});

test('no order of cups and strokes shuts the player out', () => {
  assert.deepEqual(stuck(reach(seatsAtFirst(), teaMoves), wayOpen), []);
});

test('the mushroom: small only on top of the wall gets through, and every state can still get there', () => {
  const moves = (m) => ['left', 'right', 'eatLeft', 'eatRight', 'up', 'down', 'through'].map((w) => garden(m, w));
  const way = ['left', 'up', 'eatLeft', 'through'].reduce((m, w) => garden(m, w), meAtFirst());
  assert.equal(way.on, 'out');
  assert.equal(garden(garden(meAtFirst(), 'up'), 'through'), null, 'a large body does not fit');
  assert.equal(garden(garden(garden(meAtFirst(), 'left'), 'eatLeft'), 'up'), null, 'a small one does not get up');
  assert.deepEqual(stuck(reach(meAtFirst(), moves), (m) => m.on === 'out'), []);
});

// The moves as the game sends them, from the end of chapter 1.
const play = (white) => {
  const p = { ...rules.makePuzzle(), white }, g = { done: 7, extra: {} };
  return { g, p, clue: () => rules.cluesFor(p, g.done, 0, 1, { extra: g.extra }), go(what, arg) { const r = act(p, g, what, arg); if (r.extra) g.extra = r.extra; g.done |= r.set_done || 0; return r; } };
};

test('chapter 2 played through by its moves, and no step can be skipped', () => {
  for (let white = 1; white < TREES - 1; white++) {
    const { g, go, clue } = play(white);
    assert.equal(go('gate', { small: true, wall: true }).status, 'stage');
    assert.equal(go('shove', { tree: white }).status, 'stage');
    assert.equal(go('cup', { seat: DOOR_SEAT }).status, 'stage');
    while (!free(clue().tea, DOOR_SEAT)) go('ring');
    go('cup', { seat: DOOR_SEAT });
    for (let i = 0; i < 3 && !(g.done & 8); i++) go('ring');
    assert.equal(g.done, 15);
    assert.equal(go('ring').status, 'stage');
    for (let i = 0; i < TREES; i++) {
      assert.equal(clue().white, i > white ? white : null, 'told only once it has been washed');
      go('wash', { tree: i });
    }
    const r = go('shove', { tree: (white + 1) % TREES });
    assert.ok(r.wrong && !r.right && r.penalty_ms === SHOVE_MS);
    assert.ok(go('shove', { tree: white }).right);
    assert.equal(clue().white, white);
    assert.equal(go('gate', { small: false, wall: true }).status, 'stage');
    assert.equal(go('gate', { small: true }).status, 'stage');
    assert.ok(go('gate', { small: true, wall: true }).right);
    assert.equal(g.done, 63);
  }
});

test('a place or a tree that is not there is refused', () => {
  const { go } = play(1);
  for (const seat of [-1, 5, 1.5, '2', null]) { assert.equal(go('cup', { seat }).status, 'stage'); assert.equal(go('putcup', { seat }).status, 'stage'); }
  const q = play(1); q.g.done = 15;
  for (const tree of [-1, 5, 1.5, '1', null]) { assert.equal(q.go('wash', { tree }).status, 'stage'); assert.equal(q.go('shove', { tree }).status, 'stage'); }
});

test('the white one is drawn, and never stands at an end', () => {
  const seen = new Set([...Array(60).keys()].map((i) => drawWhite(() => i / 60)));
  assert.deepEqual([...seen], [1, 2, 3]);
});

test('both languages say the same things', () => {
  assert.deepEqual(Object.keys(ko).sort(), Object.keys(en).sort());
});
