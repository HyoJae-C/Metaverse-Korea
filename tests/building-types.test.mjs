import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
globalThis.location ??= { hostname: 'localhost', search: '?cute=0' }; // (the 1/4 size: core/world-scale.js; the plain walls: cute-far.test.mjs has the cute ones)
const { castTypes, TYPES, VILLA, FLATS } = await import('../src/core/building-types.js');
const { DISTRICTS, MOODS } = await import('../src/core/building-moods.js');
const { SPOTS } = await import('../src/game/street-moods.js');
const { TRADES, SIGNS, BLADES, TYPE_LAYERS, signAt, bladeAt } = await import('../src/core/type-layers.js');
const { facadeOf, storeysOf } = await import('../src/core/facades.js');
const { WALLS } = await import('../src/core/wall-kinds.js');
const { STOREY_M } = await import('../src/core/world-scale.js');

function district(id) {
  const j = JSON.parse(readFileSync(new URL(`../public/regions/another-seoul/quarter/${id}.json`, import.meta.url)));
  return {
    roads: j.roads,
    buildings: j.buildings.map((f) => {
      let x = f[1], z = f[2]; const p = [[x * j.unit, z * j.unit]];
      for (let i = 3; i < f.length; i += 2) { x += f[i]; z += f[i + 1]; p.push([x * j.unit, z * j.unit]); }
      return { h: f[0] * j.storey, h0: f[0] * 3.2, p, d: id };
    }),
  };
}
const LAYERS = WALLS + TYPE_LAYERS;
const mid = (b) => [b.p.reduce((s, q) => s + q[0], 0) / b.p.length, b.p.reduce((s, q) => s + q[1], 0) / b.p.length];

for (const id of ['seongsu', 'yeonnam', 'euljiro', 'songpa']) {
  test(`${id}: the building next door is seldom the same type`, () => {
    const { buildings, roads } = district(id);
    castTypes(buildings, { roads });
    const typed = buildings.filter((b) => b.ty).map((b) => [b, ...mid(b)]);
    assert.ok(typed.length > buildings.length * 0.9);
    let same = 0, n = 0;
    for (const [b, x, z] of typed) {
      let best = null, d = 6;
      for (const [o, ox, oz] of typed) { if (o === b) continue; const e = Math.hypot(ox - x, oz - z); if (e < d) { d = e; best = o; } }
      if (best) { n += 1; if (best.ty === b.ty) same += 1; }
    }
    assert.ok(same / n < 0.15, `${same} of ${n}`);
    const used = new Set(typed.map(([b]) => b.ty));
    assert.ok(used.size >= 10, [...used].join());
    for (const [b] of typed) {
      const f = facadeOf(b), s = storeysOf(b.h);
      assert.ok((f.layer ?? f.kind) < LAYERS);
      assert.ok(b.ty !== FLATS || s >= TYPES[FLATS].from, `flats of ${s}`);
    }
  });
}

test('a building with a game shop in it is no villa or flats', () => {
  const { buildings, roads } = district('seongsu');
  const shops = buildings.filter((_, i) => i % 9 === 0).map(mid);
  castTypes(buildings, { roads, shops });
  const held = buildings.filter((b) => b.gs);
  assert.ok(held.length > 100);
  for (const b of held) assert.ok(![VILLA, FLATS].includes(b.ty), b.ty);
});

test('signs read inside their own layer', () => {
  assert.ok(STOREY_M > 0 && BLADES < 32 && LAYERS <= 32); // (the ground floor is told in the bits above 32)
  for (let i = 0; i < TRADES.length; i++) for (const [layer, ...uv] of [signAt(i), bladeAt(i)]) {
    assert.ok(layer >= SIGNS && layer <= BLADES);
    for (const v of uv) assert.ok(v >= 0 && v <= 2, uv.join());
  }
});

test('every neighbourhood kind names real types and signs', () => {
  for (const [id, m] of Object.entries(MOODS)) {
    for (const t of Object.keys(m.mix)) assert.ok(TYPES[t], id + ' ' + t);
    for (const n of m.trades) assert.ok(TRADES.some(([name]) => name === n), id + ' ' + n);
  }
  for (const m of Object.values(DISTRICTS)) assert.ok(MOODS[m], m);
  for (const m of Object.keys(SPOTS)) assert.ok(MOODS[m], m);
});

test('two neighbourhoods do not have the same streets', () => {
  const top = (mood) => { // the same plots, in one kind of neighbourhood and another
    const { buildings, roads } = district('mangwon');
    for (const b of buildings) b.mood = mood;
    castTypes(buildings, { roads });
    const n = {};
    for (const b of buildings) if (b.ty) n[b.ty] = (n[b.ty] || 0) + 1;
    return Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([t]) => t).join();
  };
  const all = Object.keys(MOODS).map(top);
  assert.ok(new Set(all).size >= all.length - 3, all.join(' | '));
});

test('walls and small things made apart are the whole building, and most of it is the small things', async () => {
  const { makeBuildings } = await import('../src/core/world.js');
  const { buildings, roads } = district('euljiro'), mats = { walls: {}, roofs: {}, shops: true };
  castTypes(buildings, { roads });
  const some = buildings.slice(0, 300), count = (part) => { const m = makeBuildings(some, false, mats, part); return (m.walls?.geometry.index.count || 0) + (m.roofs?.geometry.index.count || 0); };
  const all = count('all'), big = count('big'), fine = count('fine');
  assert.equal(big + fine, all);
  assert.ok(big / 3 / some.length < 24, `${big / 3 / some.length} triangles a building from afar`);
});
