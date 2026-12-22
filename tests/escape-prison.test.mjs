// Steel Prison (이태원 방탈출): its rules (core/escape-prison-rules.js), the
// server's copy (supabase/200_escape_prison.sql), its words and its floor plan.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rules, makePuzzle, act, cluesFor, NEED, PUZZLES, DUMMY, TILE_N, TILE_ROW, ROLL_CALLS, inHall, searchlight } from '../src/core/escape-prison-rules.js';
import { readyIn } from '../src/core/escape-rules.js';

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const ALL = (1 << PUZZLES) - 1;
const STAIRS = 3 * 60000, HALL = 60000; // (times the corridor's clock reads: the guard on the stairs, in the corridor)

test('every team gets answers that can be read one way only, from what it is shown', () => {
  for (let i = 0; i < 3000; i++) {
    const p = makePuzzle(rnd), c = cluesFor(p, ALL, 0, 1, {});
    // 1: the X is the tile after the prints, counted from the toilet at the cracked row's east end.
    assert.ok(p.steps >= 1 && p.steps <= 4);
    assert.equal(p.ans[1], TILE_ROW * TILE_N + (TILE_N - 1 - p.steps));
    // 2: a sleeper as the board shows one.
    for (const k of Object.keys(DUMMY)) assert.ok(DUMMY[k].includes(c.rules[k]));
    // 4: one warm pipe.
    assert.equal(c.pipes[p.ans[4]], 'steam');
    // 5: the one on leave today: his shirt, by his name, on the rail.
    const off = c.roster.names[c.roster.off];
    assert.equal(c.rail.names.filter((n) => n === off).length, 1);
    assert.equal(c.rail.names[p.ans[5]], off);
    assert.equal(new Set(c.roster.names).size, 6);
    // 9: the head guard rests on one day, nobody else does, and nobody rests today.
    assert.notEqual(c.roster.chief, c.roster.off);
    assert.equal(new Set(c.roster.rest).size, 6, JSON.stringify(c.roster));
    assert.ok(!c.roster.rest.includes(c.roster.today));
    assert.equal(p.ans[9], c.roster.rest[c.roster.chief]);
    // 7: a key with five cuts, not all one depth.
    assert.equal(c.cuts.length, 5);
    assert.ok(new Set(c.cuts).size > 1);
    assert.ok([0, 1].includes(p.out) && [0, 1, 2].includes(p.dark));
  }
});

// The whole game, alone, by the rules: what is carried, the guard's round, the roll calls.
test('the searchlight crosses every stretch of the wall but the dark one', () => {
  for (const dark of [null, 0, 1, 2]) {
    const seen = new Set();
    for (let t = 0; t < 60; t += 0.05) { const l = searchlight(t, dark); if (l.on) seen.add(Math.floor(l.x * 3)); }
    assert.deepEqual([...seen].sort(), [0, 1, 2].filter((i) => i !== dark), `dark ${dark}`);
  }
});

test('a game can be played from the cell to over the wall', () => {
  const p = makePuzzle(rnd);
  let g = { done: 0, extra: {}, me: 0, n: 1, now: STAIRS };
  const go = (what, arg = {}) => {
    const j = act(p, g, what, arg);
    assert.ok(j && j.status !== 'stage', `${what} ${JSON.stringify(arg)} → ${JSON.stringify(j)}`);
    g = { ...g, done: g.done | (j.set_done || 0), extra: j.extra || g.extra };
    return j;
  };
  const stage = (what, arg = {}) => assert.equal(act(p, g, what, arg)?.status, 'stage', what);
  stage('grind', {}); // (the spoon in the bag does nothing)
  go('grind', { hand: 'spoon' });
  assert.deepEqual(cluesFor(p, g.done, 0, 1, g).items, ['flat']);
  assert.ok(act(p, g, 'tile', { hand: 'flat', at: (p.ans[1] + 1) % 25 }).wrong);
  go('tile', { hand: 'flat', at: p.ans[1] });
  assert.ok(act(p, g, 'dummy', { ...p.dummy, head: p.dummy.head === 'door' ? 'wall' : 'door' }).wrong);
  go('dummy', p.dummy);
  for (let i = 0; i < 4; i++) go('dig', { hand: 'flat' });
  assert.ok(g.done & 8);
  go('way', { i: p.ans[4] });
  go('cap');
  go('grapple');
  go('tie');
  assert.ok(g.extra.items.includes('rope') && !g.extra.items.includes('sheet'));
  go('carve', { cuts: p.cuts });
  stage('sneak'); // (the workshop's door is shut yet)
  go('door', { hand: 'wkey' });
  g.now = STAIRS;
  assert.equal(act(p, g, 'sneak').seen, 'camera', 'not in a guard\'s shirt');
  go('wear', { i: p.ans[5] });
  g.now = HALL;
  const seen = act(p, g, 'sneak');
  assert.equal(seen.seen, 'guard');
  assert.ok(seen.penalty_ms > 0);
  g.now = STAIRS;
  go('sneak');
  go('hookkey', { i: p.ans[9] });
  go('channel', { i: p.out });
  stage('climb', { i: p.dark }); // (the rope in the bag does nothing)
  assert.ok(act(p, g, 'climb', { hand: 'rope', i: (p.dark + 1) % 3 }).penalty_ms > 0);
  const out = go('climb', { hand: 'rope', i: p.dark });
  assert.ok(out.open);
  assert.equal(g.done, ALL);
  assert.ok(inHall(HALL) && !inHall(STAIRS));
});

