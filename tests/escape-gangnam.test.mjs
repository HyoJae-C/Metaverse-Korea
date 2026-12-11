import test from 'node:test';
import assert from 'node:assert/strict';
import { makePuzzle, cluesFor, check, act, traceLight, ready, NEED, GANGNAM, LOCKS, rules } from '../src/core/escape-gangnam-rules.js';

// A seeded random, so a failure can be replayed.
const seeded = (s) => () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);

// Plays a whole game alone through rules.act/check, as the frame would keep it.
function playAlone(p, { wrongPick = false } = {}) {
  let done = 0, extra = {}, now = 1000, lost = 0;
  const keep = (j) => { assert.ok(j && !j.status, JSON.stringify(j)); if (j.extra) extra = j.extra; done |= j.set_done || 0; lost += j.penalty_ms || 0; return j; };
  const doing = (what, arg) => keep(act(p, { done, extra, me: 0, n: 1, now: (now += 1000) }, what, arg));
  const lock = (k) => { assert.ok(check(p, k, p.ans[k]).right); done |= 1 << k; };
  lock(0);
  doing('dial', { spot: 0, value: Number(p.ans[1].slice(0, 2)) });
  doing('dial', { spot: 1, value: Number(p.ans[1].slice(2)) });
  doing('strips', { order: p.ans[2].split('') });
  p.board.mirrors.forEach((m, i) => { if (!m.fixed && (extra.turns || p.board.start)[i] !== p.board.solution[i] && !(done & 8)) doing('turn', { i }); });
  assert.ok(done & 8, 'the light got through');
  lock(4); lock(5);
  doing('handle', { spot: 0 }); doing('handle', { spot: 1 });
  if (wrongPick) assert.equal(doing('pick', { shape: p.paintings.find((x) => !x.real).shape }).wrong, true);
  doing('pick', { shape: p.ans[6] });
  doing('use', { item: 'painting', target: 'uv' });
  doing('cards', { order: p.ans[8].split('') });
  lock(9);
  doing('pack');
  doing('lift', { spot: 0 }); doing('lift', { spot: 1 });
  for (let i = 0; i < 3; i++) doing('strike');
  return { done, lost };
}

test('gangnam: every game can be played to the end alone', () => {
  for (let s = 1; s <= 300; s++) {
    const p = makePuzzle(seeded(s));
    assert.equal(playAlone(p).done, (1 << GANGNAM.puzzles) - 1, `seed ${s}`);
    for (const k of LOCKS) assert.equal(check(p, k, 'x').right, false);
  }
  assert.equal(playAlone(makePuzzle(seeded(5)), { wrongPick: true }).lost, 60000);
});

test('gangnam: in a team, the presses must be two people within 3 s', () => {
  const p = makePuzzle(seeded(9));
  const g = (me, now, extra = {}) => ({ done: 63, extra, me, n: 2, now });
  let j = act(p, g(0, 1000), 'handle', { spot: 0 });
  assert.equal(act(p, g(0, 1500, j.extra), 'handle', { spot: 1 }).open, false, 'one person cannot pull both');
  assert.equal(act(p, g(1, 5000, j.extra), 'handle', { spot: 1 }).open, false, 'too late');
  assert.equal(act(p, g(1, 2500, j.extra), 'handle', { spot: 1 }).open, true);
  assert.equal(act(p, g(0, 1000), 'pick', { shape: p.ans[6] }).status, 'stage', 'the rack is shut');
  assert.equal(act(p, { done: 0, extra: {}, me: 0, n: 1, now: 0 }, 'turn', { i: 0 }).status, 'stage');
  assert.equal(act(p, g(0, 0), 'nosuch'), null);
});

test('gangnam: the mirrors start wrong, and the answer lights the sensor through red', () => {
  for (let s = 1; s <= 300; s++) {
    const { board } = makePuzzle(seeded(s));
    assert.equal(traceLight(board, board.start).hit, false, `seed ${s}`);
    const end = traceLight(board, board.solution);
    assert.ok(end.hit && end.red, `seed ${s}`);
    assert.equal(board.mirrors.filter((m) => !m.fixed).length >= 4, true);
  }
});

test('gangnam: it takes all three tells to find the real painting', () => {
  const tells = ['detail', 'size', 'sketch'];
  for (let s = 1; s <= 300; s++) {
    const p = makePuzzle(seeded(s));
    const real = p.paintings.find((x) => x.real);
    const fit = (x, t) => (t === 'sketch' ? x.sketch : x[t] === real[t]);
    assert.equal(p.paintings.filter((x) => tells.every((t) => fit(x, t))).length, 1);
    for (const skip of tells) {
      const left = p.paintings.filter((x) => tells.filter((t) => t !== skip).every((t) => fit(x, t)));
      assert.ok(left.length >= 2, `seed ${s}: without ${skip} only ${left.length}`);
    }
  }
});

