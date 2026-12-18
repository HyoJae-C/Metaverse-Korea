import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/core/escape-shaman-rules.js';

const seeded = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const ALL = (1 << R.PUZZLES) - 1;

test('shaman: every answer can be worked out from what one player is shown', () => {
  for (let s = 1; s <= 300; s++) {
    const p = R.makePuzzle(seeded(s));
    const c = R.cluesFor(p, ALL, 0, 1, { extra: { found: [...p.charmHide, ...p.moved], used: { wardrobe: true, altar: true, inner: true, hwa: true, bok: true } } });
    // 0: the calendar notes → last digits.
    assert.equal(p.ans[0], c.notes.map((x) => R.nthDate(c.calendar.start, x.wd, x.nth)).join(''));
    for (const x of c.notes) assert.ok(R.nthDate(c.calendar.start, x.wd, x.nth) <= 28);
    // 1: the sticks are the animals' places, rat = 1.
    assert.deepEqual(p.ans[1], c.clients.map((x) => R.ANIMALS.indexOf(R.ANIMALS[x.animal]) + 1));
    assert.equal(new Set(p.ans[1]).size, 3);
    // 2: the charm's numbers.
    assert.equal(p.ans[2], c.charm.digits.join(''));
    assert.equal(c.charm.pieces, 6);
    // 3: each colour to its direction's wall, yellow in the middle.
    const dirOf = (slot) => (slot === 4 ? 'C' : R.wallDir(slot, c.shrine.north));
    R.FIVE.forEach((f, i) => {
      assert.equal(dirOf(p.ans[3][i]), f.dir);
      assert.ok(R.GENERALS[f.dir].includes(f.hanja));
    });
    assert.equal(new Set(p.ans[3]).size, 5);
    // 5: month, day, the period's first hour.
    const sl = c.slip;
    assert.equal(p.ans[5], String(sl.month).padStart(2, '0') + String(sl.day).padStart(2, '0') + String(R.SI_START[sl.si]).padStart(2, '0'));
    assert.equal(sl.year[0] % 2, sl.year[1] % 2, 'a real year of the sixty');
    // 6: the fan.
    assert.deepEqual(p.ans[6], c.fan);
    // 8: the name from its Hanja, set from the tiles.
    const name = R.NAMES.find((x) => x.hanja.join('') === c.diary.pages.slice(0, 2).join(''));
    assert.equal(p.ans[8], name.name);
    const need = [...p.ans[8]].flatMap(R.jamo);
    const left = [...c.diary.tiles];
    for (const j of need) { const i = left.indexOf(j); assert.ok(i >= 0); left.splice(i, 1); }
    // 9: from the weekday's element, round the cycle.
    assert.ok(c.born.day >= 2 && c.born.day <= 6);
    const from = R.FIVE.findIndex((f) => f.element === R.DAYS[c.born.day]);
    assert.deepEqual(p.ans[9], [0, 1, 2, 3, 4].map((i) => R.FIVE[(from + i) % 5].color));
  }
});