test('the roll calls: the bed must not be empty, each call once', () => {
  const p = makePuzzle(rnd);
  const g = { done: 0, extra: {}, me: 0, n: 1, now: 0 };
  const empty = act(p, g, 'rollcall', { n: 1, bed: false });
  assert.equal(empty.rollcall, 'empty');
  assert.ok(empty.penalty_ms > 0);
  assert.equal(act(p, { ...g, extra: empty.extra }, 'rollcall', { n: 1, bed: true }).status, 'stage');
  assert.equal(act(p, g, 'rollcall', { n: 2, bed: true }).rollcall, 'ok');
  assert.equal(act(p, { ...g, done: 4 }, 'rollcall', { n: 2, bed: false }).rollcall, 'ok', 'a sleeper made up in the bed');
  assert.equal(act(p, g, 'rollcall', { n: 3 }).status, 'stage');
  assert.deepEqual(ROLL_CALLS, [35, 15]);
});

test('the rules fit the frame, and the server has the same numbers', () => {
  assert.equal(NEED.length, PUZZLES);
  assert.deepEqual(rules.locks, []);
  assert.ok(rules.mins === 45 && rules.hints === 6 && rules.fire === 4);
  let done = 0;
  for (let i = 0; i < PUZZLES; i++) { const k = [...Array(PUZZLES).keys()].find((x) => readyIn(NEED, done, x)); assert.notEqual(k, undefined); done |= 1 << k; }
  assert.equal(done, ALL);
  const sql = readFileSync(new URL('../supabase/200_escape_prison.sql', import.meta.url), 'utf8');
  assert.ok(sql.includes(`values ('prison', ${PUZZLES}, array[${NEED.join(', ')}], array[]::int[], ${rules.mins}, ${rules.mins}, ${rules.hints}, ${rules.fee}, true)`));
  assert.ok(sql.includes(`need int[] := array[${NEED.join(', ')}];`), 'the act function\'s own copy of NEED');
  for (const f of ['escape_make_prison()', 'escape_clue_prison(r public.escape_runs, me int, away int[])', 'escape_act_prison(r public.escape_runs, me int, what text, arg jsonb)']) {
    assert.ok(sql.includes('function public.' + f), f);
    assert.ok(sql.includes('revoke all on function public.' + f.replace(/\(.*\)/, '(')), 'revoked: ' + f);
  }
  assert.ok(!/ops_only\s*=\s*false/.test(sql.replace(/^--.*$/gm, '')), 'not opened by this file');
  const moves = [...readFileSync(new URL('../src/core/escape-prison-rules.js', import.meta.url), 'utf8').matchAll(/case '(\w+)':/g)].map((m) => m[1]);
  for (const m of moves) assert.ok(sql.includes(`when '${m}' then`), 'the server knows ' + m);
});

