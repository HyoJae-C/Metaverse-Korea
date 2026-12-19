// Chapters 3 and 4 of 「웃음이 남은 자리」 (core/escape-cheshire-court.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BOARD, DIRS, roll, SPOTS, THINGS, noShade, setShade, isCat, STEPS, drawDance, mirror, FALLEN, ACCUSED, FUSS_MS, RULERS, RULE, CARDS, SLOTS, tooHigh, TICKS, drawWatch, trueTime, DRAWERS, SMILES, UNDER } from '../src/core/escape-cheshire-court.js';
import { rules, act } from '../src/core/escape-cheshire-rules.js';

const sql = readFileSync(new URL('../supabase/160_escape_cheshire_chapters.sql', import.meta.url), 'utf8');
const play = (done) => {
  const p = rules.makePuzzle(), g = { done, extra: {} };
  return { g, p, clue: () => rules.cluesFor(p, g.done, 0, 1, { extra: g.extra }), go(what, arg) { const r = act(p, g, what, arg); if (r.extra) g.extra = r.extra; g.done |= r.set_done || 0; return r; } };
};
const WAY = 'nwnenen';

test('the hedgehog: the shortest way is seven strokes, and no stroke shuts it in', () => {
  const key = (b) => (b ? b.join() : 'out'), far = new Map([[key(BOARD.start), 0]]), next = new Map(), q = [BOARD.start];
  while (q.length) {
    const b = q.shift(), outs = Object.keys(DIRS).map((d) => roll(b, d));
    next.set(key(b), outs.map(key));
    for (const t of outs) if (!far.has(key(t))) { far.set(key(t), far.get(key(b)) + 1); if (t) q.push(t); }
  }
  assert.equal(far.get('out'), WAY.length);
  const good = new Set(['out']);
  for (let more = true; more;) { more = false; for (const [k, o] of next) if (!good.has(k) && o.some((t) => good.has(t))) { good.add(k); more = true; } }
  for (const k of next.keys()) assert.ok(good.has(k), k);
});

test('the shadow: only the three right things in their right places are a cat', () => {
  let cats = 0;
  const all = [null, ...THINGS];
  for (const a of all) for (const b of all) for (const c of all) if (isCat({ body: a, legs: b, tail: c })) cats++;
  assert.equal(cats, 1);
  const s = setShade(setShade(noShade(), 'body', 'cane'), 'tail', 'cane');
  assert.deepEqual(s, { body: null, legs: null, tail: 'cane' }, 'a thing is in one place only');
});

test('the dance is never danced the same way round as it is shown', () => {
  for (let i = 0; i < 300; i++) {
    const d = drawDance();
    assert.equal(d.length, STEPS);
    d.forEach((x, k) => assert.ok(k === 0 || x !== d[k - 1]));
    assert.ok(d.some((x) => mirror(x) !== x), 'two sides alone would need no mirror: ' + d);
  }
});

test('only the bean makes me over forty-two, and only the tin is sound', () => {
  assert.deepEqual(Object.keys(RULERS).filter((k) => RULERS[k] > RULE), ['bean']);
  assert.deepEqual(Object.keys(UNDER).filter((k) => UNDER[k] === 'sound'), ['tin']);
});

test('the stair: some choices can be climbed, most cannot', () => {
  let ok = 0, all = 0;
  const pick = (c) => { if (c.length === SLOTS) { all++; if (tooHigh(c) < 0) ok++; return; } for (const x of CARDS) if (!c.includes(x)) pick([...c, x]); };
  pick([]);
  assert.ok(ok >= 1 && ok < all / 50, ok + ' of ' + all);
});

test('the watch never reads the right time, nor nearly', () => {
  for (let i = 0; i < 2000; i++) { const t = drawWatch(), d = Math.abs(t - trueTime(t)); assert.ok(t > 0 && t < TICKS && Math.min(d, TICKS - d) >= 14, String(t)); }
});

