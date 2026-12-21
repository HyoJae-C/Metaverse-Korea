// The Midnight Masquerade (잠실 방탈출): its rules (core/escape-masque-rules.js),
// the server's copy (supabase/210_escape_masque.sql), its words and its floor plan.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rules, makePuzzle, act, cluesFor, NEED, PUZZLES, SIGNS, GUESTS, looksAt, SWAP_AT, N } from '../src/core/escape-masque-rules.js';
import { readyIn } from '../src/core/escape-rules.js';

let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const ALL = (1 << PUZZLES) - 1;
const fits = (g, signs) => signs.every((s) => g[s.attr] === s.val);

test('every team gets one guest the true signs fit, and a plant among the signs', () => {
  for (let i = 0; i < 3000; i++) {
    const p = makePuzzle(rnd), c = cluesFor(p, ALL, 0, 1, {});
    // 0: one coat bears the seal
    assert.equal(c.tags.filter((t) => t === c.seal).length, 1);
    assert.equal(c.tags[p.ans[0]], c.seal);
    // 1: six tiles, each beside the last, from the south row
    assert.equal(new Set(c.waltz).size, 6);
    assert.ok(c.waltz[0] >= N * (N - 1));
    for (let k = 1; k < 6; k++) { const a = c.waltz[k - 1], b = c.waltz[k]; assert.equal(Math.abs((a % N) - (b % N)) + Math.abs(Math.floor(a / N) - Math.floor(b / N)), 1); }
    // the ten can be told apart by mask and plume, on the card and on the floor
    assert.equal(new Set(c.looks.map((l) => l.mask + l.feather)).size, GUESTS);
    // 9, 10: the true signs fit one guest, the plant has the other wax and does not fit them
    assert.equal(c.found.length, 5);
    const real = c.found.filter((s) => s.wax === 'red'), fake = c.found.filter((s) => s.wax !== 'red');
    assert.deepEqual(fake.map((s) => s.attr), [p.fake]);
    assert.notEqual(p.fake, 'feather');
    assert.deepEqual(c.guests.map((g, k) => (fits(g, real) ? k : -1)).filter((k) => k >= 0), [p.c]);
    assert.ok(!fits(c.guests[p.c], fake));
    // 11: the trades are between two dancers; a guest's look is someone's at every minute
    for (const [a, b] of p.swaps) assert.ok(a !== b);
    const late = looksAt(c.looks, p.swaps, 45);
    assert.equal(new Set(late.map((l) => l.mask + l.feather)).size, GUESTS);
    assert.deepEqual(looksAt(c.looks, p.swaps, SWAP_AT[0] - 1), c.looks);
  }
});