test('the room\'s words come with it, in Korean, English, Chinese and Japanese', async () => {
  const S = {};
  for (const l of ['en', 'ko', 'zh', 'ja']) S[l] = (await import(`../src/i18n/escape/prison/${l}.js`)).default;
  const { ESCAPE_ROOMS } = await import('../src/core/escape-rules.js');
  const strings = (await ESCAPE_ROOMS.prison.load()).strings;
  assert.deepEqual(Object.keys(await strings('ja')).sort(), ['en', 'ja']);
  assert.ok((await strings('zht')).zh['escape.prison.brief'], 'Taiwan reads the Chinese');
  const { PRISON_LAYOUT } = await import('../src/core/escape-prison.js');
  const need = [...PRISON_LAYOUT.props.map((q) => 'escape.prison.prop.' + q.id), 'escape.prison.brief', 'escape.prison.story', 'escape.prison.failText',
    ...Array.from({ length: PUZZLES }, (_, k) => ['puz.', 'hint.how.', 'next.'].map((x) => `escape.prison.${x}${k}`)).flat()];
  for (const k of need) assert.ok(S.en[k], k);
  const ui = readFileSync(new URL('../src/game/escape-prison-ui.js', import.meta.url), 'utf8');
  for (const [, k] of ui.matchAll(/(?:T|say)\('([a-zA-Z.]+[a-zA-Z])'[,)]/g)) assert.ok(S.en['escape.prison.' + k], 'a word the screens use: ' + k);
  for (const l of ['ko', 'zh', 'ja']) {
    assert.deepEqual(Object.keys(S[l]).sort(), Object.keys(S.en).sort(), l);
    for (const [k, v] of Object.entries(S.en)) for (const m of v.match(/\{\w+\}/g) || []) assert.ok(S[l][k].includes(m), `${l} ${k} keeps ${m}`);
  }
  const { STRINGS } = await import('../src/i18n/strings.js');
  for (const l of ['en', 'ko', 'ja', 'zh', 'es', 'fr', 'id', 'th', 'vi', 'pt', 'ar']) assert.ok(STRINGS[l]['escape.prison.title'], `the title is in the ${l} language file`);
});

test('the floor plan: every way sets me down in a place, every thing stands in one', async () => {
  const { PRISON_LAYOUT, ZONES } = await import('../src/core/escape-prison.js');
  const inside = (x, z) => Object.entries(ZONES).find(([, [x1, x2, z1, z2]]) => x > x1 + 0.3 && x < x2 - 0.3 && z > z1 + 0.3 && z < z2 - 0.3)?.[0];
  for (const [k, w] of Object.entries(PRISON_LAYOUT.ways)) assert.ok(inside(w.x, w.z), 'way ' + k);
  for (const q of PRISON_LAYOUT.props) assert.ok(Object.values(ZONES).some(([x1, x2, z1, z2]) => q.x >= x1 - 0.1 && q.x <= x2 + 0.1 && q.z >= z1 - 0.1 && q.z <= z2 + 0.1), 'prop ' + q.id);
  assert.ok(inside(PRISON_LAYOUT.in.x, PRISON_LAYOUT.in.z) === 'cell');
  assert.ok(inside(PRISON_LAYOUT.out.x, PRISON_LAYOUT.out.z) === 'lobby');
});

// The checks every room gets before it opens (see tests/escape-study.test.mjs).
const buildPrison = async () => {
  const ctx2d = new Proxy({}, { get: (o, k) => (k === 'measureText' ? () => ({ width: 10 }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : k === 'getImageData' ? () => ({ data: new Uint8ClampedArray(4) }) : () => {}), set: () => true });
  globalThis.document ||= { createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => ctx2d }) };
  const THREE = await import('three');
  const M = await import('../src/core/escape-prison.js');
  const built = M.buildEscapePrison({}, M.ROOM_ESCAPE_PRISON, { x: 0, z: 22 });
  return { THREE, built, ...M };
};

