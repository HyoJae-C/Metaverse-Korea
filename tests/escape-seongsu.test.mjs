// The Seongsu escape room's rules (core/escape-seongsu-rules.js): every
// team's answers are one and only one; alone it can be finished to the end;
// a team does the heavy box, the levers and the footprints together; and the
// offline game in the frame (LocalRoomEscape) plays it through.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rules, makePuzzle, act, cluesFor, TOP_ROW, PRODUCTS } from '../src/core/escape-seongsu-rules.js';

let seed = 3;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

test('every team gets answers with one way to read them', () => {
  for (let t = 0; t < 2000; t++) {
    const p = makePuzzle(rnd);
    assert.equal(p.boxes.filter((b) => b.every((x, i) => x === p.target[i])).length, 1, 'one box fits the note');
    for (const b of p.boxes) if (b !== p.target) assert.ok(b.filter((x, i) => x === p.target[i]).length <= 2);
    assert.equal(new Set(p.receipt).size, 3);
    for (const x of PRODUCTS) { const g = p.tags[x]; assert.equal(String(g.price / 1000)[g.at], String(g.d)); }
    assert.equal(p.ans[1].length, 3);
    assert.equal(p.ans[5].length, 3);
    assert.equal(new Set(p.shelf).size, 4);
    assert.ok(!p.shelf.includes(p.decoy));
  }
});

test('the rules fit the frame', () => {
  assert.equal(rules.need.length, rules.puzzles);
  assert.deepEqual(rules.locks, [1, 5]);
  assert.ok(rules.fire <= 2 && rules.mins === 20);
});

function player(p, n) {
  const g = { done: 0, extra: {}, me: 0, n, now: 1000 };
  const go = (me, w, a) => {
    g.me = me;
    const r = act(p, g, w, a);
    if (r?.status && r.status !== 'ok') return r;
    if (r.extra) g.extra = r.extra;
    g.done |= r.set_done || 0;
    return r;
  };
  return { g, go };
}

test('alone, from the shelf to the shutter', () => {
  const p = makePuzzle(rnd);
  const { g, go } = player(p, 1);
  assert.equal(go(0, 'register').status, 'stage');
  assert.equal(go(0, 'shelf', { order: [...p.shelf].reverse() }).wrong, true);
  go(0, 'shelf', { order: p.shelf });
  assert.equal(cluesFor(p, g.done, 0, 1, { extra: g.extra }).receipt, undefined);
  go(0, 'register');
  assert.deepEqual(cluesFor(p, g.done, 0, 1, { extra: g.extra }).receipt, p.receipt);
  g.done |= 2; // (the lock on door B: the frame checks ans[1])
  assert.equal(go(0, 'pack', { shapes: [...p.packShapes].reverse() }).wrong, true);
  go(0, 'pack', { shapes: p.packShapes });
  go(0, 'photo');
  assert.equal(go(0, 'gacha').status, 'stage');
  assert.equal(go(0, 'find', { prop: 'mirror' }).status, 'stage'); // (not where a coin can be)
  for (const c of p.coins) assert.equal(go(0, 'find', { prop: c }).got, true);
  go(0, 'gacha');
  assert.equal(g.done, 31);
  const c = cluesFor(p, g.done, 0, 1, { extra: g.extra });
  assert.equal(`${c.red}${c.green}${c.blue}`, p.ans[5]);
  g.done |= 32;
  assert.equal(go(0, 'lift', { i: 0, side: 0 }).status, 'stage'); // (alone: the hand truck)
  const wrongBox = p.box === 11 ? 10 : 11;
  assert.equal(go(0, 'box', { i: wrongBox }).wrong, true);
  if (p.box < TOP_ROW) assert.equal(go(0, 'box', { i: p.box }).heavy, true);
  go(0, 'truck');
  go(0, 'box', { i: p.box });
  assert.ok(g.done & 64);
  assert.equal(go(0, 'lever', { i: 0 }).status, 'stage'); // (not wired yet)
  go(0, 'wire', { plugs: p.plugs });
  assert.equal(go(0, 'lever', { i: 1 }).open, true);
  assert.equal(go(0, 'shutter').status, 'stage'); // (BORI is not in the case)
  go(0, 'place');
  go(0, 'shutter');
  assert.equal(g.done, 511);
});