// The whole game, alone, by the rules: what is worn and carried, and the wrong moves.
test('a game can be played from the coat check to midnight', () => {
  const p = makePuzzle(rnd);
  let g = { done: 0, extra: {}, me: 0, n: 1, now: 0 };
  const go = (what, arg = {}) => {
    const j = act(p, g, what, arg);
    assert.ok(j && j.status !== 'stage', `${what} ${JSON.stringify(arg)} → ${JSON.stringify(j)}`);
    g = { ...g, done: g.done | (j.set_done || 0), extra: j.extra || g.extra };
    return j;
  };
  const stage = (what, arg = {}) => assert.equal(act(p, g, what, arg)?.status, 'stage', what + ' ' + JSON.stringify(arg));
  assert.ok(act(p, g, 'pocket', { i: (p.ans[0] + 1) % 9 }).wrong);
  go('pocket', { i: p.ans[0] });
  stage('step', { cell: p.waltz[0] }); // (no mask on)
  stage('take', { what: 'tray' });
  go('wear', { kind: 'silver' });
  go('step', { cell: p.waltz[0] }); go('step', { cell: p.waltz[1] });
  assert.ok(act(p, g, 'step', { cell: p.waltz[3] }).missed, 'out of step: from the first again');
  g.extra = { ...g.extra, st: 0 };
  for (const cell of p.waltz) go('step', { cell });
  assert.ok(g.extra.items.includes('gold'));
  go('take', { what: 'tray' });
  stage('serve', { n: p.served }); // (the tray in the bag does nothing)
  assert.ok(act(p, g, 'serve', { hand: 'tray', n: p.served + 1 }).wrong);
  go('serve', { hand: 'tray', n: p.served });
  stage('take', { what: 'g1' }); // (the balcony's: in the gold mask)
  go('take', { what: 'knife' }); go('take', { what: 'g0' }); go('take', { what: 'g2' });
  go('wear', { kind: 'gold' });
  go('take', { what: 'g1' });
  assert.deepEqual(cluesFor(p, g.done, 0, 1, g).fans, p.fans, 'the lady\'s fan, seen in the gold mask');
  go('trace');
  go('cut', { hand: 'knife', tier: p.fans[0], slice: p.fans[1] });
  stage('place', { hand: 'g0', at: 0 }); // (the machine room is shut)
  go('unlock', { hand: 'key' });
  const wrongWay = [1, 2, 0].map((a) => 'g' + p.axles[a]);
  wrongWay.forEach((gk, at) => go('place', { hand: gk, at }));
  const bad = act(p, g, 'crank');
  assert.ok(bad.wrong);
  g.extra = bad.extra;
  assert.deepEqual(g.extra.placed, [null, null, null], 'the gears come off into the bag');
  p.axles.forEach((k, at) => go('place', { hand: 'g' + k, at }));
  go('crank');
  go('wind', { n: p.wraps });
  go('search', { i: p.table });
  go('fake', { attr: p.fake });
  go('name', { i: p.c });
  stage('accuse', { d: p.c }); // (the card in the bag does nothing)
  assert.ok(act(p, g, 'accuse', { hand: 'card', d: (p.c + 1) % GUESTS }).penalty_ms > 0);
  const out = go('accuse', { hand: 'card', d: p.c });
  assert.ok(out.open);
  assert.equal(g.done, ALL);
});

test('the rules fit the frame, and the server has the same numbers', () => {
  assert.equal(NEED.length, PUZZLES);
  assert.deepEqual(rules.locks, []);
  assert.ok(rules.mins === 45 && rules.hints === 6 && rules.fire === 4);
  assert.deepEqual(SIGNS.map(([, k]) => k), [0, 3, 5, 7, 8]);
  let done = 0;
  for (let i = 0; i < PUZZLES; i++) { const k = [...Array(PUZZLES).keys()].find((x) => readyIn(NEED, done, x)); assert.notEqual(k, undefined); done |= 1 << k; }
  assert.equal(done, ALL);
  const sql = readFileSync(new URL('../supabase/210_escape_masque.sql', import.meta.url), 'utf8');
  assert.ok(sql.includes(`values ('masque', ${PUZZLES}, array[${NEED.join(', ')}], array[]::int[], ${rules.mins}, ${rules.mins}, ${rules.hints}, ${rules.fee}, true)`));
  assert.ok(sql.includes(`need int[] := array[${NEED.join(', ')}];`), 'the act function\'s own copy of NEED');
  for (const f of ['escape_make_masque()', 'escape_clue_masque(r public.escape_runs, me int, away int[])', 'escape_act_masque(r public.escape_runs, me int, what text, arg jsonb)']) {
    assert.ok(sql.includes('function public.' + f), f);
    assert.ok(sql.includes('revoke all on function public.' + f.replace(/\(.*\)/, '(')), 'revoked: ' + f);
  }
  assert.ok(!/ops_only\s*=\s*false/.test(sql.replace(/^--.*$/gm, '')), 'not opened by this file');
  const moves = [...readFileSync(new URL('../src/core/escape-masque-rules.js', import.meta.url), 'utf8').matchAll(/case '(\w+)':/g)].map((m) => m[1]);
  for (const m of moves) assert.ok(sql.includes(`when '${m}' then`), 'the server knows ' + m);
});

