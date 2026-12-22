import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Han River parks laid straight on the street (game/han-parks.js, core/han-park.js).
// The builders draw their signs on a canvas: a do-nothing one is enough here.
const ctx = new Proxy({}, { get: (o, k) => (k === 'measureText' ? () => ({ width: 100 }) : k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };

const { buildHanPark } = await import('../src/core/han-park.js');
const { CollisionMap, pointInPoly } = await import('../src/core/collision.js');
const { onWater, DuckRide } = await import('../src/core/duck-boat.js');
const { createHanParks } = await import('../src/game/han-parks.js');
const read = (f) => JSON.parse(readFileSync(new URL('../public/regions/another-seoul/' + f, import.meta.url)));
const stores = read('stores.json').stores;
const region = read('region.json');
const R = 0.35; // about a player

// Every park laid on the street: [store, landmark (world metres), district map].
const streetParks = region.districts.flatMap((d) => {
  const map = read(d.map);
  return (map.landmarks || []).filter((l) => l.type === 'hanpark').map((l) => ({ l: { ...l, x: l.x + d.offset[0], z: l.z + d.offset[1] }, map, d, store: stores.find((s) => s.id === l.store) }));
});

test('Banpo is laid on the street: no room, no door, no open-air overlay', () => {
  const banpo = streetParks.find((p) => p.store?.id === 'banpo-hangang');
  assert.ok(banpo, 'its hanpark landmark');
  assert.equal(banpo.store.open, undefined, 'not the old room drawn over the street');
  assert.equal(banpo.store.hanpark, true);
});

for (const { l, store, map, d } of streetParks) {
  test(`${store.id}: everything has room, on land or on its pier, and each spot can be reached`, () => {
    const b = buildHanPark(store, l.layout);
    const col = new CollisionMap(b.colliders);
    const [x0, z0, x1, z1] = l.bounds;
    const inside = (x, z) => x > x0 && x < x1 && z > z0 && z < z1;
    const onPier = (x, z) => b.decks.some((p) => pointInPoly(x, z, p));
    // Where you stand to do things: on land (z > 0) or the pier, not in a wall.
    // (A park without a kiosk has no ramen machine; one without fishing, no fish buyer.)
    const spots = [...b.fishing.map((f) => ['fish', f]), ...(l.layout.kiosk ? [['ramen', b.ramen]] : []), ...(l.layout.fishBuy ? [['fish buyer', b.fishBuy]] : []), ...b.products.map((p) => [p.product.id, p.pos]), ...b.seats.map((s, i) => ['stand ' + i, { x: s.stand[0], z: s.stand[1] }])];
    for (const [what, q] of spots) {
      assert.ok(q && inside(q.x, q.z), `${what} in the park`);
      assert.ok(q.z > 0.3 || onPier(q.x, q.z), `${what} on land (${q.x.toFixed(1)}, ${q.z.toFixed(1)})`);
      assert.ok(!col.blocked(q.x, q.z, R), `${what} not in a wall (${q.x.toFixed(1)}, ${q.z.toFixed(1)})`);
    }
    // The goods on the counters can each be looked at: none blocked, kiosk and stalls all there.
    assert.equal(b.products.filter((p) => p.product.kiosk).length, Math.min(3, store.products.filter((p) => p.kiosk).length));
    assert.equal(b.vendors.length, store.market?.stalls.length || 0, 'a seller at each stall');
    assert.ok(b.fishing.filter((f) => f.lucky).length === (b.fishing.length ? 1 : 0), 'one lucky spot (where there is fishing)');
    // The boats stay on their water, off the pier, and come home.
    if (b.ducks.length) {
      for (const dk of b.ducks) assert.ok(dk.home.z < -1, 'moored on the water');
      for (const [x, z] of [[-200, -5], [200, -30], [b.ducks[0].home.x, 5]]) {
        const [wx, wz] = onWater(x, z, b.duckArea);
        assert.ok(wz <= b.duckArea.water.maxZ && wx >= b.duckArea.water.minX, 'on the water');
      }
      const ride = new DuckRide(b.ducks[0].home, 60, b.duckArea);
      for (let i = 0; i < 300; i++) ride.steer(-1, -1, 0.05);
      ride.goBack();
      for (let i = 0; i < 2000 && !ride.docked; i++) ride.steer(0, 0, 0.05);
      assert.ok(ride.docked, 'pedals itself back to the dock');
    }
  });

  test(`${store.id}: it sits on its district's bank, clear of roads, buildings and the bridge`, () => {
    const b = buildHanPark(store, l.layout);
    const c = Math.cos(l.ry), s = Math.sin(l.ry);
    const toWorld = ([x, z]) => [l.x - d.offset[0] + x * c + z * s, l.z - d.offset[1] - x * s + z * c]; // (the district's own metres)
    const roadHit = (x, z, r) => map.roads.some((rd) => rd.k !== 'walk' && rd.p.some((q, i) => i > 0 && segDist(x, z, rd.p[i - 1], q) < rd.w / 2 + r));
    for (const k of b.colliders) for (const q of k.p) {
      const [x, z] = toWorld(q);
      assert.ok(!roadHit(x, z, 0.2), `a keep-out box on a road at (${q[0].toFixed(1)}, ${q[1].toFixed(1)})`);
      assert.ok(!map.buildings.some((bd) => pointInPoly(x, z, bd.p)), 'not in a building');
    }
    // A taxi or the map drops you in the park, where you can stand.
    const [ax, az] = [store.at[0] - d.offset[0], store.at[1] - d.offset[1]];
    const [alx, alz] = [(ax - (l.x - d.offset[0])) * c - (az - (l.z - d.offset[1])) * s, (ax - (l.x - d.offset[0])) * s + (az - (l.z - d.offset[1])) * c];
    const [bx0, bz0, bx1, bz1] = l.bounds;
    assert.ok(alx > bx0 && alx < bx1 && alz > 0 && alz < bz1, `dropped in the park (${alx.toFixed(1)}, ${alz.toFixed(1)})`);
    assert.ok(!map.buildings.some((bd) => pointInPoly(ax, az, bd.p)) && !b.colliders.some((k) => pointInPoly(alx, alz, k.p)), 'where you can stand');
    // You can step onto the pier from the bank: the river's edge doesn't block its deck.
    if (b.decks.length) {
      // (the river's blockers: the district's own and the region's water between districts, in world metres)
      const shift = (p) => p.map(([x, z]) => [x + d.offset[0], z + d.offset[1]]);
      const river = [...(map.blockers || []).map((bk) => ({ p: shift(bk.p) })), ...(region.water || []).flatMap((w) => (w.blockers || [w]).map((bk) => ({ p: bk.p || bk })))];
      const W = (q) => shift([toWorld(q)])[0];
      const world = new CollisionMap(river);
      for (const p of b.decks) world.addDeck(p.map(W));
      world.add(b.colliders.map((k) => ({ p: k.p.map(W) })));
      const px = l.layout.pier.x;
      for (let z = 1; z > -l.layout.pier.len + 0.6; z -= 0.5) { const [x, wz] = W([px, z]); assert.ok(!world.blocked(x, wz, R), `on the pier at z ${z}`); }
      const [ox, oz] = W([px + 6, -3]);
      assert.ok(world.blocked(ox, oz, R), 'off the pier is still the river');
    }
  });
}

test('the stamps in the Han River parks stand on their land, clear of what the park builds', async () => {
  const { STAMPS } = await import('../src/data/stamps.js');
  const found = new Set();
  for (const { l, store } of streetParks) {
    const b = buildHanPark(store, l.layout);
    const col = new CollisionMap(b.colliders);
    const c = Math.cos(l.ry), sn = Math.sin(l.ry);
    const local = (x, z) => { const dx = x - l.x, dz = z - l.z; return [dx * c - dz * sn, dx * sn + dz * c]; };
    const [x0, z0, x1, z1] = l.bounds;
    for (const st of STAMPS.filter((q) => Array.isArray(q.place?.at))) {
      const [lx, lz] = local(...st.place.at);
      if (!(lx > x0 && lx < x1 && lz > z0 && lz < z1)) continue;
      found.add(st.id);
      const ry = st.place.ry || 0, [ux, uz] = local(st.place.at[0] + Math.sin(ry) * 0.9, st.place.at[1] + Math.cos(ry) * 0.9);
      assert.ok(lz > 0.5 && uz > 0.5, `${st.id} on land (${lx.toFixed(1)}, ${lz.toFixed(1)})`);
      assert.ok(!col.blocked(lx, lz, 0.45) && !col.blocked(ux, uz, 0.35), `${st.id} clear of the park's things`);
    }
  }
  for (const id of ['hangang', 'drone-show', 'banpo-jamwon', 'yeouido', 'mangwon-pier']) assert.ok(found.has(id), `${id} in its park`);
});

test('Ttukseom has the drone show: its barge out on the river, clear of the duck boats; no other park has one', async () => {
  const { BARGE } = await import('../src/core/drone-show.js');
  for (const { l, store } of streetParks) {
    const b = buildHanPark(store, l.layout);
    assert.equal(!!b.show, store.id === 'ttukseom-hangang', store.id);
    if (!b.show) continue;
    const D = l.layout.drones, bx = D.x + BARGE.x, bz = BARGE.z + 4, w = b.duckArea.water;
    assert.ok(bz + BARGE.d / 2 < -20, 'well out on the water');
    assert.ok(bx + BARGE.w / 2 < w.minX - 5 || bx - BARGE.w / 2 > w.maxX + 5 || bz + BARGE.d / 2 < w.minZ - 5, 'away from the duck boats');
    const [x0, , x1] = l.bounds, lawn = D.mats.map((m) => [D.x + m.x, m.z + 4]);
    for (const [x, z] of lawn) assert.ok(x > x0 && x < x1 && z > 1 && z < 11, 'the watchers sit on the lawn');
  }
});

function segDist(x, z, [ax, az], [bx, bz]) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  const t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
  return Math.hypot(ax + t * dx - x, az + t * dz - z);
}

test('a park on the street turns its spots into the street\'s metres, and back', () => {
  const l = { type: 'hanpark', store: 'p', x: 100, z: -50, ry: 0.7, bounds: [-10, -10, 10, 10], layout: {} };
  const hp = createHanParks({ landmarks: [l], store: () => ({ id: 'p' }) });
  for (const [x, z] of [[0, 0], [3, -4], [-7.5, 2]]) {
    const [wx, wz] = hp.toWorld(hp.parks[0], x, z), [lx, lz] = hp.toLocal(hp.parks[0], wx, wz);
    assert.ok(Math.abs(lx - x) < 1e-9 && Math.abs(lz - z) < 1e-9);
  }
  // Like three.js: the park's +x (along the bank) turned by ry.
  const [ax, az] = hp.toWorld(hp.parks[0], 1, 0);
  assert.ok(Math.abs(ax - 100 - Math.cos(0.7)) < 1e-9 && Math.abs(az + 50 + Math.sin(0.7)) < 1e-9);
});

test('a deck lets you walk over what was there before, but not over what comes after', () => {
  const col = new CollisionMap([{ p: [[0, 0], [10, 0], [10, 10], [0, 10]] }]);
  assert.ok(col.blocked(5, 5, 0.3));
  col.addDeck([[4, -1], [6, -1], [6, 11], [4, 11]]);
  assert.ok(!col.blocked(5, 5, 0.3), 'on the deck');
  col.add([{ p: [[4.9, 4.9], [5.1, 4.9], [5.1, 5.1], [4.9, 5.1]] }]);
  assert.ok(col.blocked(5, 5, 0.3), 'a post put on the deck later still counts');
  assert.ok(col.blocked(8, 5, 0.3), 'beside the deck: still blocked');
});

test('a bridge of the base map that lands on a park is not walled off by its railing, lamps or benches', async () => {
  const { loadRegionMap } = await import('../src/core/districts.js');
  const { clearBridges } = await import('../src/game/han-parks.js');
  const map = await loadRegionMap(region, async (f) => read(f));
  const solid = new CollisionMap(map.buildings.filter((b) => !b.visit).concat(map.blockers));
  for (const d of map.decks) solid.addDeck(d);
  let landings = 0;
  for (const { l, store } of streetParks) {
    const c = Math.cos(l.ry || 0), s = Math.sin(l.ry || 0);
    const toLocal = ([x, z]) => { const dx = x - l.x, dz = z - l.z; return [dx * c - dz * s, dx * s + dz * c]; };
    const toWorld = ([x, z]) => [l.x + x * c + z * s, l.z - x * s + z * c];
    const decks = map.decks.map((d) => d.map(toLocal));
    const b = buildHanPark(store, clearBridges(l.layout || {}, decks));
    const col = new CollisionMap(b.colliders.map((q) => ({ p: q.p.map(toWorld) })));
    for (const d of decks) {
      // The deck's middle at v (across the bank), or null where it isn't.
      const mid = (v) => { const us = []; for (let i = 0; i < d.length; i++) { const [ax, az] = d[i], [bx, bz] = d[(i + 1) % d.length]; if ((az - v) * (bz - v) <= 0 && az !== bz) us.push(ax + ((v - az) / (bz - az)) * (bx - ax)); } return us.length > 1 ? (Math.min(...us) + Math.max(...us)) / 2 : null; };
      const u0 = mid(0.15);
      if (u0 == null || u0 < l.layout.rail[0] || u0 > l.layout.rail[1]) continue;
      landings++;
      for (let v = -8; v <= 5; v += 0.5) {
        const u = mid(v);
        if (u == null) continue;
        const [x, z] = toWorld([u, v]);
        assert.ok(!col.blocked(x, z, R) && !solid.blocked(x, z, R), `${store.id}: the bridge landing at u ${u0.toFixed(0)} is blocked at v ${v}`);
      }
    }
  }
  assert.ok(landings >= 2, `Mapo and Wonhyo Bridges land on Yeouido's park (${landings} landings)`);
});

test('feet stand on a park\'s paving, its pier and its footpaths, not sunk in them (2026-12-02)', async () => {
  const { standY } = await import('../src/game/han-parks.js');
  const tt = streetParks.find((p) => p.store?.id === 'ttukseom-hangang');
  const L = tt.l.layout, b = buildHanPark(tt.store, L);
  const [x0, z0, x1, z1] = L.paving[0];
  assert.equal(standY(b.grounds, (x0 + x1) / 2, (z0 + z1) / 2), 0.08, 'on the paving: its top');
  assert.equal(standY(b.grounds, (x0 + x1) / 2, Math.max(z0, z1) + 1), 0, 'on the lawn past it: the street');
  const edge = standY(b.grounds, (x0 + x1) / 2, Math.max(z0, z1) + 0.15);
  assert.ok(edge > 0 && edge < 0.08, `a step up at the edge, not a jump (${edge})`);
  assert.equal(standY(b.grounds, L.pier.x, -L.pier.len / 2), 0.12, 'on the pier: its boards');
  assert.equal(standY(b.grounds, (x0 + x1) / 2, 30, [[-200, 30, 200, 30, 2.5, 0.06]]), 0.06, 'on a footpath');
});

test('a park\'s lawn gets its grass picture only where the street has grass, cut to the park and fading out', async () => {
  const THREE = await import('three');
  const { buildLawn } = await import('../src/core/han-park.js');
  // a 100 x 100 lawn over the park's middle, as world.js draws it (y 0.022)
  const geo = new THREE.PlaneGeometry(100, 100).rotateX(-Math.PI / 2).translate(0, 0.022, 50);
  const grass = new THREE.Mesh(geo);
  const lawn = buildLawn([grass], (x, z) => [x, z], [-20, -10, 20, 10], '#b4dc93');
  assert.ok(lawn);
  const P = lawn.geometry.attributes.position, F = lawn.geometry.attributes.aFade;
  let minX = Infinity, maxX = -Infinity, maxZ = -Infinity, minZ = Infinity;
  for (let i = 0; i < P.count; i++) {
    minX = Math.min(minX, P.getX(i)); maxX = Math.max(maxX, P.getX(i)); minZ = Math.min(minZ, P.getZ(i)); maxZ = Math.max(maxZ, P.getZ(i));
    assert.ok(P.getY(i) > 0.022 && P.getY(i) < 0.03, 'just over the grass, under paving and paths');
  }
  assert.equal(minZ, 0, 'only where the grass is (none over the river)');
  assert.ok(minX >= -34.01 && maxX <= 34.01 && maxZ <= 24.01, 'cut to the park and its margin');
  const fades = Array.from({ length: F.count }, (_, i) => F.getX(i));
  assert.ok(fades.includes(0) && fades.includes(1), 'plain at the edge, full in the middle');
  assert.ok(lawn.geometry.attributes.normal.getY(0) > 0.99, 'facing up');
});
