// The Myeongdong escape room's rules (core/escape-study-rules.js): every
// team's answers can be read one way only; the fifteen steps can be done to
// the end, in the order their needs allow, and never out of it; a team plays
// it just as one player does; and the offline game in the frame
// (LocalRoomEscape) plays it through.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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

// --- The room as built (Yozi 2026-12-14, on a phone: "the wall flickers", "against a wall I see across",
// "a wall appears in the middle", "the bookcase flickers") -----------------------------------------------------
const ctx2d = new Proxy({}, { get: (o, k) => (k === 'measureText' ? () => ({ width: 100 }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : k === 'getImageData' ? () => ({ data: new Uint8ClampedArray(4) }) : k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
const buildStudy = async () => {
  globalThis.document ||= { createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => ctx2d }) };
  const THREE = await import('three');
  const M = await import('../src/core/escape-study.js');
  const built = M.buildEscapeStudy({}, M.ROOM_ESCAPE_STUDY, { x: 0, z: 22 });
  return { THREE, built, ...M };
};

test('no two faces of different colours lie in one plane (they flicker)', async () => {
  const { THREE, built } = await buildStudy();
  for (let i = 0; i < 30; i++) built.tick(0.1, { x: 0, z: 19 });
  built.scene.updateMatrixWorld(true);
  const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  const planes = new Map(); // plane and facing → its triangles
  built.scene.traverse((m) => {
    if (!m.isMesh || !shown(m)) return;
    const mat = m.material, pos = m.geometry.attributes.position, idx = m.geometry.index;
    if (mat.side === THREE.BackSide) return; // (the skies)
    const col = mat.map ? 'picture' + mat.map.id : mat.color.getHexString();
    for (let i = 0, cnt = idx ? idx.count : pos.count; i < cnt; i += 3) {
      const at = (k) => (idx ? idx.getX(i + k) : i + k);
      a.fromBufferAttribute(pos, at(0)).applyMatrix4(m.matrixWorld); b.fromBufferAttribute(pos, at(1)).applyMatrix4(m.matrixWorld); c.fromBufferAttribute(pos, at(2)).applyMatrix4(m.matrixWorld);
      n.crossVectors(e1.subVectors(b, a), e2.subVectors(c, a));
      if (n.length() < 4e-4) continue;
      n.normalize();
      if (n.y < -0.9) continue; // (undersides: never looked at from below)
      for (const s of mat.side === THREE.DoubleSide ? [1, -1] : [1]) {
        const key = [n.x, n.y, n.z].map((v) => Math.round(v * s * 200) / 200 + 0).join(',') + '|' + Math.round(n.dot(a) * s * 1000);
        (planes.get(key) || planes.set(key, []).get(key)).push({ p: [a.toArray(), b.toArray(), c.toArray()], n: n.toArray(), col });
      }
    }
  });
  // The area two triangles in one plane share (the first cut by the second's three edges).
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
  const found = new Map();
  for (const list of planes.values()) {
    if (new Set(list.map((t) => t.col)).size < 2) continue;
    const nn = new THREE.Vector3(...list[0].n), u = new THREE.Vector3(Math.abs(nn.y) < 0.9 ? 0 : 1, Math.abs(nn.y) < 0.9 ? 1 : 0, 0).cross(nn).normalize(), v = new THREE.Vector3().crossVectors(nn, u);
    const flat = list.map((t) => t.p.map((q) => [q[0] * u.x + q[1] * u.y + q[2] * u.z, q[0] * v.x + q[1] * v.y + q[2] * v.z]));
    const box = flat.map((p) => [Math.min(p[0][0], p[1][0], p[2][0]), Math.max(p[0][0], p[1][0], p[2][0]), Math.min(p[0][1], p[1][1], p[2][1]), Math.max(p[0][1], p[1][1], p[2][1])]);
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      if (list[i].col === list[j].col || box[i][1] <= box[j][0] || box[j][1] <= box[i][0] || box[i][3] <= box[j][2] || box[j][3] <= box[i][2]) continue;
      const ar = shared(flat[i], flat[j]);
      if (ar < 4e-4) continue;
      const at = list[i].p[0].map((x) => Math.round(x)).join(' '), key = [list[i].col, list[j].col].sort().join(' and ') + ' near ' + at;
      found.set(key, (found.get(key) || 0) + ar);
    }
  }
  // (a hand's breadth is let be: the back of the clock against its wall, a mantel's edge)
  assert.deepEqual([...found].filter(([, ar]) => ar > 0.08).map(([k, ar]) => `${k}: ${ar.toFixed(2)} m²`), []);
});

test('each place shows its own sky only, and no sky stands across another place', async () => {
  const { THREE, built, ZONES } = await buildStudy();
  const skies = [];
  built.scene.traverse((m) => { if (m.isMesh && m.material.side === THREE.BackSide && m.geometry.type === 'BoxGeometry' && m.geometry.parameters.width > 15) skies.push(m); });
  assert.equal(skies.length, 5, 'the house and the four books');
  const span = (m) => { const g = m.geometry.parameters; return [m.position.x - g.width / 2, m.position.x + g.width / 2, m.position.z - g.depth / 2, m.position.z + g.depth / 2]; };
  for (const [k, [x1, x2, z1, z2]] of Object.entries(ZONES)) {
    built.tick(0.1, { x: (x1 + x2) / 2, z: (z1 + z2) / 2 });
    const on = skies.filter((m) => m.visible);
    assert.equal(on.length, 1, k + ': one sky');
    const [a0, a1, b0, b1] = span(on[0]);
    assert.ok(a0 < x1 && a1 > x2 && b0 < z1 && b1 > z2, k + ' is inside its sky');
    for (const [o, [p1, p2, q1, q2]] of Object.entries(ZONES)) {
      const mine = a0 < p1 && a1 > p2 && b0 < q1 && b1 > q2, apart = a1 <= p1 || a0 >= p2 || b1 <= q1 || b0 >= q2;
      assert.ok(mine || apart, `${k}'s sky cuts across ${o}`);
    }
  }
});

test('a wall two rooms share shows from its own room only (the camera behind me stands in the next room)', async () => {
  const { built, ZONES } = await buildStudy();
  const walls = [];
  built.scene.traverse((m) => { if (m.isMesh && m.userData.zone && m.material.type === 'MeshLambertMaterial') walls.push(m); });
  assert.ok(walls.length >= 8, 'the hall\'s, the study\'s, the reading room\'s and the vault\'s');
  for (const k of ['lobby', 'study', 'reading', 'vault']) {
    const [x1, x2, z1, z2] = ZONES[k];
    built.tick(0.1, { x: (x1 + x2) / 2, z: (z1 + z2) / 2 });
    for (const m of walls) assert.equal(m.visible, m.userData.zone === k, `${m.userData.zone}'s wall, from ${k}`);
  }
});

test('the hut\'s inside is covered from the pages and closed in from inside (it stood apart, open and roofless)', async () => {
  const { built, ZONES } = await buildStudy();
  const hide = built.scene.getObjectByName('hutHide'), dark = built.scene.getObjectByName('hutSky');
  assert.ok(hide && dark, 'the cover and the dark');
  const g = hide.geometry.parameters, [x1, x2, z1, z2] = ZONES.hut;
  assert.ok(hide.position.x - g.width / 2 < x1 && hide.position.x + g.width / 2 > x2 && hide.position.z - g.depth / 2 < z1 && hide.position.z + g.depth / 2 > z2 - 0.1, 'the cover is over the whole room');
  assert.ok(hide.position.y + g.height / 2 > 2.7, 'and over its stove pipe');
  for (const [k, [a1, a2, b1, b2]] of Object.entries(ZONES)) {
    built.tick(0.1, { x: (a1 + a2) / 2, z: (b1 + b2) / 2 });
    assert.equal(hide.visible, k === 'tale', 'the cover, from ' + k);
    assert.equal(dark.visible, k === 'hut', 'the dark, from ' + k);
  }
});

test('no wall reaches outside its own place, and every way that opens can be walked through (the hut could not be reached)', async () => {
  const { built, STUDY_LAYOUT: L, ZONES } = await buildStudy();
  const { CollisionMap } = await import('../src/core/collision.js');
  // Each collider lies inside one place (a fence sits on its edge).
  for (const c of built.colliders) {
    const xs = c.p.map((q) => q[0]), zs = c.p.map((q) => q[1]), b = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    assert.ok(Object.values(ZONES).some(([x1, x2, z1, z2]) => b[0] >= x1 - 0.5 && b[1] <= x2 + 0.5 && b[2] >= z1 - 0.5 && b[3] <= z2 + 0.5), 'a wall outside every place: ' + b.map((v) => v.toFixed(1)).join(' '));
  }
  // With the game's own colliders, switched as the game switches them, and the player's own width.
  const map = new CollisionMap(built.colliders), R = 0.35, step = 0.1;
  const reach = (from, to) => {
    const k = (i, j) => i + ',' + j, at = (v) => Math.round(v / step), seen = new Set([k(at(from.x), at(from.z))]), todo = [[at(from.x), at(from.z)]], goal = k(at(to.x), at(to.z));
    assert.ok(!map.blocked(from.x, from.z, R), 'a free place to start');
    while (todo.length) {
      const [i, j] = todo.pop();
      if (k(i, j) === goal) return true;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!seen.has(k(i + di, j + dj)) && !map.blocked((i + di) * step, (j + dj) * step, R)) { seen.add(k(i + di, j + dj)); todo.push([i + di, j + dj]); }
    }
    return false;
  };
  const shut = { open: false, bookcase: false, plate: false, studio: false, bridge: false, lit: false, pages: ['dawn', 'noon', 'dusk', 'night'] };
  const ways = [
    ['the desk to the study', { open: true }, { x: 0, z: 21.6 }, { x: 0, z: 10 }],
    ['the study to the reading room', { open: true, bookcase: true }, { x: 0, z: 10 }, L.worlds.study],
    ['the study to the room behind the fire', { open: true, plate: true }, { x: 0, z: 10 }, { x: -8.5, z: 7.5 }],
    ['the alley to the photo studio', { studio: true }, L.worlds.album, L.worlds.studio],
    ['the picture book\'s edge to the hut', { bridge: true, lit: true }, L.worlds.tale, L.worlds.hut],
  ];
  for (const [name, on, from, to] of ways) {
    built.escape.set(shut); built.tick(0.1, from);
    assert.equal(reach(from, to), false, name + ': shut until it is opened');
    built.escape.set({ ...shut, ...on }); built.tick(0.1, from);
    assert.equal(reach(from, to), true, name + ': walked through once open');
  }
  // In every order of the pages, the whole of every page can be walked (but for the stream).
  for (const pages of [['night', 'dusk', 'noon', 'dawn'], ['dusk', 'night', 'dawn', 'noon'], ['noon', 'dawn', 'night', 'dusk']]) {
    built.escape.set({ ...shut, pages, bridge: true }); built.tick(0.1, L.worlds.tale);
    assert.equal(reach(L.worlds.tale, { x: 28, z: -16 }), true, 'to the last page\'s far end, pages ' + pages.join());
  }
});

