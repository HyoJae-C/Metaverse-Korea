import test from 'node:test';
import assert from 'node:assert/strict';
import { makePuzzle, cluesFor, check, act, roleOf, ready, crossed, guardX, waveNow, NEED, LOCKS, JEWEL, WEIGHTS, GRID, TOP, START, GOAL, WAVE_MS, SWAP_MS, WINCH_COUNT, winchBeams, rules } from '../src/core/escape-jewel-rules.js';

// A seeded random, so a failure can be replayed.
const seeded = (s) => () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
const MOVES = { l: [-1, 0, 0], r: [1, 0, 0], u: [0, -1, 0], d: [0, 1, 0], down: [0, 0, -1], up: [0, 0, 1] };
const key = (w) => `${w.x},${w.z},${w.h}`;
// The shortest way from `from` to over the case, past the low beams (null: none).
function route(low, from = START) {
  const seen = new Map([[key(from), null]]), queue = [from];
  while (queue.length) {
    const w = queue.shift();
    for (const [d, [dx, dz, dh]] of Object.entries(MOVES)) {
      const v = { x: w.x + dx, z: w.z + dz, h: w.h + dh };
      if (v.x < 0 || v.x >= GRID || v.z < 0 || v.z >= GRID || v.h < 0 || v.h > TOP || seen.has(key(v)) || crossed(low, v.x, v.z, v.h)) continue;
      seen.set(key(v), [w, d]);
      if (v.x === GOAL.x && v.z === GOAL.z && v.h === GOAL.h) { const path = []; for (let c = v; seen.get(key(c)); c = seen.get(key(c))[0]) path.unshift(seen.get(key(c))[1]); return path; }
      queue.push(v);
    }
  }
  return null;
}
const weights = (sum) => { for (let m = 0; m < 64; m++) { const s = WEIGHTS.filter((_, i) => (m >> i) & 1); if (s.reduce((a, b) => a + b, 0) === sum) return s; } return null; };

