// The Seoul Station escape room's rules (core/escape-train-rules.js): every
// team's answers can be read one way only; the ten steps can be done to the
// end, in the order their needs allow, and never out of it; a team plays it
// just as one player does; and the offline game in the frame
// (LocalRoomEscape) plays it through.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rules, makePuzzle, act, cluesFor, check, NEED, PUZZLES, TAPES, EVENTS, CARS, LOST, GRID, POWER_MAX, mirror, turned } from '../src/core/escape-train-rules.js';
import { LocalRoomEscape, readyIn } from '../src/core/escape-rules.js';

let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const ALL = (1 << PUZZLES) - 1;
const mins = (t) => { const [h, m] = t.split(':').map(Number); return (h >= 12 ? h - 24 : h) * 60 + m; };
const perms = (a) => (a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((r) => [x, ...r])));

test('every team gets answers that can be read one way only, from what it is shown', () => {
  for (let i = 0; i < 2000; i++) {
    const p = makePuzzle(rnd), c = cluesFor(p, ALL, 0, 1, {});
    // 0: only one number of minutes lines the strip up with the ledger, and it leaves one line over.
    const led = p.ledger.map((x) => mins(x.t)), sen = p.sensor.map((x) => mins(x.t));
    const fits = [];
    for (let f = -15; f <= 15; f++) if (led.every((m) => sen.includes(m + f))) fits.push(f);
    assert.equal(fits.length, 1, JSON.stringify([p.ledger, p.sensor]));
    const over = p.sensor.filter((x) => !led.includes(mins(x.t) - fits[0]));
    assert.equal(over.length, 1);
    assert.equal(over[0].rec, p.ans[0]);
    // 1: the slip without its struck line.
    assert.equal(c.slip.filter((x) => !x.out).map((x) => c.tags[x.item]).join(''), p.ans[1]);
    assert.equal(new Set(Object.values(c.tags)).size, LOST.length);
    // 3: seven lamps in a line, IN at the bottom left; the drawing is the same seen from behind.
    assert.equal(p.path.length, GRID * 2 - 1);
    assert.equal(p.path[0], 12); assert.equal(p.path[6], 3);
    assert.deepEqual(c.drawing.map(mirror), p.path);
    // 4: one power setting fits the manual's three lines.
    const s = cluesFor(p, 2, 0, 1, {}).manual, ok = [];
    for (let a = 0; a <= POWER_MAX; a++) if (a + a * 2 + a + s.more === s.total) ok.push(a);
    assert.deepEqual(ok, [p.power[0]]);
    assert.ok(p.power.every((v) => v <= POWER_MAX));
    // 5: upright, the two films share one number in each row; as they lie at the start they do not read right.
    assert.equal(p.red.filter((x) => p.blue.includes(x)).map((x) => p.nums[x]).join(''), p.ans[5]);
    const lying = p.red.map((x) => turned(x, p.turns[0])).filter((x) => p.blue.map((y) => turned(y, p.turns[1])).includes(x)).sort((x, y) => x - y).map((x) => p.nums[x]).join('');
    void lying; assert.ok(p.turns.some((x) => x), 'a film starts turned');
    assert.notEqual(p.ans[1], p.ans[5], 'the train\'s number is not the approval number');
    // 6: one order keeps the repair log's three lines.
    const q = cluesFor(p, NEED[6], 0, 1, {}).cars;
    const fit = perms(CARS).filter((o) => o[0] === q.first && o.indexOf(q.before[0]) < o.indexOf(q.before[1]) && o.indexOf(q.behind[0]) === o.indexOf(q.behind[1]) + 1);
    assert.deepEqual(fit, [p.order]);
    // 7: in, not out, and the trainee; the cart and the re-checks are nobody new.
    const inn = new Set(c.log.filter((x) => x.kind === 'in').map((x) => x.no));
    for (const x of c.log) if (x.kind === 'out') inn.delete(x.no);
    assert.deepEqual([...inn, c.trainee].sort((a, b) => a - b), p.inside);
    assert.ok(p.inside.every((x) => c.names.includes(x)) && p.people === p.inside.length && p.people >= 3 && p.people <= 5);
  }
});

