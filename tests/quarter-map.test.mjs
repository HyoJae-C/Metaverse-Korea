import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { applyQuarter, isPlain, moveShops, unpackBuilding, QUARTER_DISTRICTS } from '../src/game/quarter-map.js';
import { ddpMoves } from '../src/game/quarter-sites.js';
import { santaPath, pathLength } from '../src/core/santa-hunt.js';

const R = new URL('../public/regions/another-seoul/', import.meta.url);
const load = (f) => JSON.parse(readFileSync(new URL(f, R)));
const region = load('region.json');

test('a packed building opens to its corners, storeys and district', () => {
  const b = unpackBuilding([3, 20, 40, 40, 0, 0, 20], { unit: 0.05, storey: 0.825 }, 'x');
  assert.deepEqual(b.p, [[1, 2], [3, 2], [3, 3]]);
  assert.ok(Math.abs(b.h - 2.475) < 1e-9);
  assert.equal(b.d, 'x');
});

test('bukchon: hanok on the real plots; the homes you walk into stay', () => {
  const d = region.districts.find((x) => x.id === 'bukchon');
  const m = load(d.map), q = load('quarter/bukchon.json'), [ox, oz] = d.offset;
  const shift = (l) => (l || []).map((x) => ({ ...x, ...(x.p ? { p: x.p.map(([a, b]) => [Math.round((a + ox) * 10) / 10, Math.round((b + oz) * 10) / 10]) } : { x: x.x + ox, z: x.z + oz }), d: 'bukchon' }));
  const map = { buildings: shift(m.buildings), roads: shift(m.roads), blockers: shift(m.blockers), landmarks: shift(m.landmarks) };
  applyQuarter(map, 'bukchon', q, d.offset);
  assert.equal(map.buildings.filter((b) => b.visit).length, 3);
  assert.equal(map.buildings.filter((b) => b.hk).length, q.hanok.length);
  assert.equal(map.blockers.length, q.keepBlockers.length); // (each home's walls, and the Open House's)
  assert.ok(map.landmarks.some((l) => l.type === 'openhouse') && !map.landmarks.some((l) => l.type === 'lanewalls'));
  assert.equal(map.buildings.filter((b) => b.shop).length, Object.keys(q.stores).filter((k) => q.stores[k].length).length);
});

for (const id of QUARTER_DISTRICTS.filter((x) => x !== 'bukchon')) {
  test(`${id}: real blocks replace the made ones, landmarks' own stay`, () => {
    const d = region.districts.find((x) => x.id === id);
    const m = load(d.map), q = load(`quarter/${id}.json`);
    const tag = (l) => l.map((x) => ({ ...x, d: id }));
    const map = { buildings: [...tag(m.buildings).map((b) => ({ ...b, p: b.p.map(([x, z]) => [x + d.offset[0], z + d.offset[1]]) })), { p: [[0, 0]], h: 1, d: 'other' }], roads: [...tag(m.roads).map((r) => ({ ...r, p: r.p.map(([x, z]) => [x + d.offset[0], z + d.offset[1]]) })), { k: 'primary', w: 9, p: [[0, 0], [1, 1]], d: 'other' }] };
    applyQuarter(map, id, q, d.offset);
    assert.equal(map.buildings.length, m.buildings.filter((b) => !isPlain(b)).length + 1 + (q.rooms?.length || 0) + q.buildings.length);
    assert.ok(map.roads.some((r) => r.d === 'other'));
    assert.equal(map.roads.filter((r) => r.d === id && r.k === 'walk').length >= q.keepRoads.length, true);
    const own = map.roads.filter((r) => r.d === id && r.k !== 'walk' && !q.roads.some((s) => s.p === r.p)); // today's streets still there: its own places' only
    assert.equal(own.length, m.roads.filter((r) => r.k !== 'walk' && !isPlain(r)).length - (q.dropRoads?.length || 0) + (q.keepStreets?.length || 0));
    for (const b of map.buildings) for (const [x, z] of b.p) assert.ok(Number.isFinite(x) && Number.isFinite(z));
  });

  test(`${id}: no two shops share a spot, and each stays near its own`, () => {
    const q = load(`quarter/${id}.json`), stores = load('stores.json').stores;
    const was = new Map(stores.map((s) => [s.id, s.at]));
    moveShops(stores, q.stores);
    const all = Object.values(q.stores).flat();
    all.forEach((a, i) => all.slice(i + 1).forEach((b) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 1.2, `${a} ${b}`)));
    // (Seongsu's shops may also have moved closer to its square)
    const toSquare = ([x, z]) => (id === 'seongsu' ? Math.hypot(x + 25, z - 33) : 0);
    for (const s of stores) if (q.stores[s.id]) assert.ok(Math.hypot(s.at[0] - was.get(s.id)[0], s.at[1] - was.get(s.id)[1]) < 20 || toSquare(s.at) < toSquare(was.get(s.id)), s.id);
  });
}

