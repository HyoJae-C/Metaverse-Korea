import test from 'node:test';
import assert from 'node:assert/strict';
import { makePuzzle, cluesFor, check, traceLight, ready, NEED, GANGNAM, PRESS } from '../src/core/escape-gangnam-rules.js';

// A seeded random, so a failure can be replayed.
const seeded = (s) => () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);

test('gangnam: every answer checks, for many teams', () => {
  for (let s = 1; s <= 300; s++) {
    const p = makePuzzle(seeded(s));
    for (let k = 0; k < GANGNAM.puzzles; k++) assert.equal(check(p, k, p.ans[k]).right, true, `seed ${s} puzzle ${k}`);
    assert.equal(check(p, 0, '0000').right, p.ans[0] === '0000');
  }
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

test('gangnam: a wrong real painting costs time, more in a team', () => {
  const p = makePuzzle(seeded(7));
  const wrong = p.paintings.find((x) => !x.real).shape;
  assert.deepEqual(check(p, 6, wrong, { n: 1 }), { right: false, penalty_ms: 60000, lock_ms: 10000 });
  assert.equal(check(p, 6, wrong, { n: 3 }).penalty_ms, 120000);
  assert.equal(check(p, 0, 'x', { n: 3 }).penalty_ms, 0);
  assert.equal(GANGNAM.mins(1), 35);
  assert.equal(GANGNAM.mins(2), 30);
  assert.deepEqual(PRESS.map((x) => x.k), [1, 6, 10]);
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
  const step = 0.25, seen = new Set(), todo = [[0, R.d / 2 - 1.2]];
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
  const rooms = new Set([...seen].map((s) => s.split(',').map((v) => v * step)).map(([x, z]) => zoneOf(x, z)));
  for (const name of Object.keys(ZONES)) assert.ok(rooms.has(name), name + ' can be walked to');
  // Every door within 6 m of the hall's middle (one player alone does not spend the clock walking).
  for (const d of Object.values(L.doors)) assert.ok(Math.hypot(d.x, d.z - 1) <= 8.1);
});