test('shaman: alone, the whole room by its moves', async () => {
  const { LocalRoomEscape } = await import('../src/core/escape-rules.js');
  let now = 1e6;
  const wallet = { coins: 9000, take(n) { this.coins -= n; return n; } };
  const k = new LocalRoomEscape(wallet, R.rules, { now: () => now, rnd: seeded(9) });
  await k.open('shaman');
  await k.begin('op', 'local');
  const p = k.run.puz;
  const v = async () => (await k.state()).run;
  assert.deepEqual((await v()).lens.filter((x) => x != null).slice(1), [3, 6]);
  assert.equal((await v()).lens[0], p.ans[0].length);
  assert.equal((await k.tryLock('local', 0, p.ans[0])).right, true);
  assert.equal((await k.act('local', 'sticks', { pull: [p.ans[1][1], p.ans[1][0], p.ans[1][2]] })).right, false);
  assert.equal((await k.act('local', 'sticks', { pull: p.ans[1] })).right, true);
  for (const prop of p.charmHide) assert.equal((await k.act('local', 'search', { prop })).got, true);
  assert.equal((await v()).clue.charm.digits, null, 'the sixth piece is still in the wardrobe');
  assert.equal((await k.act('local', 'use', { what: 'inner' })).error, 'stage', 'the inner house has no key: its board');
  assert.equal((await k.act('local', 'use', { what: 'wardrobe' })).got, true);
  assert.deepEqual((await v()).clue.charm.digits, p.charm);
  now += 20000;
  assert.equal((await k.tryLock('local', 2, p.ans[2])).right, true);
  // A flag in the wrong slot: all fall.
  const wrongSlot = (p.ans[3][0] + 1) % 5;
  assert.equal((await k.act('local', 'flag', { i: 0, slot: wrongSlot })).fell, true);
  for (let i = 0; i < 5; i++) { now += 1000; await k.act('local', 'flag', { i, slot: p.ans[3][i] }); }
  assert.ok((await v()).done & 8, 'five flags, no clock');
  // Board 길 at the altar drawer: a wrong pair locks for 20 s, the right one gives the fan.
  assert.equal((await v()).clue.fan, null, 'the fan is in the drawer');
  assert.equal((await k.act('local', 'board', { board: 'hyung', cards: ['cup', 'cross'] })).error, 'stage', 'not before the bell');
  assert.equal((await k.act('local', 'board', { board: 'gil', cards: ['king', 'mouth'] })).right, false);
  assert.equal((await k.act('local', 'board', { board: 'gil', cards: ['scholar', 'mouth'] })).error, 'wait', 'locked for a while');
  now += R.BOARD_LOCK_MS;
  assert.equal((await k.act('local', 'board', { board: 'gil', cards: ['mouth', 'scholar'] })).got, true);
  assert.deepEqual((await v()).clue.fan, p.fan);
  for (const prop of p.moved) await k.act('local', 'search', { prop });
  assert.ok((await v()).done & 16);
  assert.equal((await k.tryLock('local', 5, p.ans[5])).right, true);
  assert.equal((await k.act('local', 'bell', { counts: p.fan })).right, true);
  assert.equal((await k.act('local', 'board', { board: 'hyung', cards: ['cross', 'cup'] })).got, true);
  assert.equal((await v()).clue.used.inner, true);
  assert.equal((await k.act('local', 'search', { prop: p.shoe })).key, 'diary');
  assert.equal((await k.act('local', 'name', { blocks: [...p.name].map(R.jamo) })).error, 'stage', 'the tablet is sealed by board 화');
  assert.equal((await k.act('local', 'board', { board: 'hwa', cards: ['pout', 'jesa'] })).got, true);
  assert.equal((await k.act('local', 'name', { blocks: [...p.name].map(R.jamo) })).right, true);
  assert.equal((await k.act('local', 'stand')).error, 'stage', 'not before the candles');
  assert.equal((await k.act('local', 'candles', { order: [...p.ans[9]].reverse() })).right, false);
  assert.equal((await k.act('local', 'candles', { order: p.ans[9] })).right, true);
  assert.equal((await k.act('local', 'stand')).error, 'stage', 'the paper is blank: board 복');
  assert.equal((await k.act('local', 'bok', { cells: R.BOK.cells.slice(1) })).right, false);
  now += R.BOARD_LOCK_MS;
  assert.equal((await k.act('local', 'bok', { cells: [...R.BOK.cells].reverse() })).got, true);
  const end = await k.act('local', 'stand');
  assert.equal(end.open, true);
  assert.equal((await v()).state, 'clear');
});

test('shaman: a team plays as one: the same clues for every member, no move needs two', () => {
  const p = R.makePuzzle(seeded(4));
  let extra = {};
  for (let i = 0; i < 5; i++) {
    const d = R.act(p, { done: 7, extra, me: i % 2, n: 3, now: 100 + i * 60000 }, 'flag', { i, slot: p.ans[3][i] });
    extra = d.extra;
    assert.equal(d.open, i === 4, 'stands when the fifth is in, however slow');
  }
  assert.equal(R.act(p, { done: 511, extra: { lit: true, used: { bok: true } }, me: 0, n: 3 }, 'stand').open, true, 'one on the circle is enough');
  const views = [1, 2, 3, 4].flatMap((n) => Array.from({ length: n }, (_, me) => R.cluesFor(p, ALL, me, n, { extra: { used: { altar: true } } })));
  for (const v of views) assert.deepEqual(v, views[0]);
  assert.ok(views[0].notes.every(Boolean) && views[0].shrine.generals && views[0].shrine.north != null && views[0].fan);
  assert.ok(views[0].diary.pages.every(Boolean) && views[0].born.lines.every((x) => x != null));
});