test('no two faces of different colours lie in one plane (they flicker)', async () => {
  const { THREE, built, PRISON_LAYOUT: L } = await buildPrison();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  const found = new Map();
  // (seen from each place in turn: what one place hides, another shows)
  for (const w of [L.in, ...Object.values(L.ways)]) {
    for (let i = 0; i < 5; i++) built.tick(0.1, { x: w.x, z: w.z });
    built.scene.updateMatrixWorld(true);
    const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
    const planes = new Map();
    built.scene.traverse((m) => {
      if (!m.isMesh || !shown(m) || !m.geometry.attributes.position) return;
      const mat = m.material, pos = m.geometry.attributes.position, idx = m.geometry.index;
      if (Array.isArray(mat) || mat.side === THREE.BackSide || mat.transparent) return;
      const col = mat.map ? 'picture' + mat.map.id : mat.color ? mat.color.getHexString() + (mat.vertexColors ? 'v' + m.id : '') : 'm' + m.id;
      for (let i = 0, cnt = idx ? idx.count : pos.count; i < cnt; i += 3) {
        const at = (k) => (idx ? idx.getX(i + k) : i + k);
        a.fromBufferAttribute(pos, at(0)).applyMatrix4(m.matrixWorld); b.fromBufferAttribute(pos, at(1)).applyMatrix4(m.matrixWorld); c.fromBufferAttribute(pos, at(2)).applyMatrix4(m.matrixWorld);
        n.crossVectors(e1.subVectors(b, a), e2.subVectors(c, a));
        if (n.length() < 4e-4) continue;
        n.normalize();
        if (n.y < -0.9) continue;
        const key = [n.x, n.y, n.z].map((v) => Math.round(v * 200) / 200 + 0).join(',') + '|' + Math.round(n.dot(a) * 1000);
        (planes.get(key) || planes.set(key, []).get(key)).push({ p: [a.toArray(), b.toArray(), c.toArray()], n: n.toArray(), col });
      }
    });
    const shared = (subj, cut) => {
      let out = subj;
      const turn = Math.sign((cut[1][0] - cut[0][0]) * (cut[2][1] - cut[0][1]) - (cut[1][1] - cut[0][1]) * (cut[2][0] - cut[0][0])) || 1;
      for (let i = 0; i < 3 && out.length; i++) {
        const A = cut[i], B = cut[(i + 1) % 3], inp = out;
        const side = (P) => turn * ((B[0] - A[0]) * (P[1] - A[1]) - (B[1] - A[1]) * (P[0] - A[0]));
        out = [];
        for (let j = 0; j < inp.length; j++) {
          const P = inp[j], Q = inp[(j + 1) % inp.length], sp = side(P), sq = side(Q);
          if (sp >= 0) out.push(P);
          if ((sp >= 0) !== (sq >= 0)) out.push([P[0] + (Q[0] - P[0]) * sp / (sp - sq), P[1] + (Q[1] - P[1]) * sp / (sp - sq)]);
        }
      }
      let ar = 0;
      for (let j = 0; j < out.length; j++) ar += out[j][0] * out[(j + 1) % out.length][1] - out[(j + 1) % out.length][0] * out[j][1];
      return Math.abs(ar) / 2;
    };
    for (const list of planes.values()) {
      if (new Set(list.map((t) => t.col)).size < 2) continue;
      const nn = new THREE.Vector3(...list[0].n), u = new THREE.Vector3(Math.abs(nn.y) < 0.9 ? 0 : 1, Math.abs(nn.y) < 0.9 ? 1 : 0, 0).cross(nn).normalize(), v = new THREE.Vector3().crossVectors(nn, u);
      const flat = list.map((t) => t.p.map((q) => [q[0] * u.x + q[1] * u.y + q[2] * u.z, q[0] * v.x + q[1] * v.y + q[2] * v.z]));
      const box = flat.map((p) => [Math.min(p[0][0], p[1][0], p[2][0]), Math.max(p[0][0], p[1][0], p[2][0]), Math.min(p[0][1], p[1][1], p[2][1]), Math.max(p[0][1], p[1][1], p[2][1])]);
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
        if (list[i].col === list[j].col || box[i][1] <= box[j][0] || box[j][1] <= box[i][0] || box[i][3] <= box[j][2] || box[j][3] <= box[i][2]) continue;
        const ar = shared(flat[i], flat[j]);
        if (ar < 4e-4) continue;
        const key = [list[i].col, list[j].col].sort().join(' and ') + ' near ' + list[i].p[0].map((x) => Math.round(x)).join(' ');
        found.set(key, Math.max(found.get(key) || 0, ar));
      }
    }
  }
  assert.deepEqual([...found].filter(([, ar]) => ar > 0.08).map(([k, ar]) => `${k}: ${ar.toFixed(2)} m²`), []);
});