// A whole game by a tiger (member 0) and a magpie (member 1), each using only its own clues. n 1: one player, both sides.
function play(p, n = 2) {
  let done = 0, extra = {}, now = 1_000_000, lost = 0;
  const T = 0, M = n > 1 ? 1 : 0;
  const keep = (j) => { assert.ok(j && !j.status, JSON.stringify(j)); if (j.extra) extra = j.extra; done |= j.set_done || 0; lost += j.penalty_ms || 0; return j; };
  const doing = (me, what, arg) => keep(act(p, { done, extra, me, n, now: (now += 500), away: [] }, what, arg));
  const see = (me) => cluesFor(p, done, me, n, { extra, now });
  const lock = (k, a) => { assert.ok(ready(done, k), 'lock ' + k + ' is not due'); const j = check(p, k, a, { extra }); assert.ok(j.right, 'lock ' + k); if (j.extra) extra = j.extra; done |= 1 << k; };
  if (n > 1) { assert.equal(see(T).role, 'none'); doing(T, 'role'); assert.equal(act(p, { done, extra, me: M, n, now, away: [] }, 'role').status, 'stage'); }
  let t = see(T), m = see(M);
  lock(0, t.roster.map((g) => m.book[g]).join(''));
  assert.ok(see(T).items.includes('card'));
  doing(T, 'find', { what: 'spray' });
  doing(M, 'term', { cmd: 'light off' });
  assert.equal(doing(T, 'caught').right, true, 'dark: not caught');
  doing(T, 'sneak');
  t = see(T); m = see(M);
  let i = 0; const code = m.masked.replace(/X/g, () => t.sticker[i++]);
  doing(T, 'wire', { order: m.wires });
  if (n > 1) { assert.equal(done & 4, 0); assert.equal(doing(M, 'term', { cmd: `hack cam${m.cam} ${code}` }).out, 'granted'); }
  assert.ok(done & 4);
  if (n > 1) { assert.equal(doing(T, 'card').why, 'red'); doing(M, 'term', { cmd: 'lift call 1' }); doing(T, 'card'); assert.equal(doing(M, 'term', { cmd: 'lift go 2' }).out, 'lift2'); } else doing(T, 'card');
  assert.ok(done & 8);
  doing(T, 'find', { what: 'rope' });
  t = see(T); m = see(M);
  lock(4, t.cells.map((c) => m.arrows[c]).join(''));
  t = see(T); m = see(M);
  doing(T, 'weigh', { set: weights(m.cat[t.no - 1]) });
  doing(T, 'smoke');
  t = see(T); m = see(M);
  assert.equal(t.beams.length, 6); assert.equal(m.map.length, 6);
  doing(T, 'laser', { set: t.beams.filter((b) => b.h === TOP).map((b) => m.map.find((x) => x.line === b.line).sw) });
  assert.ok(done & 64);
  t = see(T);
  assert.equal(t.beams.length, 3, 'the top beams are off');
  doing(T, 'hook');
  { // the torch: only the beams near the tiger show their height on the magpies' plan
    assert.ok(see(M).map.every((x) => x.h == null), 'no heights before the torch');
    assert.equal(act(p, { done, extra, me: M, n, now, away: [] }, 'shine').status, n > 1 ? 'stage' : undefined, 'the torch is the tiger\'s');
    doing(T, 'shine');
    const w = see(T).w, lit = see(M).map.filter((x) => x.h != null);
    for (const x of see(M).map) assert.equal(x.h != null, Math.abs(+x.line[1] - (x.line[0] === 'r' ? w.z : w.x)) <= 1, `beam ${x.line} from ${w.x},${w.z}`);
    for (const x of lit) assert.equal(x.h, p.beams.find((b) => b.line === x.line).h);
  }
  for (const d of route(t.beams)) doing(M, 'winch', { d });
  assert.ok(done & 128, 'over the case');
  m = see(M);
  if (n > 1) { const [a, b] = waveNow({ wave: m.wave.list }, { t7: m.wave.t7 }, now); assert.equal(doing(M, 'wave', { a, b }).calm, true); }
  doing(T, 'cut', { score: 90 });
  assert.ok(done & 256);
  m = see(M);
  if (n > 1) assert.equal(doing(M, 'term', { cmd: 'call ' + m.phone }).out, 'ring'); else now = Math.ceil(now / 20000) * 20000 + 1000; // (alone the guard is away the first ten seconds of every twenty)
  doing(T, 'grab'); doing(T, 'pouch');
  assert.ok(see(T).items.includes('gem'));
  assert.equal(act(p, { done, extra, me: T, n, now, away: [] }, 'board').status, 'stage', 'no van before the shutter');
  { const j = doing(T, 'scroll'); assert.equal(j.ends_ms, 300000, 'the alarm: five minutes'); assert.ok(see(M).alarm > 0); }
  assert.ok(done & 512);
  t = see(T); m = see(M);
  assert.equal(t.marks.length, 4); assert.equal(m.gcode.length, 8);
  assert.equal(act(p, { done, extra, me: T, n, now, away: [] }, 'crank').status, 'stage', 'no crank while the lock holds');
  if (n > 1) assert.equal(doing(M, 'term', { cmd: 'shutter open ' + t.marks.map((g) => m.gcode[g]).join('') }).out, 'shutter');
  else doing(T, 'term', { cmd: 'shutter open ' + t.marks.map((g) => m.gcode[g]).join('') });
  assert.equal(see(T).unlocked, true); assert.equal(see(T).marks, undefined);
  assert.ok(!(done & 1024), 'unlocked is not open');
  doing(T, 'crank');
  assert.ok(done & 1024, 'wound up');
  assert.equal(act(p, { done, extra, me: T, n, now, away: [] }, 'board').status ?? 'ok', 'ok');
  if (n > 1) assert.equal(act(p, { done, extra, me: M, n, now, away: [] }, 'board').status, 'stage', 'a magpie cannot be the one who gets out');
  assert.notEqual(done, (1 << 12) - 1, 'the shutter is not the end');
  doing(T, 'board');
  return { done, lost };
}

test('jewel: a tiger and a magpie, each with only its own half, get out (and so does one left alone)', () => {
  for (let s = 1; s <= 300; s++) {
    assert.equal(play(makePuzzle(seeded(s)), 2).done, (1 << JEWEL.puzzles) - 1, `seed ${s}`);
    assert.equal(play(makePuzzle(seeded(s)), 1).done, (1 << JEWEL.puzzles) - 1, `seed ${s} alone`);
  }
  assert.equal(play(makePuzzle(seeded(3)), 3).lost, 0);
  assert.equal(rules.minTeam, 2);
  assert.deepEqual(rules.need, NEED);
  assert.deepEqual(rules.locks, LOCKS);
});