test('chapters 3 and 4 played through, and no step can be skipped', () => {
  for (let n = 0; n < 40; n++) {
    const { g, p, go, clue } = play(63);
    assert.equal(go('verdict', { who: 'nobody' }).status, 'stage');
    assert.equal(clue().dance, null); assert.equal(clue().watch, null);
    for (const d of WAY) go('strike', { dir: d });
    assert.equal(g.done, 127);
    go('shade', { spot: 'body', thing: 'jar' }); go('shade', { spot: 'legs', thing: 'table' }); assert.equal(g.done, 127);
    assert.ok(go('shade', { spot: 'tail', thing: 'cane' }).right);
    assert.deepEqual(clue().dance, p.dance);
    assert.ok(go('dance', { steps: p.dance }).wrong, 'copied as it is seen');
    assert.ok(go('dance', { steps: p.dance.map(mirror) }).right);
    assert.equal(go('verdict', { who: 'nobody' }).penalty_ms, FUSS_MS, 'nothing to show yet');
    assert.equal(go('find', { i: 0 }).status, 'stage', 'too large to get under the cloth');
    for (let i = 0; i < FALLEN; i++) go('find', { i, small: true });
    for (const who of ACCUSED.slice(0, 3)) assert.ok(go('verdict', { who }).wrong);
    assert.ok(go('verdict', { who: 'nobody' }).right);
    for (const by of ['broom', 'chopstick', 'spoon', 'thimble']) assert.ok(go('measure', { by }).wrong);
    assert.ok(go('measure', { by: 'bean' }).right);
    assert.ok(go('stair', { cards: [1, 3, 5, 6, 9] }).wrong);
    assert.equal(go('stair', { cards: [1, 1, 3, 4, 5] }).status, 'stage');
    assert.ok(go('stair', { cards: [1, 3, 5, 6, 8] }).right);
    assert.equal(clue().watch, p.watch);
    assert.ok(go('clock', { t: p.watch }).wrong);
    assert.ok(go('clock', { t: TICKS - p.watch }).right);
    assert.ok(go('drawers', { order: [...SMILES].reverse() }).wrong);
    assert.ok(go('drawers', { order: SMILES }).right);
    for (const thing of ['cushion', 'cup']) assert.ok(go('sash', { thing }).wrong);
    assert.ok(go('sash', { thing: 'tin' }).right);
    const [a, b] = n % 2 ? ['pullout', 'serve'] : ['serve', 'pullout'];
    assert.ok(!go(a).right); assert.ok(go(b).right);
    assert.equal(g.done, 2 ** rules.puzzles - 1);
  }
});

test('moves of the wrong shape are refused', () => {
  const at = (k) => play(2 ** k - 1).go;
  for (const dir of ['x', 'toString', null]) assert.equal(at(6)('strike', { dir }).status, 'stage');
  for (const a of [{ spot: 'ear', thing: 'jar' }, { spot: 'body', thing: 'cat' }, { spot: 'body' }]) assert.equal(at(7)('shade', a).status, 'stage');
  assert.equal(at(8)('dance', { steps: ['n'] }).status, 'stage');
  assert.equal(at(10)('measure', { by: 'constructor' }).status, 'stage');
  for (const cards of [null, [1, 3], [1, 2, 3, 4, 5]]) assert.equal(at(11)('stair', { cards }).status, 'stage');
  assert.equal(at(12)('clock', { t: 144 }).status, 'stage');
  assert.equal(at(13)('drawers', { order: ['door'] }).status, 'stage');
});

test('the server file has the same board, things and orders', () => {
  const list = (a) => 'in (' + a.map((x) => `'${x}'`).join(', ') + ')';
  assert.ok(sql.includes(list(BOARD.stones.map((q) => q.join()))));
  assert.ok(sql.includes(`x + dx = ${BOARD.gate} then return null`) && sql.includes(`'[${BOARD.start.join(', ')}]'::jsonb`));
  for (const a of [SPOTS, THINGS, ACCUSED, Object.keys(RULERS), CARDS, Object.keys(UNDER)]) assert.ok(sql.includes(list(a)), String(a));
  assert.ok(sql.includes(`'${JSON.stringify(SMILES).replace(/,/g, ', ')}'::jsonb`));
  assert.equal(new Set(DRAWERS).size, 8);
});