test('the room\'s words come with it, in Korean, English, Chinese and Japanese', async () => {
  const S = {};
  for (const l of ['en', 'ko', 'zh', 'ja']) S[l] = (await import(`../src/i18n/escape/masque/${l}.js`)).default;
  const { ESCAPE_ROOMS } = await import('../src/core/escape-rules.js');
  const strings = (await ESCAPE_ROOMS.masque.load()).strings;
  assert.deepEqual(Object.keys(await strings('ja')).sort(), ['en', 'ja']);
  assert.ok((await strings('zht')).zh['escape.masque.brief'], 'Taiwan reads the Chinese');
  const { MASQUE_LAYOUT } = await import('../src/core/escape-masque.js');
  const need = [...MASQUE_LAYOUT.props.map((q) => 'escape.masque.prop.' + q.id), 'escape.masque.brief', 'escape.masque.story', 'escape.masque.failText',
    ...Array.from({ length: PUZZLES }, (_, k) => ['puz.', 'hint.how.', 'next.'].map((x) => `escape.masque.${x}${k}`)).flat()];
  for (const k of need) assert.ok(S.en[k], k);
  const ui = readFileSync(new URL('../src/game/escape-masque-ui.js', import.meta.url), 'utf8');
  for (const [, k] of ui.matchAll(/'(ui\.[a-zA-Z.]+[a-zA-Z0-9])'/g)) assert.ok(S.en['escape.masque.' + k], 'a word the screens use: ' + k);
  for (const l of ['ko', 'zh', 'ja']) {
    assert.deepEqual(Object.keys(S[l]).sort(), Object.keys(S.en).sort(), l);
    for (const [k, v] of Object.entries(S.en)) for (const m of v.match(/\{\w+\}/g) || []) assert.ok(S[l][k].includes(m), `${l} ${k} keeps ${m}`);
  }
  const { STRINGS } = await import('../src/i18n/strings.js');
  for (const l of ['en', 'ko', 'ja', 'zh', 'es', 'fr', 'id', 'th', 'vi', 'pt', 'ar']) assert.ok(STRINGS[l]['escape.masque.title'], `the title is in the ${l} language file`);
});

// The checks every room gets before it opens (see tests/escape-study.test.mjs).
const buildRoom = async () => {
  const ctx2d = new Proxy({}, { get: (o, k) => (k === 'measureText' ? () => ({ width: 10 }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : k === 'getImageData' ? () => ({ data: new Uint8ClampedArray(4) }) : () => {}), set: () => true });
  globalThis.document ||= { createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => ctx2d }) };
  const THREE = await import('three');
  const M = await import('../src/core/escape-masque.js');
  const built = M.buildEscapeMasque({}, M.ROOM_ESCAPE_MASQUE, { x: 0, z: 20 });
  return { THREE, built, ...M };
};
// (a spot in the middle of each place: lobby, cloakroom, ballroom, kitchen, machine room)
const ZONE_MIDS = [{ x: 0, z: 17.5 }, { x: 0, z: 10.5 }, { x: 0, z: -2 }, { x: 0, z: -14 }, { x: 0, z: -19 }];