test('every thing can be walked to, and no walk leaves its place', async () => {
  const { built, STUDY_LAYOUT: L, ZONES } = await buildStudy();
  const { CollisionMap } = await import('../src/core/collision.js');
  const map = new CollisionMap(built.colliders.filter((c) => !c.off)), step = 0.1, key = (i, j) => i + ',' + j;
  const walk = (sx, sz) => {
    const seen = new Set(), todo = [];
    if (!map.blocked(sx, sz, 0.3)) { seen.add(key(Math.round(sx / step), Math.round(sz / step))); todo.push([Math.round(sx / step), Math.round(sz / step)]); }
    while (todo.length) {
      const [i, j] = todo.pop();
      assert.ok(Object.values(ZONES).some(([x1, x2, z1, z2]) => i * step >= x1 && i * step <= x2 && j * step >= z1 && j * step <= z2), `a walk leaves every place at ${i * step}, ${j * step}`);
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!seen.has(key(i + di, j + dj)) && !map.blocked((i + di) * step, (j + dj) * step, 0.3)) { seen.add(key(i + di, j + dj)); todo.push([i + di, j + dj]); }
    }
    return seen;
  };
  const walks = [walk(0, 21.6), ...Object.values(L.worlds).map((w) => walk(w.x, w.z))];
  for (const w of walks) assert.ok(w.size > 500, 'a place to arrive and walk');
  for (const q of L.props) {
    if (q.x < -90) continue; // (set down when its puzzle places it)
    let near = false;
    for (let an = 0; an < 24 && !near; an++) for (const r of [0.6, 0.9, 1.2, 1.5]) if (walks.some((w) => w.has(key(Math.round((q.x + Math.cos(an * Math.PI / 12) * r) / step), Math.round((q.z + Math.sin(an * Math.PI / 12) * r) / step))))) { near = true; break; }
    assert.ok(near, q.id + ' can be walked to');
  }
});

