// The Myeongdong escape room's rules (core/escape-study-rules.js): every
// team's answers can be read one way only; the fifteen steps can be done to
// the end, in the order their needs allow, and never out of it; a team plays
// it just as one player does; and the offline game in the frame
// (LocalRoomEscape) plays it through.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rules, makePuzzle, act, cluesFor, check, NEED, PUZZLES, PAGES, KEYS, CRATE, CREASES, ALLEY, PINS, LEVELS, SPOTS, ROWS, COLS } from '../src/core/escape-study-rules.js';
import { LocalRoomEscape, readyIn } from '../src/core/escape-rules.js';

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

test('every team gets answers with one way to read them', () => {
  for (let t = 0; t < 2000; t++) {
    const p = makePuzzle(rnd);
    assert.ok(p.odd[0] < ROWS && p.odd[1] < COLS);
    assert.equal(new Set(p.pins).size, PINS.length);
    assert.equal(new Set(p.kept).size, 3);
    assert.deepEqual([...p.kept].sort((a, b) => ALLEY.indexOf(a) - ALLEY.indexOf(b)), p.kept, 'kept in the alley\'s order');
    assert.equal(new Set(p.cols).size, 3);
    assert.ok(p.hour >= 1 && p.hour <= 12);
    assert.equal(new Set(p.keys).size, 4);
    assert.equal(p.ans[8].length, 4);
    assert.equal(new Set(p.marks).size, CREASES + 1);
    assert.notEqual(p.fold2[0], p.fold2[1]);
    assert.ok(p.fold2[0] < p.fold2[1]);
    assert.notDeepEqual(p.pages, PAGES, 'the pages start out of order');
    assert.ok(p.level >= 1 && p.level <= LEVELS - 2 && p.spot < SPOTS);
    assert.ok(CRATE.includes(p.crate));
    assert.ok(p.turns.some((x) => x), 'the sheets start turned');
    // The clues start away from the answers.
    const c = cluesFor(p, (1 << PUZZLES) - 1, 0, 1, {});
    assert.notEqual(c.clock, p.hour);
    assert.notEqual(c.wreck, p.spot);
    assert.notEqual(c.tank, p.level);
  }
});

test('the rules fit the frame', () => {
  assert.equal(NEED.length, PUZZLES);
  assert.equal(rules.puzzles, 15);
  assert.deepEqual(rules.locks, [8]);
  assert.ok(rules.mins === 50 && rules.fire === 4);
  // Every step can be reached: doing whatever is ready ends with all done.
  let done = 0;
  for (let i = 0; i < PUZZLES; i++) { const k = [...Array(PUZZLES).keys()].find((x) => readyIn(NEED, done, x)); assert.notEqual(k, undefined); done |= 1 << k; }
  assert.equal(done, (1 << PUZZLES) - 1);
  // After the bookmark at least two things are open, until the last few.
  assert.ok([4, 9].every((k) => readyIn(NEED, 3, k)) && readyIn(NEED, 3, 2));
});

// The moves that finish each step, in a way a player could.
function solve(p, go, k) {
  const ok = (r) => { assert.ok(r && !r.status && !r.wrong, `step ${k}: ${JSON.stringify(r)}`); return r; };
  switch (k) {
    case 0: return ok(go('pull', { row: p.odd[0], col: p.odd[1] }));
    case 1: { ok(go('globe', { at: p.pins.indexOf(p.pin) * 2, press: true })); return ok(go('bookmark')); }
    case 2: return ok(go('spines', { order: p.cols }));
    case 3: { ok(go('wind')); ok(go('clock', { h: p.hour })); return ok(go('studio')); }
    case 4: return ok(go('fold', { i: p.crease }));
    case 5: { ok(go('dig')); return ok(go('box')); }
    case 6: { ok(go('branch')); ok(go('pages', { order: PAGES })); return ok(go('bridge')); }
    case 7: return ok(go('shelves', { h: p.shelves, set: true }));
    case 8: return null; // (the lock)
    case 9: { ok(go('tank', { level: p.level, spot: p.spot })); return ok(go('wreck')); }
    case 10: { ok(go('mini', { i: p.mini })); return ok(go('postbox')); }
    case 11: { ok(go('fold2', { folds: [p.fold2[1], p.fold2[0]] })); return ok(go('tunnel')); }
    case 12: return ok(go('crate', { book: p.crate }));
    case 13: return ok(go('sheets', { turns: [0, 0, 0], set: true }));
    case 14: return ok(go('draw'));
    default: return null;
  }
}
const ORDER = [0, 1, 9, 4, 2, 3, 5, 6, 10, 7, 8, 11, 12, 13, 14];