test('every thing can be walked to from where I am set down, and no walk leaves its place', async () => {
  const { built, PRISON_LAYOUT: L, ZONES } = await buildPrison();
  const { CollisionMap } = await import('../src/core/collision.js');
  const step = 0.1, key = (i, j) => i + ',' + j;
  const walker = (cols) => {
    const map = new CollisionMap(cols);
    return (sx, sz) => {
      const seen = new Set(), todo = [];
      if (!map.blocked(sx, sz, 0.35)) { seen.add(key(Math.round(sx / step), Math.round(sz / step))); todo.push([Math.round(sx / step), Math.round(sz / step)]); }
      while (todo.length) {
        const [i, j] = todo.pop();
        assert.ok(Object.values(ZONES).some(([x1, x2, z1, z2]) => i * step >= x1 && i * step <= x2 && j * step >= z1 && j * step <= z2), `a walk leaves every place at ${(i * step).toFixed(1)}, ${(j * step).toFixed(1)}`);
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!seen.has(key(i + di, j + dj)) && !map.blocked((i + di) * step, (j + dj) * step, 0.35)) { seen.add(key(i + di, j + dj)); todo.push([i + di, j + dj]); }
      }
      return seen;
    };
  };
  // with every gate and grate open (the ways between places are warps, so a gate
  // only ever stands at a place's edge)
  for (const open of [true]) {
    const walk = walker(built.colliders.filter((c) => !c.off));
    const walks = [L.in, L.out, ...Object.values(L.ways)].map((w) => walk(w.x, w.z));
    for (const [i, w] of walks.entries()) assert.ok(w.size > 60, `somewhere to stand at arrival ${i}${open ? ' (open)' : ''}`);
    // the laundry and the workshop share a door: walk through it (two washers once stood in it)
    const lw = walk(L.ways.laundry.x, L.ways.laundry.z);
    assert.ok(lw.has(key(Math.round(L.ways.workshopBack.x / step), Math.round(L.ways.workshopBack.z / step))), 'from the laundry into the workshop on foot');
    for (const q of L.props) {
      let near = false;
      for (let an = 0; an < 24 && !near; an++) for (const r of [0.6, 0.9, 1.2, 1.5]) if (walks.some((w) => w.has(key(Math.round((q.x + Math.cos(an * Math.PI / 12) * r) / step), Math.round((q.z + Math.sin(an * Math.PI / 12) * r) / step))))) { near = true; break; }
      assert.ok(near, q.id + ' can be walked to' + (open ? ' (open)' : ''));
    }
  }
});

test('each place shows itself and the places it opens on, and no other', async () => {
  const { built, ZONES, SEEN_TOGETHER } = await buildPrison();
  const THREE = await import('three');
  assert.deepEqual(SEEN_TOGETHER.flat().sort(), Object.keys(ZONES).sort(), 'every place in one set');
  const boxes = [];
  built.scene.traverse((m) => { if (m.isMesh && m.material.side === THREE.BackSide && m.geometry.type === 'BoxGeometry') boxes.push(m); });
  assert.equal(boxes.length, SEEN_TOGETHER.length);
  const span = (m) => { const g = m.geometry.parameters; return [m.position.x - g.width / 2, m.position.x + g.width / 2, m.position.z - g.depth / 2, m.position.z + g.depth / 2]; };
  for (const [k, [x1, x2, z1, z2]] of Object.entries(ZONES)) {
    built.tick(0.1, { x: (x1 + x2) / 2, z: (z1 + z2) / 2 });
    const on = boxes.filter((m) => m.visible);
    assert.equal(on.length, 1, k + ': one box');
    const [a0, a1, b0, b1] = span(on[0]);
    // the camera stands up to 1.8 m out beside a crawl, and up to 6 m high
    assert.ok(a0 < x1 - 2 && a1 > x2 + 2 && b0 < z1 && b1 > z2 && on[0].geometry.parameters.height > 8, k + ' and its camera are inside its box');
    for (const [o, [p1, p2, q1, q2]] of Object.entries(ZONES)) {
      const mine = SEEN_TOGETHER.find((g) => g.includes(k)).includes(o), apart = a1 <= p1 || a0 >= p2 || b1 <= q1 || b0 >= q2;
      assert.ok(mine || apart, `${k}'s box takes in ${o}`);
    }
  }
});
