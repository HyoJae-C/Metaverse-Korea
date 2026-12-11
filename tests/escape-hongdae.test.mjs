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

test('the Hongdae room: every thing to investigate has its words, and a free spot to stand', async () => {
  const ctx = new Proxy({}, { get: (o, k) => (k === 'measureText' ? () => ({ width: 100 }) : k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  const elStub = () => ({ width: 0, height: 0, style: {}, getContext: () => ctx });
  globalThis.document ||= { createElement: elStub };
  const { buildEscapeHongdae, ROOM_ESCAPE_HONGDAE: R, HONGDAE_LAYOUT: L } = await import('../src/core/escape-hongdae.js');
  const { CollisionMap } = await import('../src/core/collision.js');
  const { STRINGS } = await import('../src/i18n/strings.js');
  const { LANGS, strings } = await import('../src/i18n/escape/hongdae.js');
  const PACK = Object.fromEntries(await Promise.all(Object.entries(LANGS).map(async ([l, f]) => [l, (await f()).default])));
  assert.deepEqual(Object.keys(await strings('ko')).sort(), ['en', 'ko'], 'only the language in use and English');
  assert.deepEqual(Object.keys(await strings('zht')).sort(), ['en', 'zh'], 'traditional Chinese: made from zh');
  const built = buildEscapeHongdae({}, R, { x: 0, z: R.d / 2 - 0.9 });
  const map = new CollisionMap(built.colliders.filter((c) => !c.off));
  const zone = (z) => L.walls.filter((w) => z < w).length;
  for (const id of ['posters', 'mirror', 'lockers', 'walkman', 'xylo', 'warmkeys', 'amp', 'tape0', 'tape1', 'tape2', 'tape3', 'patch', 'mixer', 'cueboard', 'records', 'console', 'drumpad', 'stagedoor', 'iem', 'stickbag', 'drums', 'plot', 'lightboard', 'keys', 'guitar', 'mic', 'curtain']) assert.ok(L.props.some((q) => q.id === id), id);
  for (let i = 0; i < MONITORS; i++) assert.ok(L.props.some((q) => q.id === 'mon' + i));
  assert.equal(new Set(L.props.map((q) => q.id)).size, L.props.length, 'no prop twice');
  // The room's words come with the room; only its title is in the first download.
  assert.deepEqual(Object.keys(PACK).sort(), Object.keys(STRINGS).sort());
  for (const lang of Object.keys(STRINGS)) {
    const w = PACK[lang];
    assert.ok(STRINGS[lang]['escape.hongdae.title'], `${lang}: title`);
    assert.deepEqual(Object.keys(STRINGS[lang]).filter((k) => k.startsWith('escape.hongdae.')), ['escape.hongdae.title'], `${lang}: the rest comes with the room`);
    assert.deepEqual(Object.keys(w).sort(), Object.keys(PACK.en).sort(), `${lang}: every word`);
    for (const q of L.props) assert.ok(w['escape.hongdae.prop.' + q.id], `${lang}: ${q.id} has words`);
    for (const k of ['intro.name', 'intro.line', 'story']) assert.ok(w['escape.hongdae.' + k], `${lang}: ${k}`);
    for (let k = 0; k < 10; k++) assert.ok(w['escape.hongdae.puz.' + k] && w['escape.hongdae.hint.how.' + k] && w['escape.hongdae.got.' + k], `${lang}: puzzle ${k}`);
    assert.ok(w['escape.hongdae.worn'].includes('{name}'), `${lang}: the name in "has it on"`);
  }
  for (const q of L.props) {
    let free = false;
    for (let a = 0; a < 24 && !free; a++) for (const r of [0.6, 0.9, 1.2, 1.5]) {
      const x = q.x + Math.cos(a * Math.PI / 12) * r, z = q.z + Math.sin(a * Math.PI / 12) * r;
      if (Math.abs(x) > R.w / 2 - 0.4 || Math.abs(z) > R.d / 2 - 0.4) continue;
      if (zone(z) !== zone(q.z)) continue; // (not through a wall)
      if (map.blocked(x, z, 0.3)) continue;
      if (L.props.some((o) => o !== q && Math.hypot(x - o.x, z - o.z) < Math.hypot(x - q.x, z - q.z))) continue;
      free = true; break;
    }
    assert.ok(free, q.id + ' can be reached');
  }
  // Walked, not placed (Yozi 2026-12-11: "the way is blocked, I can't get in"):
  // from just inside each door, every thing is reached on foot.
  const step = 0.1, ok = (x, z) => Math.abs(x) < R.w / 2 - 0.35 && Math.abs(z) < R.d / 2 - 0.35 && !map.blocked(x, z, 0.3);
  const seen = new Set(), key = (i, j) => i + ',' + j, todo = [];
  const start = (x, z) => { const i = Math.round(x / step), j = Math.round(z / step); if (ok(x, z) && !seen.has(key(i, j))) { seen.add(key(i, j)); todo.push([i, j]); } };
  start(0, R.d / 2 - 1.2); // (from the street door, through every door, as if all were open)
  while (todo.length) {
    const [i, j] = todo.pop();
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = (i + di) * step, z = (j + dj) * step;
      if (!seen.has(key(i + di, j + dj)) && ok(x, z)) { seen.add(key(i + di, j + dj)); todo.push([i + di, j + dj]); }
    }
  }
  const walked = (x, z) => seen.has(key(Math.round(x / step), Math.round(z / step)));
  for (const z of L.walls) assert.ok(walked(0, z - 0.6) && walked(0, z + 0.6), 'through the door at ' + z);
  for (const q of L.props) {
    let near = false;
    for (let a = 0; a < 24 && !near; a++) for (const r of [0.6, 0.9, 1.2, 1.5]) if (walked(q.x + Math.cos(a * Math.PI / 12) * r, q.z + Math.sin(a * Math.PI / 12) * r)) { near = true; break; }
    assert.ok(near, q.id + ' can be walked to');
  }
  for (const [i, p] of L.parts.entries()) assert.ok(walked(p.x, p.z + 0.9) || walked(p.x + 0.9, p.z) || walked(p.x - 0.9, p.z) || walked(p.x, p.z - 0.9), 'encore place ' + i);
});