test('a team: two hands, two levers, everyone on the footprints', () => {
  const p = makePuzzle(rnd);
  const { g, go } = player(p, 2);
  g.done = 63;
  go(0, 'lift', { i: 0, side: 0 });
  assert.equal(go(0, 'lift', { i: 0, side: 1 }).open, false); // (the same one, both hands)
  assert.equal(go(1, 'lift', { i: 0, side: 1 }).open, true);
  assert.deepEqual(g.extra.lifted, [0]);
  g.done |= 64;
  go(0, 'wire', { plugs: p.plugs });
  go(0, 'lever', { i: 0 });
  g.now += 5000;
  assert.equal(go(1, 'lever', { i: 1 }).open, false); // (too far apart)
  g.now += 500;
  assert.equal(go(0, 'lever', { i: 0 }).open, true);
  go(0, 'place');
  assert.equal(go(0, 'shutter').feet, true);
  go(0, 'feet');
  g.now += 1000;
  assert.equal(go(1, 'feet').open, true);
  assert.equal(g.done, 511);
  // Someone away: after a minute of trying, the button alone opens it.
  const q = player(p, 3);
  q.g.done = 255; q.g.extra = { placed: true };
  q.go(0, 'feet');
  assert.equal(q.go(0, 'shutter').status, 'stage');
  q.g.now += 61000;
  assert.equal(q.go(0, 'shutter').open, true);
});

test('a team\'s clues are dealt out, and the three digits each go to one member', () => {
  const p = makePuzzle(rnd);
  const all = 511;
  for (const n of [2, 3, 4]) {
    const cs = [...Array(n).keys()].map((m) => cluesFor(p, all, m, n));
    for (let i = 0; i < 3; i++) assert.ok(cs.some((c) => c.slip[i] != null));
    for (const k of ['red', 'green', 'blue']) assert.equal(cs.filter((c) => c[k] != null).length, n >= 3 || k !== 'blue' ? 1 : 1);
    // away members' pieces are seen by everyone
    assert.equal(cluesFor(p, all, 0, n, { away: [1] }).green, p.green);
  }
});

test('the offline game plays it in the frame', async () => {
  const { LocalRoomEscape } = await import('../src/core/escape-rules.js');
  const wallet = { coins: 10000, take(n) { this.coins -= n; return n; } };
  let now = 1e6;
  const k = new LocalRoomEscape(wallet, rules, { now: () => now, rnd });
  await k.open('seongsu');
  assert.equal((await k.begin('op', 'local')).price, 5000);
  let v = (await k.state()).run;
  assert.deepEqual(v.lens, [null, 3, null, null, null, 3, null, null, null]);
  assert.equal((await k.act('local', 'shelf', { order: v.clue.shelf })).done, 1);
  await k.act('local', 'register');
  v = (await k.state()).run;
  const code = v.clue.receipt.map((x) => v.clue.tags[x].d).join('');
  assert.equal((await k.tryLock('local', 1, code)).right, true);
  v = (await k.state()).run;
  assert.equal(v.clue.order.length, 4);
});

