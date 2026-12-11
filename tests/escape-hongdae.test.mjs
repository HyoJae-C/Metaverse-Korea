import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LocalRoomEscape } from '../src/core/escape-rules.js';
import { rules, makePuzzle, cluesFor, act, lightsFor, PASS, MONITORS } from '../src/core/escape-hongdae-rules.js';

const seeded = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const ALL = 1023;

test('the Hongdae room: every answer can be worked out from what the clues show', () => {
  for (let s = 1; s <= 300; s++) {
    const p = makePuzzle(seeded(s));
    const c = cluesFor(p, ALL, 0, 1);
    // The poster: the only one with the polaroids' three corners, and no two corners are enough.
    const [color, icon, border] = c.corners;
    const fit = c.posters.filter((q) => q.color === color && q.icon === icon && q.border === border);
    assert.equal(fit.length, 1);
    assert.equal(p.ans[0], fit[0].date);
    assert.match(p.ans[0], /^\d{4}$/);
    for (const [x, y] of [['color', 'icon'], ['color', 'border'], ['icon', 'border']]) assert.ok(c.posters.filter((q) => q[x] === fit[0][x] && q[y] === fit[0][y]).length >= 2);
    assert.equal(new Set(c.posters.map((q) => q.date)).size, 6);
    assert.deepEqual(p.ans[1], c.melody);
    assert.equal(c.first, c.melody[0]);
    assert.deepEqual(p.ans[2], c.tapes);
    assert.ok(c.tapes.every((v) => v >= 1 && v <= 10));
    assert.deepEqual(p.ans[3], c.want.map((i) => c.patch[i]).sort((a, b) => a - b));
    const order = [...c.songs].sort((a, b) => (c.slowFirst ? a.bpm - b.bpm : b.bpm - a.bpm)).map((x) => x.icon);
    assert.deepEqual(p.ans[4], order);
    assert.equal(new Set(c.songs.map((x) => x.bpm)).size, 6);
    assert.equal(p.ans[5], c.pass.map((i) => c.digits[i]).join(''));
    assert.deepEqual(p.ans[6], c.back ? [...c.beat].reverse() : c.beat);
    assert.deepEqual(p.ans[7], [0, 1, 2, 3].map((j) => c.colors[c.plot[3 - j]]));
    assert.deepEqual(p.ans[7], lightsFor(c.plot, c.colors));
    assert.ok(c.colors.filter((m) => [3, 5, 6, 7].includes(m)).length >= 2, 'at least two colours are mixed');
    assert.equal(new Set(c.colors).size, 4);
    assert.ok(c.howl >= 0 && c.howl < MONITORS);
    assert.deepEqual([...new Set(c.encore)].sort(), [0, 1, 2, 3], 'every part plays in the encore');
  }
});

test('the Hongdae room: a team sees its own pieces; whoever wears the walkman hears it but cannot play', () => {
  const p = makePuzzle(seeded(7));
  const a = cluesFor(p, 1, 0, 2), b = cluesFor(p, 1, 1, 2);
  assert.equal(a.corners.filter((x) => x != null).length + b.corners.filter((x) => x != null).length, 3);
  assert.equal(a.melody, null, 'no one wears the walkman yet');
  const g = { done: 1, extra: {}, me: 0, n: 2, now: 0 };
  assert.equal(act(p, { ...g, done: 0 }, 'take', { item: 'walkman' }).status, 'stage');
  const took = act(p, g, 'take', { item: 'walkman' });
  assert.deepEqual(took.extra.hold, { walkman: 0 });
  assert.deepEqual(cluesFor(p, 1, 0, 2, { extra: took.extra }).melody, p.melody);
  assert.equal(cluesFor(p, 1, 1, 2, { extra: took.extra }).melody, null);
  assert.equal(act(p, { ...g, extra: took.extra }, 'keys', { notes: p.melody }).why, 'held');
  assert.equal(act(p, { ...g, extra: took.extra, me: 1 }, 'keys', { notes: p.melody }).set_done, 2);
  assert.equal(act(p, { ...g, extra: took.extra, me: 1 }, 'keys', { notes: [1, 1, 1, 1, 1] }).wrong, true);
  // The in-ear: its wearer hears the beat but not the stick's arrow.
  const e = act(p, { ...g, done: 63 }, 'take', { item: 'iem' }).extra;
  assert.deepEqual(cluesFor(p, 63, 0, 2, { extra: e }).beat, p.beat);
  assert.equal(cluesFor(p, 63, 0, 2, { extra: e }).back, null);
  assert.equal(cluesFor(p, 63, 1, 2, { extra: e }).back, p.back);
  // Someone who left: everyone sees their pieces.
  assert.deepEqual(cluesFor(p, 1, 0, 2, { away: [1] }).corners.filter((x) => x != null).length, 3);
});