// A player's report (2026-12-22): with the postbox still shut the light table showed three pages that would not turn.
test('the light table shows pages to turn only when all three are in hand', () => {
  const p = makePuzzle(rnd);
  const done = (1 << 13) - 1 - (1 << 8); // (everything before the light table but the typewriter)
  const short = { done, extra: {}, me: 0, n: 1, now: 0 };
  const c = cluesFor(p, done, 0, 1, { extra: short.extra });
  assert.equal(c.page2, false);
  assert.equal(c.turns, undefined, 'no pages to turn while one is missing');
  assert.equal(act(p, short, 'sheets', { turns: [0, 0, 0] }).status, 'stage');
  const extra = act(p, short, 'postbox').extra;
  const full = cluesFor(p, done, 0, 1, { extra });
  assert.deepEqual(full.turns, p.turns);
  assert.ok(act(p, { ...short, extra }, 'sheets', { turns: [0, 0, 0], set: true }).right);
});

// The windows themselves (game/escape-study-ui.js), on a page that is only
// names and lists. The room is played in many orders; before every move, each
// thing is looked into and every button on it pressed.
const pretendUi = async (g, p) => {
  const make = (tag) => {
    const e = { tag, kids: [], style: { setProperty() {} }, dataset: {}, disabled: false, className: '', onclick: null };
    e.append = (...k) => { e.kids.push(...k); };
    e.replaceChildren = (...k) => { e.kids = k; };
    e.remove = () => {};
    e.classList = { add() {}, contains: () => false };
    Object.defineProperty(e, 'firstChild', { get: () => e.kids[0] });
    Object.defineProperty(e, 'lastChild', { get: () => e.kids.at(-1) });
    return e;
  };
  globalThis.document = { ...globalThis.document, createElement: globalThis.document?.createElement || make, getElementById: () => ({}), body: make('body'), head: make('head') };
  const { createUi } = await import('../src/game/escape-study-ui.js');
  const el = (tag, cls, text) => { const e = make(tag); if (cls) e.className = cls; if (text) e.kids.push(text); return e; };
  const seen = { moves: [], toasts: [] };
  const ui = createUi({
    el, hint: (text) => el('p', 'hint', text), button: (cls, text, fn) => { const b = el('button', cls, text); b.onclick = fn; return b; },
    has: (d, k) => (d & (1 << k)) !== 0, ready: (k) => readyIn(NEED, g.done, k), playing: () => true, t: (k) => k,
    run: () => ({ id: 'r', done: g.done, state: 'playing', clue: cluesFor(p, g.done, 0, 1, { extra: g.extra }) }),
    act: async (what, arg) => { const d = act(p, g, what, arg); seen.moves.push({ what, arg, d }); return d; },
    toast: (m) => seen.toasts.push(m), redraw() {}, close() {}, lock: () => [], atMe: () => ({ x: 0, z: 0 }), built: () => null, layout: () => null, game: {},
  });
  return { ui, seen };
};
// (a book on the stand takes me into it: a scene, no move)
const buttonsOf = (list) => list.flatMap((e) => (e && typeof e === 'object' ? [...(e.onclick && !e.disabled && e.className !== 'sd-book' ? [e] : []), ...buttonsOf(e.kids)] : []));
// Each step's moves in turn: [step, move, the thing it is made at, its right argument, done already?]
const wayOf = (p) => [
  [0, 'pull', 'bookcase', { row: p.odd[0], col: p.odd[1] }], [1, 'globe', 'globe', { at: p.pins.indexOf(p.pin) * 2, press: true }],
  ...[2, 4, 9].map((k) => [k, 'bookmark', 'lectern', {}, (ex) => ex.unlocked]), [2, 'spines', 'case0', { order: p.cols }],
  [3, 'wind', 'clock', {}, (ex) => ex.wound], [3, 'clock', 'clock', { h: p.hour }, (ex) => ex.clock === p.hour], [3, 'studio', 'studiodoor', {}],
  [4, 'fold', 'cabinet', { i: p.crease }], [5, 'dig', 'cross', {}, (ex) => ex.dug], [5, 'box', 'desk', {}],
  [6, 'pages', 'lectern', { order: PAGES }, (ex) => ex.pages?.join() === PAGES.join()], [6, 'branch', 'tree', {}, (ex) => ex.branch], [6, 'bridge', 'stream', {}],
  [7, 'shelves', 'shelves', { h: p.shelves, set: true }], [8, null, 'typewriter', {}],
  [9, 'tank', 'tank', { level: p.level, spot: p.spot }, (ex) => ex.tank === p.level && ex.wreck === p.spot], [9, 'wreck', 'boat', {}],
  [10, 'mini', 'mini', { i: p.mini }], [11, 'fold2', 'cabinet', { folds: p.fold2 }, (ex) => ex.under], [11, 'tunnel', 'stand', {}],
  [12, 'crate', 'crate', { book: p.crate }], [13, 'postbox', 'postbox', {}, (ex) => ex.page2], [13, 'sheets', 'lighttable', { turns: [0, 0, 0], set: true }], [14, 'draw', 'manuscript', {}],
];
test('whatever is still missing, no button is refused without a reason, and the hint points at the next thing to do', async () => {
  const { STUDY_LAYOUT } = await import('../src/core/escape-study.js');
  const silent = new Set(), astray = new Set();
  let states = 0, pressed = 0;
  for (let n = 0; n < 30; n++) {
    const p = makePuzzle(rnd), g = { done: 0, extra: {}, me: 0, n: 1, now: 0 }, way = wayOf(p);
    const { ui, seen } = await pretendUi(g, p);
    for (;;) {
      states += 1;
      const next = [];
      for (let k = 0; k < PUZZLES; k++) {
        if (!readyIn(NEED, g.done, k)) continue;
        const m = way.find((w) => w[0] === k && !w[4]?.(g.extra));
        next.push(m);
        if (!ui.hintProps(k).includes(m[2])) astray.add(`step ${k}: next is ${m[1]} at ${m[2]}, the hint shows ${ui.hintProps(k)}`);
      }
      if (!next.length) break;
      const keep = { done: g.done, extra: g.extra };
      for (const { id } of STUDY_LAYOUT.props) {
        for (let i = 0; i < buttonsOf(ui.holds(id)).length; i++) {
          seen.moves.length = seen.toasts.length = 0;
          await buttonsOf(ui.holds(id))[i].onclick();
          pressed += 1;
          for (const { what, d } of seen.moves) {
            // (a shut studio, a sea at the wrong height, pages out of order: the rules say why)
            if (d.status === 'stage' && !(d.shut || d.sea || d.order || (what === 'studio' && seen.toasts.length))) silent.add(`${id}: ${what}`);
          }
          Object.assign(g, keep);
        }
      }
      const [k, what, , arg] = next[Math.floor(rnd() * next.length)];
      const d = what ? act(p, g, what, arg) : { set_done: 1 << k };
      assert.notEqual(d.status, 'stage', `step ${k} ${what} ${g.done}`);
      g.done |= d.set_done || 0; g.extra = d.extra || g.extra;
    }
    assert.equal(g.done, (1 << PUZZLES) - 1);
  }
  assert.ok(states > 200 && pressed > 5000, `${states} states, ${pressed} buttons`);
  assert.deepEqual([...silent], []);
  assert.deepEqual([...astray], []);
});