test('shaman: board 복 is 福 on the grid, the inked cells part of it', () => {
  const at = new Set(R.BOK.cells);
  assert.equal(at.size, R.BOK.cells.length);
  for (const c of [...R.BOK.cells, ...R.BOK.inked]) { const [x, y] = c.split(',').map(Number); assert.ok(x >= 0 && y >= 0 && x < R.BOK.w && y < R.BOK.h, c); }
  assert.ok(R.BOK.inked.every((c) => at.has(c)));
  // The side strokes have leeway up and down, the rest none.
  const move = (from, to) => R.BOK.cells.map((c) => (c === from[0] ? to[0] : c === from[1] ? to[1] : c));
  assert.ok(R.bokRight(R.BOK.cells));
  assert.ok(R.bokRight(move(['1,5', '1,6'], ['1,4', '1,5'])) && R.bokRight(move(['5,5', '5,6'], ['5,7', '5,8'])));
  assert.ok(!R.bokRight(move(['1,5', '1,6'], ['1,3', '1,4'])), 'not up against the long stroke');
  assert.ok(!R.bokRight(move(['1,5', '1,6'], ['1,8', '1,9'])) && !R.bokRight(move(['1,5', '1,6'], ['0,5', '0,6'])) && !R.bokRight(move(['1,5', '1,6'], ['1,4', '1,6'])));
  assert.ok(!R.bokRight([...R.BOK.cells, '1,8']) && !R.bokRight(R.BOK.cells.slice(1)) && !R.bokRight([...R.BOK.cells, '7,7']));
  assert.ok(R.bokOnStroke(['1,7', '1,8']) && !R.bokOnStroke(['7,7']));
  // The server's copy (supabase/156) holds the same fixed part.
  const sql156 = readFileSync(new URL('../supabase/156_escape_shaman_bok.sql', import.meta.url), 'utf8');
  const fixed = R.BOK.cells.filter((c) => !/^(1|5),[4-8]$/.test(c)).sort().join(';');
  assert.ok(sql156.includes(`'${fixed}'`));
});

test('shaman: each fortune board has one right pair of its sixteen cards', () => {
  for (const b of Object.values(R.BOARDS)) {
    assert.equal(b.cards.length, 16);
    assert.equal(new Set(b.cards).size, 16);
    assert.ok(b.ans.every((c) => b.cards.includes(c)));
  }
  const p = R.makePuzzle(seeded(3));
  assert.equal(R.act(p, { done: 15 }, 'board', { board: 'gil', cards: ['mouth'] }), null);
  assert.equal(R.act(p, { done: 15 }, 'board', { board: 'gil', cards: ['mouth', 'cup'] }), null, 'a card from the other board');
  assert.equal(R.act(p, { done: 15 }, 'board', { board: 'gil', cards: ['eye', 'mouth'] }).extra.boardUntil > 0, true);
});

test('shaman: nothing of a puzzle not reached is shown', () => {
  const p = R.makePuzzle(seeded(5));
  assert.deepEqual(Object.keys(R.cluesFor(p, 0, 0, 1)).sort(), ['calendar', 'charm', 'found', 'notes', 'used']);
  assert.equal(R.cluesFor(p, 0, 0, 1).charm.digits, null);
  // The charm's pieces can be found before the sticks are pulled (Yozi 2026-12-11).
  assert.equal(R.act(p, { done: 0, extra: {}, me: 0, n: 1, now: 0 }, 'search', { prop: p.charmHide[0] }).piece, 'charm');
  const mid = R.cluesFor(p, 1 | 2 | 4 | 8, 0, 1, { extra: { found: [p.moved[1]] } });
  assert.equal(mid.slip.month, p.slip.month);
  assert.equal(mid.slip.day, null);
  assert.equal(mid.diary, undefined);
  assert.equal(mid.born, undefined);
});