test('gangnam: one badge fits both the lanyard and the time', () => {
  for (let s = 1; s <= 300; s++) {
    const p = makePuzzle(seeded(s));
    const fits = p.badges.filter((b) => b.color === p.cctv.color && b.in <= p.cctv.at && p.cctv.at <= b.out);
    assert.equal(fits.length, 1);
    assert.equal(String(fits[0].paddle), p.ans[5]);
  }
});

test('gangnam: lot estimates differ, and the ★ crate is the real one', () => {
  for (let s = 1; s <= 200; s++) {
    const p = makePuzzle(seeded(s));
    assert.equal(new Set(p.cards.map((c) => c.won)).size, 5);
    const crate = p.crates.find((c) => c.lot === p.star);
    assert.equal(`${crate.temp}${p.hum}`, p.ans[1]);
    assert.notEqual(p.crates[0].temp, p.crates[1].temp);
    assert.deepEqual(crate.size, p.paintings.find((x) => x.real).size);
  }
});

test('gangnam: a wrong real painting costs time, more in a team, and is not taken twice', () => {
  const p = makePuzzle(seeded(7));
  const wrong = p.paintings.find((x) => !x.real).shape;
  const open = { rackOpen: true };
  const j = act(p, { done: 63, extra: open, me: 0, n: 1, now: 0 }, 'pick', { shape: wrong });
  assert.equal(j.penalty_ms, 60000);
  assert.equal(j.lock_ms, 10000);
  assert.equal(act(p, { done: 63, extra: open, me: 0, n: 3, now: 0 }, 'pick', { shape: wrong }).penalty_ms, 120000);
  assert.equal(act(p, { done: 63, extra: j.extra, me: 0, n: 1, now: 0 }, 'pick', { shape: wrong }).status, 'bad');
  assert.equal(rules.mins, 30);
  assert.equal(rules.minsSolo, 35);
});

test('gangnam: the strips chain edge to edge, white margins at both ends', () => {
  for (let s = 1; s <= 100; s++) {
    const p = makePuzzle(seeded(s));
    const by = Object.fromEntries(p.strips.map((x) => [x.id, x]));
    const order = p.ans[2].split('').map((id) => by[id]);
    assert.equal(order[0].l, 'white');
    assert.equal(order.at(-1).r, 'white');
    for (let i = 1; i < 6; i++) assert.equal(order[i - 1].r, order[i].l);
    assert.equal(new Set(p.strips.map((x) => x.l)).size, 6, 'only one strip starts at the margin');
  }
});

test('gangnam: clues are dealt in a team and all mine alone', () => {
  const p = makePuzzle(seeded(3));
  const alone = cluesFor(p, 0, 0, 1);
  assert.ok(alone.notes.every((x) => x));
  assert.ok(alone.crates && alone.star && alone.hum);
  const all = (1 << 11) - 1;
  const team = [0, 1, 2].map((me) => cluesFor(p, all, me, 3));
  for (let i = 0; i < 4; i++) assert.equal(team.filter((c) => c.notes[i]).length, 1);
  assert.equal(team.filter((c) => c.photo.value != null).length, 1);
  assert.equal(team.filter((c) => c.photo.size != null).length, 1);
  // Never the answer itself: no 'real' flag, no forger, no solution.
  const text = JSON.stringify(team);
  assert.ok(!text.includes('"real"') && !text.includes('forger') && !text.includes('solution'));
  // The order of the puzzles.
  assert.equal(ready(0, 6), false);
  assert.equal(ready(NEED[6], 6), true);
});