test('the Hongdae room: the last chord takes two members together, or one player at all four places', () => {
  const p = makePuzzle(seeded(3));
  const done = 511, extra = { enc: p.encore.length };
  const g = { done, extra, me: 0, n: 3, now: 1000 };
  assert.equal(act(p, { ...g, extra: {} }, 'chord', { part: 0 }).status, 'stage', 'the score comes first');
  let j = act(p, g, 'chord', { part: 0 });
  assert.equal(j.open, false);
  assert.equal(act(p, { ...g, extra: j.extra, now: 1500 }, 'chord', { part: 1 }).open, false, 'the same member twice');
  assert.equal(act(p, { ...g, extra: j.extra, me: 2, now: 3000 }, 'chord', { part: 1 }).open, false, 'too late');
  assert.equal(act(p, { ...g, extra: j.extra, me: 2, now: 2200 }, 'chord', { part: 1 }).set_done, 512);
  let e = extra;
  for (const [i, part] of [0, 1, 2, 3].entries()) {
    j = act(p, { done, extra: e, me: 0, n: 1, now: 1000 + i * 2000 }, 'chord', { part });
    e = j.extra;
  }
  assert.equal(j.open, true);
  // The score: a wrong hit starts it again.
  const s = act(p, { done, extra: {}, me: 0, n: 1, now: 0 }, 'hit', { part: (p.encore[0] + 1) % 4 });
  assert.deepEqual([s.miss, s.enc], [true, 0]);
});

test('the Hongdae room: played through alone, offline', async () => {
  let now = 1e6;
  const wallet = { coins: 9000, take(n) { this.coins -= n; return n; } };
  const k = new LocalRoomEscape(wallet, rules, { now: () => now, rnd: seeded(11) });
  await k.open('hongdae');
  await k.begin('op', 'local');
  assert.equal(wallet.coins, 4000);
  let c = (await k.state()).run.clue;
  assert.deepEqual((await k.state()).run.lens, [4, null, null, null, null, 4, null, null, null, null]);
  const pick = c.posters.find((q) => q.color === c.corners[0] && q.icon === c.corners[1] && q.border === c.corners[2]);
  assert.equal((await k.tryLock('local', 0, pick.date)).right, true);
  c = (await k.state()).run.clue;
  assert.deepEqual(c.melody, k.run.puz.melody, 'alone, the walkman is heard without putting it on');
  assert.equal((await k.act('local', 'keys', { notes: c.melody })).done, 3);
  c = (await k.state()).run.clue;
  await k.act('local', 'amp', { v: c.tapes });
  await k.act('local', 'faders', { up: c.want.map((i) => c.patch[i]) });
  await k.act('local', 'cues', { order: [...c.songs].sort((a, b) => (c.slowFirst ? a.bpm - b.bpm : b.bpm - a.bpm)).map((x) => x.icon) });
  c = (await k.state()).run.clue;
  assert.ok(c.digits.every((d) => d != null));
  assert.equal(PASS.length, 4);
  assert.equal((await k.tryLock('local', 5, c.pass.map((i) => c.digits[i]).join(''))).right, true);
  c = (await k.state()).run.clue;
  await k.act('local', 'drums', { hits: c.back ? [...c.beat].reverse() : c.beat });
  await k.act('local', 'lights', { rgb: lightsFor(c.plot, c.colors) });
  assert.equal((await k.act('local', 'mute', { i: (c.howl + 1) % 6 })).wrong, true);
  now += 1500;
  await k.act('local', 'mute', { i: c.howl });
  c = (await k.state()).run.clue;
  for (const part of c.encore) await k.act('local', 'hit', { part });
  for (const part of [0, 1, 2, 3]) { now += 1000; await k.act('local', 'chord', { part }); }
  const v = (await k.state()).run;
  assert.equal(v.state, 'clear');
  assert.equal(v.done, 1023);
});