for (const n of [1, 3]) {
  test(`${n === 1 ? 'alone' : 'a team of three'}: from the bookcase to the back door`, () => {
    for (let t = 0; t < 200; t++) {
      const p = makePuzzle(rnd);
      const g = { done: 0, extra: {}, me: 0, n, now: 1000 };
      const go = (w, a) => {
        g.me = (g.me + 1) % n; // (whoever is nearest does it)
        const r = act(p, g, w, a);
        if (r?.status && r.status !== 'ok') return r;
        if (r.extra) g.extra = r.extra;
        g.done |= r.set_done || 0;
        return r;
      };
      for (const k of ORDER) {
        assert.ok(readyIn(NEED, g.done, k), `step ${k} is open when its turn comes`);
        if (k === 8) { assert.ok(check(p, 8, p.ans[8])); assert.ok(!check(p, 8, '0000') || p.ans[8] === '0000'); g.done |= 256; } else solve(p, go, k);
        assert.ok((g.done >> k) & 1, `step ${k} done`);
      }
      assert.equal(g.done, (1 << PUZZLES) - 1);
    }
  });
}

test('nothing opens early, and a wrong try costs a short wait only', () => {
  const p = makePuzzle(rnd);
  const g = { done: 0, extra: {}, me: 0, n: 1, now: 0 };
  for (const [w, a] of [['globe', { at: 0, press: true }], ['bookmark'], ['spines', { order: p.cols }], ['studio'], ['fold', { i: p.crease }], ['box'], ['bridge'], ['shelves', { h: p.shelves, set: true }], ['wreck'], ['mini', { i: p.mini }], ['tunnel'], ['crate', { book: p.crate }], ['sheets', { turns: [0, 0, 0], set: true }], ['draw']]) {
    assert.equal(act(p, g, w, a)?.status, 'stage', w);
  }
  const bad = act(p, g, 'pull', { row: (p.odd[0] + 1) % ROWS, col: p.odd[1] });
  assert.ok(bad.wrong && bad.lock_ms === 3000 && !bad.penalty_ms);
  assert.equal(act(p, g, 'nonsense'), null);
  // The studio stays shut at any hour but its own; the wreck at any water but the stain's.
  g.done = 1 | 2 | 4; g.extra = { unlocked: true, wound: true, clock: (p.hour % 12) + 1 };
  assert.ok(act(p, g, 'studio').shut);
  g.extra = { unlocked: true, tank: p.level, wreck: (p.spot + 1) % SPOTS };
  assert.ok(act(p, g, 'wreck').sea);
  // The bridge needs the pages in the day's order.
  g.done = (1 << 6) - 1; g.extra = { branch: true };
  assert.ok(act(p, g, 'bridge').order);
});

test('the clues come as they are reached, the same for everyone', () => {
  const p = makePuzzle(rnd);
  const c0 = cluesFor(p, 0, 0, 1, {});
  assert.ok(c0.odd && c0.pin === undefined && c0.kept === undefined && c0.order === undefined);
  assert.deepEqual(cluesFor(p, 3, 0, 3, {}), { ...cluesFor(p, 3, 2, 3, {}) });
  assert.equal(cluesFor(p, 15, 0, 1, {}).gap, p.crate, 'the crate comes after the first four');
  assert.equal(cluesFor(p, 7, 0, 1, {}).gap, undefined);
  assert.deepEqual(cluesFor(p, 15, 0, 1, {}).order, p.keys);
  for (const k of p.keys) assert.ok(KEYS.includes(k));
});