test('the room\'s words come with it: every thing, puzzle and hint in every language', async () => {
  const STRINGS = {};
  for (const l of ['en', 'ko', 'ja', 'zh', 'es', 'fr', 'id', 'th', 'vi', 'pt', 'ar']) STRINGS[l] = (await import(`../src/i18n/escape/seongsu/${l}.js`)).default;
  const { ESCAPE_ROOMS } = await import('../src/core/escape-rules.js');
  const got = await (await ESCAPE_ROOMS.seongsu.load()).strings('zht');
  assert.deepEqual(Object.keys(got).sort(), ['en', 'zh'], 'only English and the language in use come down');
  const { SEONGSU_LAYOUT } = await import('../src/core/escape-seongsu.js');
  const en = Object.keys(STRINGS.en);
  const need = [...SEONGSU_LAYOUT.props.map((q) => 'escape.seongsu.prop.' + q.id), 'escape.seongsu.intro.name', 'escape.seongsu.intro.line', 'escape.seongsu.story',
    ...Array.from({ length: 9 }, (_, k) => ['escape.seongsu.puz.' + k, 'escape.seongsu.hint.how.' + k]).flat()];
  for (const k of need) assert.ok(STRINGS.en[k], k);
  for (const [lang, s] of Object.entries(STRINGS)) for (const k of en) assert.ok(s[k], `${k} in ${lang}`);
  const { STRINGS: ALL } = await import('../src/i18n/strings.js');
  assert.ok(ALL.en['escape.seongsu.title'], 'the title stays in the language file');
  assert.equal(Object.keys(ALL.en).filter((k) => k.startsWith('escape.seongsu.')).length, 1, 'only the title in the first download');
});

// Walked, not placed (Yozi 2026-12-11, in Hongdae: "the way is blocked, I can't
// get in"): from the street door, through every door as if open, every thing
// to look into is reached on foot.
test('every thing in the room can be walked to from the street door', async () => {
  const ctx = new Proxy({}, { get: (o, k) => (k === 'measureText' ? () => ({ width: 100 }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  globalThis.document ||= { createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => ctx }) };
  const { buildEscapeSeongsu, ROOM_ESCAPE_SEONGSU: R, SEONGSU_LAYOUT: L } = await import('../src/core/escape-seongsu.js');
  const { CollisionMap } = await import('../src/core/collision.js');
  const built = buildEscapeSeongsu({}, R, { x: 0, z: R.d / 2 - 0.9 });
  const map = new CollisionMap(built.colliders.filter((c) => !c.off));
  const step = 0.1, ok = (x, z) => Math.abs(x) < R.w / 2 - 0.35 && Math.abs(z) < R.d / 2 - 0.35 && !map.blocked(x, z, 0.3);
  const seen = new Set(), key = (i, j) => i + ',' + j, todo = [];
  const start = (x, z) => { const i = Math.round(x / step), j = Math.round(z / step); if (ok(x, z)) { seen.add(key(i, j)); todo.push([i, j]); } };
  start(0, R.d / 2 - 1.2);
  assert.ok(todo.length, 'the street door is free');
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
  for (const p of [...L.levers, ...L.feet, L.shutterBtn]) assert.ok([[0, 0.6], [0.6, 0], [-0.6, 0], [0, -0.6], [0, 0]].some(([dx, dz]) => walked(p.x + dx, p.z + dz)), `a place to stand at ${p.x}, ${p.z}`);
});

// A room's close-ups take the frame's helpers one by one: KIT carries the whole
// three.js namespace and would pull every class of it into the first download.
test('no room imports the close-up KIT (it would grow the shared three chunk)', async () => {
  const { readdirSync, readFileSync } = await import('node:fs');
  for (const f of readdirSync(new URL('../src/game/', import.meta.url))) {
    if (!f.endsWith('.js') || f === 'escape-closeup.js') continue;
    assert.ok(!/import\s*\{[^}]*\bKIT\b[^}]*\}\s*from\s*'\.\/escape-closeup\.js'/.test(readFileSync(new URL('../src/game/' + f, import.meta.url), 'utf8')), f);
  }
});

test('a coin can be found before the packing room is open (nothing looked into early is empty later)', () => {
  const p = makePuzzle(rnd);
  const d = act(p, { done: 0, extra: {}, me: 0, n: 1, now: 0 }, 'find', { prop: p.coins[0] });
  assert.equal(d.got, true);
  assert.deepEqual(cluesFor(p, 0, 0, 1, { extra: d.extra }).found, [p.coins[0]]);
});