test('no two faces of different colours lie in one plane (they flicker)', async () => {
  const { THREE, built, MASQUE_LAYOUT: L } = await buildRoom();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  const found = new Map();
  // (seen from each place in turn: what one place hides, another shows)
  for (const w of [L.in, ...ZONE_MIDS]) {
    for (let i = 0; i < 5; i++) built.tick(0.1, { x: w.x, z: w.z });
    built.scene.updateMatrixWorld(true);
    const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
    const planes = new Map();
    built.scene.traverse((m) => {
      if (!m.isMesh || m.isInstancedMesh || !shown(m) || !m.geometry.attributes.position) return; // (the dance floor's tiles are instanced, 12 mm up)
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

test('every thing can be walked to, the doormen stand in the way until let by, and no walk leaves the rooms', async () => {
  const { built, MASQUE_LAYOUT: L, BALCONY } = await buildRoom();
  const { CollisionMap } = await import('../src/core/collision.js');
  const step = 0.1, key = (i, j) => i + ',' + j;
  // (the room's own box stops a walk at its outer walls, as the game's does: core/interior.js)
  const box = (x, z) => Math.abs(x) > 8 - 0.35 || Math.abs(z) > 21 - 0.35;
  const walk = (cols, sx, sz) => {
    const m0 = new CollisionMap(cols), map = { blocked: (x, z, r) => box(x, z) || m0.blocked(x, z, r) }, seen = new Set(), todo = [];
    const at = [Math.round(sx / step), Math.round(sz / step)];
    if (!map.blocked(sx, sz, 0.35)) { seen.add(key(...at)); todo.push(at); }
    while (todo.length) {
      const [i, j] = todo.pop();
      assert.ok(Math.abs(i * step) < 7.7 && Math.abs(j * step) < 20.7, `a walk leaves the rooms at ${(i * step).toFixed(1)}, ${(j * step).toFixed(1)}`);
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!seen.has(key(i + di, j + dj)) && !map.blocked((i + di) * step, (j + dj) * step, 0.35)) { seen.add(key(i + di, j + dj)); todo.push([i + di, j + dj]); }
    }
    return seen;
  };
  const reach = (w, x, z) => { for (let an = 0; an < 24; an++) for (const r of [0.6, 0.9, 1.2, 1.5]) if (w.has(key(Math.round((x + Math.cos(an * Math.PI / 12) * r) / step), Math.round((z + Math.sin(an * Math.PI / 12) * r) / step)))) return true; return false; };
  // every door open, every doorman by (the balcony is up its stairs: walked as part of the floor plan)
  const open = walk(built.colliders.filter((c) => !c.off), L.in.x, L.in.z);
  for (const q of L.props) assert.ok(reach(open, q.x, q.z), q.id + ' can be walked to');
  // shut: from the cloakroom, not into the ballroom past the doorman
  const shut = walk(built.colliders, L.in.x, L.in.z);
  assert.ok(reach(shut, L.props.find((q) => q.id === 'coats').x, L.props.find((q) => q.id === 'coats').z), 'the coats, before any mask');
  assert.ok(!reach(shut, 1.6, -2.2), 'the doorman keeps the ballroom');
  // each gate on its own: let by, the next place opens and no further
  const gate = (pass, x, z) => { built.escape.set({ pass, open: [false, false, false, false] }); return reach(walk(built.colliders, L.in.x, L.in.z), x, z); };
  assert.ok(gate({ ball: true, vip: false, staff: false }, 1.6, -2.2), 'in a mask, onto the dance floor');
  assert.ok(!gate({ ball: true, vip: false, staff: false }, 0.6, -14), 'not into the kitchen yet');
  assert.ok(gate({ ball: true, vip: false, staff: true }, 0.6, -14), 'with the tray, into the kitchen');
  assert.ok(!gate({ ball: true, vip: false, staff: true }, 0.4, -19.4), 'the machine room is locked');
  built.escape.set({ pass: { ball: true, vip: false, staff: true }, open: [false, false, false, true] });
  assert.ok(reach(walk(built.colliders, L.in.x, L.in.z), 0.4, -19.4), 'unlocked, into the machine room');
  built.escape.set({ pass: { ball: false, vip: false, staff: false }, open: [false, false, false, false] });
  // the balcony's floor is up: what stands on it stands on its floor
  for (const id of ['glasses', 'fans', 'glitter', 'planter', 'vipsofa']) {
    const q = L.props.find((x) => x.id === id);
    assert.ok(q.x >= BALCONY.x1 - 0.2 && q.x <= BALCONY.x2 && q.z >= BALCONY.z1 && q.z <= BALCONY.z2, id + ' on the balcony');
  }
});