test('shaman: what each puzzle needs first', () => {
  const ready = (done, k) => !((done >> k) & 1) && (done & R.NEED[k]) === R.NEED[k];
  assert.ok(ready(0, 0) && !ready(0, 1));
  assert.ok(ready(15, 4) && ready(15, 6), 'after the flags: the dark and the fan, either first');
  assert.ok(!ready(15 | 64, 8) && ready(15 | 16 | 32 | 64 | 128, 8));
  assert.ok(ready(511, 9));
  assert.equal(R.NEED.length, R.PUZZLES);
});

test('shaman: jamo round trip', () => {
  for (const s of ['명', '월', '금', '옥', '수']) assert.equal(R.compose(R.jamo(s)), s);
  assert.deepEqual(R.jamo('명'), ['ㅁ', 'ㅕ', 'ㅇ']);
  assert.deepEqual(R.SI_START.slice(0, 2), [23, 1]);
  assert.equal(R.SI_START[6], 11);
});

test('shaman room: every thing to look into stands apart, and every puzzle prop is there', async () => {
  const { SHAMAN_LAYOUT: L } = await import('../src/core/escape-shaman.js');
  const ids = L.props.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of [...R.CHARM_PROPS, ...R.MOVE_PROPS, ...R.SHOE_SPOTS, 'fortuneTable', 'sticks', 'wardrobe', 'shrineDoor', 'compass', 'flags', 'generals', 'bell', 'chest', 'diary', 'tablet', 'altar', 'mirror', 'circle', 'gate']) assert.ok(ids.includes(id), id);
  for (let i = 0; i < L.props.length; i++) for (let j = i + 1; j < L.props.length; j++) {
    const a = L.props[i], c = L.props[j];
    assert.ok(Math.hypot(a.x - c.x, a.z - c.z) >= 1.05, `${a.id} and ${c.id} too close`);
  }
});

test('shaman room: from the street door, every thing is reached on foot', async () => {
  const ctx = new Proxy({}, { get: (o, k) => (k === 'measureText' ? () => ({ width: 100 }) : k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  globalThis.document ||= { createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => ctx }) };
  const { buildEscapeShaman, ROOM_ESCAPE_SHAMAN: RM, SHAMAN_LAYOUT: L } = await import('../src/core/escape-shaman.js');
  const { CollisionMap } = await import('../src/core/collision.js');
  const built = buildEscapeShaman({}, RM, { x: 0, z: RM.d / 2 - 0.9 });
  const map = new CollisionMap(built.colliders.filter((c) => !c.off));
  // Walked, not placed (Yozi 2026-12-11, in the Hongdae room: "the way is blocked"): every door as if open.
  const step = 0.1, ok = (x, z) => Math.abs(x) < RM.w / 2 - 0.35 && Math.abs(z) < RM.d / 2 - 0.35 && !map.blocked(x, z, 0.3);
  const seen = new Set(), key = (i, j) => i + ',' + j, todo = [];
  const i0 = 0, j0 = Math.round((RM.d / 2 - 1.2) / step);
  assert.ok(ok(0, RM.d / 2 - 1.2), 'the street door is free');
  seen.add(key(i0, j0)); todo.push([i0, j0]);
  while (todo.length) {
    const [i, j] = todo.pop();
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!seen.has(key(i + di, j + dj)) && ok((i + di) * step, (j + dj) * step)) { seen.add(key(i + di, j + dj)); todo.push([i + di, j + dj]); }
    }
  }
  const walked = (x, z) => seen.has(key(Math.round(x / step), Math.round(z / step)));
  for (const z of L.walls) assert.ok(walked(0, z - 0.6) && walked(0, z + 0.6), 'through the door at ' + z);
  for (const q of L.props) {
    let near = false;
    for (let a = 0; a < 24 && !near; a++) for (const r of [0.6, 0.9, 1.2, 1.5]) {
      const x = q.x + Math.cos(a * Math.PI / 12) * r, z = q.z + Math.sin(a * Math.PI / 12) * r;
      if (!walked(x, z)) continue;
      if (L.props.some((o) => o !== q && Math.hypot(x - o.x, z - o.z) < Math.hypot(x - q.x, z - q.z))) continue; // (the nearest thing is this one)
      near = true; break;
    }
    assert.ok(near, q.id + ' can be walked to');
  }
  assert.ok(walked(L.circle.x, L.circle.z), 'the circle');
  assert.ok(walked(L.desk.x - 2.4, L.desk.z), 'the desk');
});