test('the offline game plays it through', async () => {
  const wallet = { coins: 20000, take(n) { this.coins -= n; } };
  let now = 1000;
  const game = new LocalRoomEscape(wallet, rules, { now: () => now, rnd });
  await game.open('study');
  assert.ok((await game.begin('op', 'local', 'note')).run);
  assert.equal(wallet.coins, 12000);
  const p = game.run.puz;
  for (const k of ORDER) {
    if (k === 8) {
      assert.equal((await game.tryLock('local', 8, 'zzzz')).right, false);
      now += 20000;
      assert.equal((await game.tryLock('local', 8, p.ans[8])).right, true);
    } else {
      const steps = { 1: [['globe', { at: p.pins.indexOf(p.pin) * 2, press: true }], ['bookmark']], 3: [['wind'], ['clock', { h: p.hour }], ['studio']], 5: [['dig'], ['box']], 6: [['branch'], ['pages', { order: PAGES }], ['bridge']], 9: [['tank', { level: p.level, spot: p.spot }], ['wreck']], 10: [['mini', { i: p.mini }], ['postbox']], 11: [['fold2', { folds: p.fold2 }], ['tunnel']] }[k]
        || [[{ 0: 'pull', 2: 'spines', 4: 'fold', 7: 'shelves', 12: 'crate', 13: 'sheets', 14: 'draw' }[k], { 0: { row: p.odd[0], col: p.odd[1] }, 2: { order: p.cols }, 4: { i: p.crease }, 7: { h: p.shelves, set: true }, 12: { book: p.crate }, 13: { turns: [0, 0, 0], set: true }, 14: {} }[k]]];
      for (const [w, a] of steps) { const r = await game.act('local', w, a); assert.ok(!r.error, `${w}: ${JSON.stringify(r)}`); }
    }
  }
  const s = await game.state();
  assert.equal(s.run.state, 'clear');
  assert.equal(s.run.result.stars, 3);
});

test('the room\'s words come with it: every thing, puzzle and hint in every language', async () => {
  const STRINGS = {};
  for (const l of ['en', 'ko', 'ja', 'zh', 'es', 'fr', 'id', 'th', 'vi', 'pt', 'ar']) STRINGS[l] = (await import(`../src/i18n/escape/study/${l}.js`)).default;
  const { ESCAPE_ROOMS } = await import('../src/core/escape-rules.js');
  const got = await (await ESCAPE_ROOMS.study.load()).strings('zht');
  assert.deepEqual(Object.keys(got).sort(), ['en', 'zh'], 'only English and the language in use come down');
  const { STUDY_LAYOUT } = await import('../src/core/escape-study.js');
  const en = Object.keys(STRINGS.en);
  const need = [...STUDY_LAYOUT.props.map((q) => 'escape.study.prop.' + q.id), 'escape.study.brief', 'escape.study.story',
    ...Array.from({ length: PUZZLES }, (_, k) => ['escape.study.puz.' + k, 'escape.study.hint.how.' + k]).flat()];
  for (const k of need) assert.ok(STRINGS.en[k], k);
  for (const [lang, s] of Object.entries(STRINGS)) {
    for (const k of en) assert.ok(s[k], `${k} in ${lang}`);
    assert.equal(Object.keys(s).length, en.length, `no stray keys in ${lang}`);
  }
  const { STRINGS: ALL } = await import('../src/i18n/strings.js');
  for (const l of Object.keys(STRINGS)) assert.ok(ALL[l]['escape.study.title'], `the title stays in the ${l} language file`);
  assert.equal(Object.keys(ALL.en).filter((k) => k.startsWith('escape.study.')).length, 1, 'only the title in the first download');
});