test('a gallery out in the park keeps its own building, smaller, its door on the wall', () => {
  const q = load('quarter/seongsu.json'), m = load(region.districts.find((x) => x.id === 'seongsu').map);
  const map = { buildings: m.buildings.map((b) => ({ ...b, d: 'seongsu' })), roads: m.roads.map((r) => ({ ...r, d: 'seongsu' })), landmarks: [], blockers: [] };
  applyQuarter(map, 'seongsu', q);
  assert.equal(q.rooms.length, 4);
  for (const [, storeys, , [x, z]] of q.rooms) {
    const near = map.buildings.filter((b) => b.p.some(([a, c]) => Math.hypot(a - x, c - z) < 8));
    assert.ok(near.length && near.some((b) => Math.abs(b.h - storeys * q.storey) < 1e-9), `${x}, ${z}`);
  }
});

test('Seongsu Square is its southern row, with real blocks and most of the shops round it', () => {
  const q = load('quarter/seongsu.json'), m = load(region.districts.find((x) => x.id === 'seongsu').map), own = (o) => ({ ...o, d: 'seongsu' });
  const map = { buildings: m.buildings.map(own), roads: m.roads.map(own), areas: m.areas.map(own), landmarks: [], blockers: [] };
  applyQuarter(map, 'seongsu', q);
  const square = map.areas.find((a) => a.k === 'plaza' && a.p.length === 7).p, mid = (p) => [0, 1].map((k) => p.reduce((n, c) => n + c[k], 0) / p.length);
  const inside = ([x, z], p) => p.reduce((on, [ax, az], i) => { const [bx, bz] = p[(i || p.length) - 1]; return (az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax ? !on : on; }, false);
  assert.ok(!map.buildings.some((b) => inside(mid(b.p), square)), 'nothing built on it');
  const sq = ddpMoves({}, { exits: {}, stores: {}, zones: {}, stamps: {} }).zones([{ id: 'A-1' }])[0];
  for (const at of [[-4, 42], [-29.6, 30.6], ...[sq.tree, sq.voteAt, ...sq.boardsAt.map(([, x, z]) => [x, z])]]) assert.ok(inside(at, square), 'the start, the signpost, the tree and the boards are on it');
  // Off the lanes, and never "read the board" and "hang an ornament" from one spot.
  const lane = ([x, z]) => map.roads.some((r) => r.p.some(([bx, bz], i) => { if (!i) return false; const [ax, az] = r.p[i - 1], dx = bx - ax, dz = bz - az, k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * k, z - az - dz * k) < (r.w || 2) / 2; }));
  for (const [, x, z, ry] of sq.boardsAt.concat([['vote', ...sq.voteAt]])) {
    for (const s of [-0.5, 0, 0.5]) assert.ok(!lane([x + Math.cos(ry) * s, z - Math.sin(ry) * s]), `a board on a lane at ${x}, ${z}`);
    assert.ok(Math.hypot(x - sq.tree[0], z - sq.tree[1]) > 5, 'a board too close to the tree');
  }
  assert.ok(!lane(sq.tree));
  assert.ok(map.buildings.filter((b) => { const [x, z] = mid(b.p); return x > -56 && x < 6 && z > -2 && z < 34 && !inside([x, z], square); }).length > 12);
  assert.ok(Object.values(q.stores).filter(([[x, z]]) => Math.hypot(x + 25, z - 33) < 40).length >= 25);
});

test('World Food Street, where Santa walks, is on the real street at the 1/4 size too', () => {
  const line = santaPath(load('quarter/itaewon.json').roads, 'World Food Street');
  assert.ok(line && pathLength(line) > 25);
});