test('jewel: neither side is shown the other\'s half', () => {
  for (let s = 1; s <= 100; s++) {
    const p = makePuzzle(seeded(s)), extra = { tiger: 0, smoke: true, w: { ...START }, t7: 0 };
    for (const done of [0, 1, 3, 15, 31, 127, 255, 511]) {
      const t = cluesFor(p, done, 0, 2, { extra, now: 5000 }), m = cluesFor(p, done, 1, 2, { extra, now: 5000 });
      for (const k of ['book', 'wires', 'cam', 'masked', 'arrows', 'cat', 'map', 'wave', 'phone', 'gcode']) assert.equal(t[k], undefined, `tiger sees ${k} at ${done}`);
      for (const k of ['roster', 'sticker', 'cells', 'no', 'beams', 'marks']) assert.equal(m[k], undefined, `magpie sees ${k} at ${done}`);
      if (m.map) assert.ok(m.map.every((b) => !('h' in b)), 'the magpie\'s map has no heights');
      assert.ok(!JSON.stringify([t, m]).includes(p.code), 'nobody is shown the whole code');
    }
  }
});

test('jewel: who is the tiger', () => {
  assert.equal(roleOf({}, 0, 1), 'both');
  assert.equal(roleOf({}, 0, 2), 'none');
  assert.equal(roleOf({ tiger: 1 }, 1, 3), 'tiger');
  assert.equal(roleOf({ tiger: 1 }, 0, 3), 'magpie');
  assert.equal(roleOf({ tiger: 1 }, 0, 2, [1]), 'none', 'the tiger left: the mask is free');
  const p = makePuzzle(seeded(1));
  assert.equal(act(p, { done: 0, extra: { tiger: 1 }, me: 0, n: 2, now: 0, away: [1] }, 'role').extra.tiger, 0);
  assert.equal(cluesFor(p, 0, 0, 2, { extra: { tiger: 1 }, away: [1] }).gone, true);
});

test('jewel: every layout of low beams has a way down, and the beams are six lines with six switches', () => {
  for (let i = 0; i < WINCH_COUNT; i++) for (const mirror of [false, true]) assert.ok(route(winchBeams(i, mirror)), `layout ${i}`);
  for (let s = 1; s <= 300; s++) {
    const p = makePuzzle(seeded(s));
    assert.equal(new Set(p.beams.map((b) => b.line)).size, 6);
    assert.deepEqual([...p.beams.map((b) => b.sw)].sort(), [0, 1, 2, 3, 4, 5]);
    assert.equal(p.high.length, 3);
    assert.ok(!crossed(p.beams.filter((b) => b.h !== TOP), START.x, START.z, START.h) && !crossed(p.beams.filter((b) => b.h !== TOP), GOAL.x, GOAL.z, GOAL.h));
    assert.ok(weights(p.cat[p.no - 1]), 'the stone can be weighed');
    assert.ok(new Set(p.cells.map((c) => p.arrows[c])).size >= 2);
    assert.match(p.shut, /^\d{4}$/);
    assert.equal(new Set(p.gcode).size, 8); assert.equal(new Set(p.marks).size, 4);
    assert.equal(p.ans[10], null);
  }
});