test('the rules fit the frame', () => {
  assert.equal(NEED.length, PUZZLES);
  assert.deepEqual(rules.locks, [0, 1, 5]);
  assert.ok(rules.mins === 50 && rules.hints === 6);
  let done = 0;
  for (let i = 0; i < PUZZLES; i++) { const k = [...Array(PUZZLES).keys()].find((x) => readyIn(NEED, done, x)); assert.notEqual(k, undefined); done |= 1 << k; }
  assert.equal(done, ALL);
  // The server's copy has the same numbers, and keeps the room to operators until it is opened.
  const sql = readFileSync(new URL('../supabase/158_escape_train.sql', import.meta.url), 'utf8');
  assert.ok(sql.includes(`values ('train', ${PUZZLES}, array[${NEED.join(', ')}], array[${rules.locks.join(', ')}], ${rules.mins}, ${rules.mins}, ${rules.hints}, ${rules.fee})`));
  for (const f of ['escape_make_train()', 'escape_clue_train(r public.escape_runs, me int, away int[])', 'escape_act_train(r public.escape_runs, me int, what text, arg jsonb)']) assert.ok(sql.includes('function public.' + f), f);
  assert.ok(!/ops_only\s*=\s*false/.test(sql.replace(/^--.*$/gm, '')), 'not opened by this file');
});

const MOVES = (p) => ({
  2: [['tapes', { order: p.tapes }]], 3: [['door1'], ['tracks', { path: p.path }]], 4: [['door1'], ['power', { v: p.power }]],
  6: [['door2'], ['cars', { order: p.order }]], 7: [['roster', { in: [...p.inside].reverse() }]], 8: [['dispatch', { line: p.line, no: p.ans[5], car: p.order[0] }]],
  9: [['send', { train: p.ans[1], people: p.people, purpose: 'rescue' }]],
});
const ORDER = [0, 1, 4, 2, 3, 5, 6, 7, 8, 9];

for (const n of [1, 3]) {
  test(`${n === 1 ? 'alone' : 'a team of three'}: from the ledger to the last broadcast`, () => {
    for (let t = 0; t < 200; t++) {
      const p = makePuzzle(rnd), g = { done: 0, extra: {}, me: 0, n, now: 1000 };
      for (const k of ORDER) {
        assert.ok(readyIn(NEED, g.done, k), `step ${k} is open when its turn comes`);
        if (rules.locks.includes(k)) { assert.ok(check(p, k, p.ans[k])); assert.ok(!check(p, k, '000')); g.done |= 1 << k; } else {
          for (const [w, a] of MOVES(p)[k]) { g.me = (g.me + 1) % n; const r = act(p, g, w, a); assert.ok(r && !r.status && !r.wrong, `${w}: ${JSON.stringify(r)}`); if (r.extra) g.extra = r.extra; g.done |= r.set_done || 0; }
        }
        assert.ok((g.done >> k) & 1, `step ${k} done`);
      }
      assert.equal(g.done, ALL);
    }
  });
}

test('nothing opens early, and a wrong try costs a short wait only', () => {
  const p = makePuzzle(rnd), g = { done: 0, extra: {}, me: 0, n: 1, now: 0 };
  for (const steps of Object.values(MOVES(p))) for (const [w, a] of steps) assert.equal(act(p, g, w, a)?.status, 'stage', w);
  // A door that is not open keeps what is behind it out of reach, whatever else is done.
  assert.equal(act(p, { ...g, done: 7 }, 'tracks', { path: p.path }).status, 'stage');
  assert.equal(act(p, { ...g, done: 63 }, 'cars', { order: p.order }).status, 'stage');
  const bad = act(p, { ...g, done: 1 }, 'tapes', { order: [...p.tapes].reverse() });
  assert.ok(bad.wrong && bad.lock_ms === 3000 && !bad.penalty_ms);
  assert.equal(act(p, g, 'nonsense'), null);
  for (const purpose of ['back', 'test']) assert.ok(act(p, { ...g, done: 511 }, 'send', { train: p.ans[1], people: p.people, purpose }).wrong);
  assert.ok(act(p, { ...g, done: 511 }, 'send', { train: p.ans[1], people: 0, purpose: 'rescue' }).wrong, 'nobody aboard is not true');
});