test('gangnam room: every thing to look into stands in its room, and has a free spot to stand where it is the nearest', async () => {
  const ctx = new Proxy({}, { get: (o, k) => (k === 'measureText' ? () => ({ width: 100 }) : k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  globalThis.document ||= { createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => ctx }) };
  const { buildEscapeGangnam, ROOM_ESCAPE_GANGNAM: R, GANGNAM_LAYOUT: L, ZONES } = await import('../src/core/escape-gangnam.js');
  const { CollisionMap } = await import('../src/core/collision.js');
  const built = buildEscapeGangnam({}, R, { x: 0, z: R.d / 2 - 0.9 });
  const map = new CollisionMap(built.colliders.filter((c) => !c.off));
  const zoneOf = (x, z) => Object.keys(ZONES).find((k) => { const [x1, x2, z1, z2] = ZONES[k]; return x > x1 && x < x2 && z > z1 && z < z2; });
  const ids = L.props.map((q) => q.id);
  assert.equal(new Set(ids).size, ids.length, 'no id twice');
  for (const id of ['crate1', 'crate2', 'badges', 'catalog', 'desk', 'paintings', 'trash', 'carecard', 'dial-temp', 'dial-hum', 'terminal', 'grid', 'racks', 'cctv', 'easel', 'cabinet', 'lightbox', 'uv', 'monitor', 'curator-note', 'lectern', 'lotboard', 'safe', 'crate', 'easel-stage', 'lift', 'cart']) assert.ok(ids.includes(id), id);
  assert.ok(L.props.length >= 53);
  for (const q of L.props) {
    let free = false;
    for (let a = 0; a < 24 && !free; a++) for (const r of [0.6, 0.9, 1.2, 1.5]) {
      const x = q.x + Math.cos(a * Math.PI / 12) * r, z = q.z + Math.sin(a * Math.PI / 12) * r;
      const zq = zoneOf(q.x, q.z) || zoneOf(q.x + Math.sign(-q.x) * 0.3, q.z) || zoneOf(q.x, q.z - Math.sign(q.z) * 0.3);
      if (zoneOf(x, z) !== zq && !(q.id.startsWith('dial') || q.id === 'terminal')) continue;
      if (map.blocked(x, z, 0.3)) continue;
      if (L.props.some((o) => o !== q && Math.hypot(x - o.x, z - o.z) < Math.hypot(x - q.x, z - q.z))) continue;
      free = true; break;
    }
    assert.ok(free, q.id + ' can be reached');
  }
  // With the doors open, a walk from the street door gets to every room.
  const step = 0.1, seen = new Set(), todo = [[0, R.d / 2 - 1.2]];
  const k = (x, z) => `${Math.round(x / step)},${Math.round(z / step)}`;
  seen.add(k(...todo[0]));
  while (todo.length) {
    const [x, z] = todo.pop();
    for (const [dx, dz] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
      const nx = x + dx, nz = z + dz;
      if (Math.abs(nx) > R.w / 2 - 0.3 || Math.abs(nz) > R.d / 2 - 0.3 || seen.has(k(nx, nz)) || map.blocked(nx, nz, 0.3)) continue;
      seen.add(k(nx, nz)); todo.push([nx, nz]);
    }
  }
  // Walked, not placed (Yozi 2026-12-11, in the Hongdae room: "the way is blocked"):
  // every thing to look into is within reach of a spot walked to from the street door.
  const walked = (x, z) => seen.has(k(x, z));
  for (const q of L.props) {
    let near = false;
    for (let a = 0; a < 24 && !near; a++) for (const r of [0.6, 0.9, 1.2, 1.5]) { const x = q.x + Math.cos(a * Math.PI / 12) * r, z = q.z + Math.sin(a * Math.PI / 12) * r; if (walked(x, z) && zoneOf(x, z) === zoneOf(q.x, q.z)) { near = true; break; } }
    assert.ok(near, q.id + ' can be walked to');
  }
  for (const d of Object.values(L.doors)) assert.ok(walked(d.x, d.z) || walked(d.x + step, d.z) || walked(d.x, d.z + step), 'through the door at ' + d.x + ', ' + d.z);
  const rooms = new Set([...seen].map((s) => s.split(',').map((v) => v * step)).map(([x, z]) => zoneOf(x, z)));
  for (const name of Object.keys(ZONES)) assert.ok(rooms.has(name), name + ' can be walked to');
  // Every door within 6 m of the hall's middle (one player alone does not spend the clock walking).
  for (const d of [L.doors.vault, L.doors.lab, L.doors.stage]) assert.ok(Math.hypot(d.x, d.z - 1) <= 8.1);
});

test('the room brings its own words, in every language, for every thing to look into', async () => {
  const { LANGS, strings } = await import('../src/i18n/escape/gangnam.js');
  const STRINGS = {};
  for (const l of LANGS) Object.assign(STRINGS, await strings(l));
  assert.deepEqual(Object.keys(await strings('zht')).sort(), ['en', 'zh'], 'Traditional Chinese: the Simplified words');
  assert.deepEqual(Object.keys(await strings('hi')), ['en'], 'any other language: English');
  const { GANGNAM_LAYOUT } = await import('../src/core/escape-gangnam.js');
  const { EN } = await import('../src/i18n/en.js');
  const langs = ['en', 'ko', 'ja', 'zh', 'id', 'fr', 'vi', 'th', 'pt', 'ar', 'es'];
  assert.deepEqual(Object.keys(STRINGS).sort(), [...langs].sort());
  const keys = Object.keys(STRINGS.en);
  for (const l of langs) assert.deepEqual(Object.keys(STRINGS[l]), keys, l);
  for (const q of GANGNAM_LAYOUT.props) assert.ok(STRINGS.en['escape.gangnam.prop.' + q.id], q.id);
  for (const k of ['intro.name', 'intro.line', 'story', 'puz.10', 'hint.how.10', 'item.painting', 'ui.together', 'done.10']) assert.ok(STRINGS.en['escape.gangnam.' + k], k);
  assert.ok(GANGNAM_LAYOUT.props.some((q) => q.id === 'board'), 'the record board in the lobby');
  assert.ok(EN['escape.gangnam.title'] && !EN['escape.gangnam.story'], 'only the title is in the first download');
});