test('jewel: what goes wrong costs what the room says', () => {
  const p = makePuzzle(seeded(7));
  const g = (done, extra, me = 0, now = 100000) => ({ done, extra: { tiger: 0, ...extra }, me, n: 2, now, away: [] });
  assert.equal(act(p, g(1, {}), 'caught').penalty_ms, 30000);
  assert.equal(act(p, g(1, { dark: 100001 }), 'caught').penalty_ms, undefined);
  assert.equal(act(p, g(1, {}, 1), 'sneak').status, 'stage', 'a magpie cannot walk in');
  assert.equal(act(p, g(1, {}, 0), 'term', { cmd: 'light off' }).status, 'role', 'the tiger cannot type');
  // the terminal: denied locks the keyboard, the third in a row is traced
  let j = act(p, g(3, { wired: true }, 1), 'term', { cmd: 'hack cam1 00000000x' });
  assert.equal(j.out, 'denied'); assert.equal(j.penalty_ms, 0);
  assert.equal(act(p, g(3, j.extra, 1, 100500), 'term', { cmd: `hack cam${p.cam} ${p.code}` }).out, 'locked');
  assert.equal(act(p, g(3, j.extra, 1, 111000), 'term', { cmd: `hack cam${p.cam} ${p.code}` }).out, 'granted');
  assert.equal(act(p, g(3, { wired: true, bad: 2 }, 1), 'term', { cmd: 'lift call 7' }).penalty_ms, 30000);
  assert.equal(act(p, g(3, {}, 1), 'term', { cmd: `hack cam${p.cam} ${p.code}` }).out, 'link');
  assert.equal(act(p, g(3, {}, 1), 'term', { cmd: 'make coffee' }).out, 'unknown');
  assert.equal(act(p, g(1, { darks: 3 }, 1), 'term', { cmd: 'light off' }).out, 'none');
  // the rope into a beam: back to the top, 30 s
  const low = p.beams.filter((b) => b.h !== TOP);
  let hit = null;
  for (let x = 0; x < GRID && !hit; x++) for (let z = 0; z < GRID && !hit; z++) for (let h = 1; h <= TOP && !hit; h++) if (!crossed(low, x, z, h) && crossed(low, x, z, h - 1)) hit = { x, z, h };
  j = act(p, g(127, { w: hit }, 1), 'winch', { d: 'down' });
  assert.equal(j.why, 'beam'); assert.equal(j.penalty_ms, 30000); assert.deepEqual(j.extra.w, START);
  assert.equal(act(p, g(127, { w: { ...START } }, 1), 'winch', { d: 'up' }).why, 'edge');
  assert.equal(act(p, g(127, { w: { ...START } }, 0), 'winch', { d: 'down' }).status, 'stage', 'the tiger cannot work the winch');
  // the glass and the swap
  assert.equal(act(p, g(255, { t7: 0, wave: [9, 9] }), 'cut', { score: 99 }).why, 'shake');
  const wv = waveNow(p, { t7: 0 }, 100000);
  assert.equal(act(p, g(255, { t7: 0, wave: wv }), 'cut', { score: 50 }).why, 'rough');
  assert.equal(act(p, g(255, { t7: 0, wave: wv }, 0, 100000 + WAVE_MS), 'cut', { score: 99 }).why === 'shake', String(waveNow(p, { t7: 0 }, 100000 + WAVE_MS)) !== String(wv), 'the wave moves on');
  assert.equal(act(p, g(511, { items: ['pouch'], grab: 100000 - SWAP_MS - 1, lure: 200000 }), 'pouch').why, 'late');
  assert.equal(act(p, g(511, { items: ['pouch'], grab: 99000 }), 'pouch').why, 'seen');
  assert.deepEqual(act(p, g(511, { items: ['card', 'pouch'], grab: 99000, lure: 200000 }), 'pouch').extra.items, ['card', 'gem']);
  assert.equal(act(p, g(511, {}), 'scroll').status, 'stage');
  assert.equal(act(p, g(0, {}), 'sig', { v: 'a:u' }).extra.sig.v, 'a:u');
  assert.equal(act(p, g(0, {}), 'sig', { v: 'hello there' }).status, 'bad');
  assert.equal(act(p, g(0, {}), 'nosuch'), null);
  assert.ok(Math.abs(guardX(0) + 8.5) < 1e-9 && Math.abs(guardX(8000) - 8.5) < 1e-9, 'the guard walks the corridor end to end');
});

test('jewel: the room\'s words are there in every language, with the same blanks', async () => {
  const en = (await import('../src/i18n/escape/jewel/en.js')).default;
  const blanks = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
  for (const lang of ['ko', 'ja', 'zh', 'es', 'fr', 'id', 'th', 'vi', 'pt', 'ar']) {
    const d = (await import(`../src/i18n/escape/jewel/${lang}.js`)).default;
    assert.deepEqual(Object.keys(d).sort(), Object.keys(en).sort(), lang);
    for (const k of Object.keys(en)) assert.equal(blanks(d[k]), blanks(en[k]), `${lang} ${k}`);
  }
  for (let k = 0; k < JEWEL.puzzles; k++) assert.ok(en[`escape.jewel.puz.${k}`] && en[`escape.jewel.hint.how.${k}`]);
});