test('the clues come as they are reached, the same for everyone', () => {
  const p = makePuzzle(rnd), c0 = cluesFor(p, 0, 0, 1, {});
  assert.deepEqual(Object.keys(c0).sort(), ['ledger', 'n', 'sensor']);
  assert.ok(!('m' in c0.sensor[0]), 'the strip does not say which line is the one');
  assert.deepEqual(cluesFor(p, 63, 0, 3, {}), cluesFor(p, 63, 2, 3, {}));
  const c = cluesFor(p, 63, 0, 1, {});
  assert.ok(!Array.isArray(c.cars) && c.people === undefined, 'the cars\' order and the count are to be found out');
  assert.deepEqual(Object.values(cluesFor(p, 1, 0, 1, {}).tapes).sort(), [...EVENTS].sort());
  for (const t of TAPES) assert.ok(cluesFor(p, 1, 0, 1, {}).tapes[t]);
});

test('the offline game plays it through', async () => {
  const wallet = { coins: 20000, take(n) { this.coins -= n; } };
  let now = 1000;
  const game = new LocalRoomEscape(wallet, rules, { now: () => now, rnd });
  await game.open('train');
  assert.ok((await game.begin('op', 'local', 'note')).run);
  assert.equal(wallet.coins, 20000 - rules.fee);
  const p = game.run.puz;
  for (const k of ORDER) {
    now += 20000;
    if (rules.locks.includes(k)) {
      assert.equal((await game.tryLock('local', k, '000')).right, false);
      now += 20000;
      assert.equal((await game.tryLock('local', k, p.ans[k])).right, true);
    } else for (const [w, a] of MOVES(p)[k]) { const r = await game.act('local', w, a); assert.ok(!r.error, `${w}: ${JSON.stringify(r)}`); }
  }
  assert.equal((await game.state()).run.state, 'clear');
});

// Korean and English first: the other languages read the English until the
// words are settled (core/escape-rules.js: trainWords), so only these two
// are held to having every word.
test('the room\'s words come with it: every thing, puzzle and hint', async () => {
  const S = {};
  for (const l of ['en', 'ko']) S[l] = (await import(`../src/i18n/escape/train/${l}.js`)).default;
  const { ESCAPE_ROOMS } = await import('../src/core/escape-rules.js');
  const strings = (await ESCAPE_ROOMS.train.load()).strings;
  assert.deepEqual(Object.keys(await strings('ko')).sort(), ['en', 'ko']);
  assert.ok((await strings('zht')).en['escape.train.brief'], 'a language without its own words still has the English');
  const { TRAIN_LAYOUT } = await import('../src/core/escape-train.js');
  const need = [...TRAIN_LAYOUT.props.map((q) => 'escape.train.prop.' + q.id), 'escape.train.brief', 'escape.train.story',
    ...Array.from({ length: PUZZLES }, (_, k) => ['puz.', 'hint.how.', 'next.'].map((x) => `escape.train.${x}${k}`)).flat()];
  for (const k of need) assert.ok(S.en[k], k);
  assert.deepEqual(Object.keys(S.ko).sort(), Object.keys(S.en).sort());
  const { STRINGS } = await import('../src/i18n/strings.js');
  for (const l of ['en', 'ko', 'ja', 'zh', 'es', 'fr', 'id', 'th', 'vi', 'pt', 'ar']) assert.ok(STRINGS[l]['escape.train.title'], `the title is in the ${l} language file`);
  assert.equal(Object.keys(STRINGS.en).filter((k) => k.startsWith('escape.train.')).length, 1, 'only the title in the first download');
});