test('the three pages: every line that stops runs on in another page, and only a standing door is right', () => {
  const src = readFileSync(new URL('../src/game/escape-study-ui.js', import.meta.url), 'utf8');
  const joins = [...src.match(/const JOINS = \[[\s\S]*?\n\];/)[0].matchAll(/\[(\d), (\d), (\d+), (\d+)\]/g)].map((m) => m.slice(1).map(Number));
  const pages = [...src.matchAll(/ink: '#\w+', d: '([^']+)'/g)].map((m) => m[1]);
  assert.equal(pages.length, 3);
  // (both ends of each path, by walking its commands)
  const ends = pages.map((d) => d.split('M').filter(Boolean).flatMap((s) => {
    let [x, y] = s.trim().split(/[ A-Za-z]+/).map(Number);
    const first = [x, y];
    for (const [, c, rest] of s.matchAll(/([HVQL])([^A-Za-z]*)/g)) { const v = rest.trim().split(/ +/).map(Number); if (c === 'H') x = v[0]; else if (c === 'V') y = v[0]; else [x, y] = v.slice(-2); }
    return [first.join(), [x, y].join()];
  }));
  for (const [a, b, x, y] of joins) for (const i of [a, b]) assert.ok(ends[i].includes([x, y].join()), `page ${i} has no line end at ${x},${y}`);
  for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) assert.ok(joins.filter((j) => j[0] === a && j[1] === b).length >= 3, 'each two pages can be matched by eye');
});
