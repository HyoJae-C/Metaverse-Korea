import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { toGame } from '../src/core/seoul-grid.js';
import { namsanGround, namsanPoint, onNamsan, namsanFlat } from '../src/core/namsan-shape.js';

// Namsan on its real place at a quarter of the real size
// (scripts/build-namsan.mjs).
const R = new URL('../public/regions/another-seoul/', import.meta.url);
const read = (f) => JSON.parse(readFileSync(new URL(f, R), 'utf8'));
const region = read('region.json');
const itaewon = read('districts/itaewon.json');
const store = read('stores.json').stores.find((s) => s.id === 'namsan-sky-cable');
const osm = JSON.parse(readFileSync(new URL('../scripts/data/namsan-osm.json', import.meta.url), 'utf8'));
const [ox, oz] = region.districts.find((d) => d.id === 'itaewon').offset;
const hill = itaewon.landmarks.find((l) => l.type === 'namsan');
const cable = itaewon.landmarks.find((l) => l.type === 'cablecar');
const station = itaewon.buildings.find((b) => b.n?.en === 'Namsan Sky Cable lower station');
const mid = (pts) => [pts.reduce((s, p) => s + toGame(...p)[0], 0) / pts.length, pts.reduce((s, p) => s + toGame(...p)[1], 0) / pts.length];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const segDist = (p, line) => Math.min(...line.slice(1).map((b, i) => {
  const a = line[i], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t);
}));

test('the tower stands on N Seoul Tower\'s real spot, on top of a hill a quarter of real Namsan\'s height', () => {
  assert.match(osm.license, /OpenStreetMap contributors/);
  const top = [hill.x + ox + hill.px, hill.z + oz + hill.pz];
  assert.ok(dist(top, toGame(...osm.tower)) < 15, `tower ${Math.round(dist(top, toGame(...osm.tower)))} m off`);
  assert.equal(hill.h, 56); // 262 m above the sea, about 225 m above the city round it: / 4 (Yozi 2026-11-13)
  // The leaning hill's highest point is where the tower is.
  assert.ok(Math.abs(namsanGround(hill, hill.px, hill.pz) - hill.h) < 0.5);
  assert.ok(namsanGround(hill, hill.px + 60, hill.pz) < hill.h && namsanGround(hill, hill.px - 60, hill.pz) < hill.h); // (past the summit plaza, 37.5%)
  const [x, y, z] = namsanPoint(hill, 0, 0);
  assert.deepEqual([x, y, z], [hill.px, hill.h, hill.pz]);
  // A blocker keeps you off it.
  assert.ok(itaewon.blockers.some((b) => b.n?.en === 'Namsan' && b.ns));
});

test('the cable car\'s lower station is on the real one by Sopa-ro, and you can walk to its door', () => {
  const c = [(station.p[0][0] + station.p[2][0]) / 2 + ox, (station.p[0][1] + station.p[2][1]) / 2 + oz];
  assert.ok(dist(c, mid(osm.lowerStation)) < 15, `station ${Math.round(dist(c, mid(osm.lowerStation)))} m off`);
  assert.ok(dist(store.at, c) < 20, 'the store door is at the station');
  assert.ok(station.p.every(([x, z]) => !onNamsan(hill, x - hill.x, z - hill.z)), 'the station is off the hill');
  const sopa = region.links.find((l) => l.n?.en === 'Sopa-ro');
  assert.ok(sopa, 'Sopa-ro leads there');
  assert.ok(segDist(store.at, sopa.p) < 20, 'the door is by Sopa-ro');
  const path = itaewon.roads.find((r) => r.cc); // (scripts/build-namsan-cable.mjs: a footpath from the road round the bay)
  assert.ok(path && dist([path.p[0][0] + ox, path.p[0][1] + oz], store.at) < 0.5 && segDist([path.p.at(-1)[0] + ox, path.p.at(-1)[1] + oz], sopa.p) < 0.5, 'a footpath leads from Sopa-ro to the door');
  for (const [x, z] of station.p) assert.ok(segDist([x + ox, z + oz], sopa.p) > sopa.w / 2, 'the station is off the road');
  // Sopa-ro joins Toegye-ro and Sowol-ro.
  for (const n of ['Toegye-ro', 'Sowol-ro']) {
    const l = region.links.find((r) => r.n?.en === n);
    assert.ok([sopa.p[0], sopa.p.at(-1)].some((p) => segDist(p, l.p) < 1), n);
  }
});

test('the cable runs up to the real upper station, over the trees', () => {
  const end = cable.path.at(-1);
  const top = [cable.x + ox + end[0], cable.z + oz + end[1]];
  assert.ok(dist(top, mid(osm.upperStation)) < 15);
  for (let i = 1; i < cable.path.length - 1; i++) {
    const [x, z, y] = cable.path[i];
    assert.ok(y - namsanGround(hill, cable.x + x - hill.x, cable.z + z - hill.z) >= 8, `pylon ${i} high enough`);
  }
});

test('the hill follows the real ground (scripts/build-namsan-terrain.mjs): level top, foot at the street', () => {
  const dem = JSON.parse(readFileSync(new URL('../scripts/data/namsan-dem.json', import.meta.url), 'utf8'));
  assert.match(dem.source, /SRTM/);
  const { n, k } = hill.dem;
  assert.equal(k.length, hill.rad.length * (n + 1));
  for (let i = 0; i < hill.rad.length; i++) { assert.equal(k[i * (n + 1)], 1000); assert.equal(k[i * (n + 1) + n], 0); }
});

test('the cable car keeps off the city wall trail: its stations at 1/4, two pylons on OSM\'s line', () => {
  // (scripts/build-namsan-cable.mjs; Yozi 2026-11-19: the old upper station stood on the trail)
  const L = (p) => [cable.x + ox + p[0], cable.z + oz + p[1]];
  const H = (p) => [hill.x + ox + p[0], hill.z + oz + p[1]];
  const trails = [...hill.wtrail.map((r) => ({ p: r.map(H), w: hill.wtrailW })), { p: hill.trail.map(H), w: hill.trailW }];
  const gap = (q) => Math.min(...trails.map((t) => segDist(q, t.p) - t.w / 2));
  const top = L(cable.path.at(-1)), low = L(cable.path[0]), a = Math.atan2(top[0] - low[0], top[1] - low[1]);
  const f = [Math.sin(a), Math.cos(a)], s = [Math.cos(a), -Math.sin(a)];
  // The upper station (8.4 m across for two cabins, 4.4 m bay and a 1.2 m booth) and its cabins clear every trail.
  for (const [u, v] of [[-2.2, -4.2], [3.4, -4.2], [3.4, 4.2], [-2.2, 4.2], [0.6, -4.2], [0.6, 4.2]]) {
    assert.ok(gap([top[0] + f[0] * u + s[0] * v, top[1] + f[1] * u + s[1] * v]) > 0.5, 'the upper station is off the trail');
  }
  assert.ok(dist(top, mid(osm.upperStation.slice(0, -1))) < 5, 'the upper station is on the real one');
  // Two pylons, near OSM's two middle points of the line, each off the trail.
  const real = osm.cable.map((p) => toGame(...p)).slice(1, -1);
  assert.equal(cable.path.length, 4);
  cable.path.slice(1, -1).forEach((p, i) => {
    const q = L(p);
    assert.ok(Math.min(...real.map((r) => dist(q, r))) < 5, `pylon ${i + 1} on OSM's line`);
    assert.ok(gap(q) > 2, `pylon ${i + 1} off the trail`);
  });
  assert.ok(Array.isArray(cable.door) && cable.why, 'the upper door, and why it moved');
  // The lower station is about the real one's size at 1/4, not a big building.
  const xs = station.p.map((q) => q[0]), zs = station.p.map((q) => q[1]);
  assert.ok((Math.max(...xs) - Math.min(...xs)) * (Math.max(...zs) - Math.min(...zs)) < 150, 'the ticket hall is small');
});

test('the hill\'s foot follows the real Namsan outline at 1/4 and keeps off the roads', () => {
  const real = JSON.parse(readFileSync(new URL('../scripts/data/namsan-outline-osm.json', import.meta.url), 'utf8'));
  assert.match(real.license, /OpenStreetMap contributors/);
  assert.ok(Array.isArray(hill.rad) && hill.rad.length >= 60, 'the foot is the real outline (radii round the top)');
  // The foot's ring, in world metres, is near the real wood's edge on most of its way round.
  const park = real.park.map((p) => toGame(...p));
  const top = [hill.x + ox + hill.px, hill.z + oz + hill.pz];
  const ring = hill.rad.map((r, i) => { const a = (i / hill.rad.length) * Math.PI * 2; return [top[0] + Math.cos(a) * r, top[1] + Math.sin(a) * r]; });
  const off = ring.map((p) => segDist(p, park)).sort((a, b) => a - b);
  assert.ok(off[off.length >> 1] < 25, `median ${Math.round(off[off.length >> 1])} m off the real edge`);
  // No road of the district runs over the hill (the trails up it aside).
  for (const r of itaewon.roads) {
    if (r.nw || r.hw || r.n?.en === 'Namsan trail') continue; // (and the city wall's trail: tests/namsan-wall.test.mjs)
    for (const [x, z] of r.p) assert.ok(!onNamsan(hill, x - hill.x, z - hill.z), `${r.n?.en} on the hill`);
  }
});

test('the Namsan trail runs from Sowol-ro up to beside the tower', () => {
  if (!hill.trail) return;
  const road = itaewon.roads.find((r) => r.nw);
  assert.ok(road && road.k === 'walk', 'on the map as a walk');
  const top = hill.trail.at(-1);
  assert.ok(Math.hypot(top[0] - hill.px, top[1] - hill.pz) < 30, 'its top is by the tower');
  const sowol = itaewon.roads.find((r) => r.n?.en === 'Sowol-ro');
  assert.ok(segDist(road.p[0], sowol.p) <= sowol.w / 2 + 1, 'it starts on Sowol-ro');
});

test('Palgakjeong stands on its real spot on the summit, the whole place at 50% (Yozi 2026-11-19), and you walk up onto it', async () => {
  const { NAMSAN_WALK, PALGAK, palgakStep } = await import('../src/game/namsan-walk.js');
  const top = [hill.x + ox + hill.px, hill.z + oz + hill.pz];
  const real = mid(osm.palgakjeong);
  // (its real spot on the summit drawn at 37.5% round the tower: core/namsan-tower.js NAMSAN_SUMMIT, Yozi 2026-12-02)
  const { NAMSAN_SUMMIT: S } = await import('../src/core/namsan-tower.js');
  const at = [top[0] + NAMSAN_WALK.palgak[0] / S, top[1] + NAMSAN_WALK.palgak[1] / S];
  assert.ok(dist(at, real) < 1, `${dist(at, real).toFixed(2)} m from the real one (OSM way 1555991263)`);
  // 50%: the pavilion ~6 m real → ~3 m; the base ~18 m real → ~9 m.
  assert.ok(Math.abs(PALGAK.colR * 2 - 3.2) < 0.3 && Math.abs(PALGAK.steps[0][0] * 2 - 9.2) < 0.5);
  // On the plaza: clear of the tower's terrace and inside the railing.
  const d = Math.hypot(...NAMSAN_WALK.palgak);
  assert.ok(d - PALGAK.steps[0][0] > NAMSAN_WALK.towerR + 2 && d + PALGAK.steps[0][0] < NAMSAN_WALK.plazaR - 1);
  // Steps of at most 0.15 m from the plaza up to the floor.
  let prev = 0;
  for (let r = 6; r >= 0; r -= 0.05) { const y = palgakStep(r, 0); assert.ok(y - prev <= 0.151, `step at ${r.toFixed(2)}`); prev = y; }
  assert.equal(palgakStep(0, 0), PALGAK.steps.at(-1)[1]);
  assert.equal(palgakStep(5, 0), 0);
});

test('the tower stands on its plaza building, on the real outline; the broadcasting mast beside it (Yozi 2026-11-29)', async () => {
  const { NAMSAN_TOWER: T, NAMSAN_MAST: M } = await import('../src/core/namsan-tower.js');
  const { NAMSAN_WALK: W } = await import('../src/game/namsan-walk.js');
  const { pointInPoly } = await import('../src/core/collision.js');
  // a plain box (Yozi 2026-11-29: "네모나고"), turned like OSM's outline's long side, within that outline
  const [la0, lo0] = osm.tower, q = (la, lo) => [(lo - lo0) * 111320 * Math.cos((la0 * Math.PI) / 180) / 4, -(la - la0) * 110574 / 4];
  const real = osm.summit.areas.towerBlock.map((p) => q(...p));
  assert.equal(T.block.length, 4, 'four corners');
  for (let i = 0; i < 4; i++) { const a = T.block[i], b = T.block[(i + 1) % 4], c = T.block[(i + 2) % 4]; assert.ok(Math.abs((b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])) < 0.05, 'square corners'); }
  const xs = real.map((p) => p[0]), zs = real.map((p) => p[1]);
  for (const [x, z] of T.block) assert.ok(x > Math.min(...xs) && x < Math.max(...xs) && z > Math.min(...zs) && z < Math.max(...zs), `corner ${x}, ${z} within OSM's outline`);
  assert.ok(Math.abs(Math.hypot(T.block[1][0] - T.block[0][0], T.block[1][1] - T.block[0][1]) - T.w) < 0.05 && Math.abs(Math.hypot(T.block[2][0] - T.block[1][0], T.block[2][1] - T.block[1][1]) - T.d) < 0.05, 'w x d');
  assert.equal(T.roofRed.length, 2, 'two red squares on the roof');
  assert.ok(pointInPoly(0, 0, T.block), 'the tower in it');
  assert.ok(!pointInPoly(...W.heartSpot, T.block) && !pointInPoly(...W.palgak, T.block), 'the heart and Palgakjeong outside it');
  // the mast where OSM has it (way 238866254, ~68 m west), at a quarter
  const mast = osm.summit.near.commTower.map((p) => q(...p)), mx = mast.reduce((s, p) => s + p[0], 0) / mast.length, mz = mast.reduce((s, p) => s + p[1], 0) / mast.length;
  assert.ok(Math.hypot(M.at[0] * 0.75 - mx, M.at[1] * 0.75 - mz) < 1, 'the mast on its OSM spot');
  assert.ok(M.approx, 'its height is a guess from a photo: marked approx');
  assert.ok(Math.abs(M.h * 3 - 113) < 1, `113 m like the real mast (${M.h * 3} m), against the tower's 236.7 m`);
  assert.ok(Math.abs(M.top * 3 - 124) < 1, `its pole's tip at 124 m as measured on the photo (${M.top * 3} m; Yozi 2026-12-05: "첨탑 올리고")`);
  // its shape as measured on the photo (Yozi 2026-11-29: "비율이랑 모양이 좀 이상한듯"): legs splayed up the
  // lowest third from OSM's 22 m foot, then slim (under a fifth of the foot), the top 41 % columns and a pole
  const lon = osm.summit.near.commTower.map((p) => q(...p)[0] * 4);
  assert.ok(Math.abs(M.foot * 3 - (Math.max(...lon) - Math.min(...lon))) < 2, `the foot as wide as OSM's outline (${M.foot * 3} m)`);
  const [, mid, waist, top] = M.lattice;
  assert.equal(M.lattice[0][1], M.foot);
  assert.ok(waist[0] > 0.28 && waist[0] < 0.36 && waist[1] < M.foot / 5, 'slim from a third up');
  assert.ok(mid[1] > (M.foot + waist[1]) / 2 - 0.6 && mid[1] < (M.foot + waist[1]) / 2 + 0.6, 'the legs near straight, a little curved in');
  assert.ok(Math.abs(top[0] - 0.59) < 0.03 && M.columns[0][0] === top[0] && M.columns.at(-1)[1] === null, 'columns and a pole from the lattice to the top');
});

test('the love-lock heart: three frames at different depths, locks on the plinth apart (no flicker)', async () => {
  const { NAMSAN_WALK: W } = await import('../src/game/namsan-walk.js');
  const { plinthLockSpots } = await import('../src/game/namsan-summit.js');
  assert.equal(W.hearts.length, 3);
  for (let i = 0; i < W.hearts.length; i++) for (let j = i + 1; j < W.hearts.length; j++) assert.ok(Math.abs(W.hearts[i][3] - W.hearts[j][3]) >= 0.08, `hearts ${i} and ${j} not at one depth`); // (frames 0.07 thick)
  const L = plinthLockSpots(W);
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) assert.ok(Math.hypot(L[i].x - L[j].x, L[i].z - L[j].z) > 0.13, 'locks on the plinth don\'t touch');
  for (const p of L) assert.ok(Math.abs(p.x) < W.heartPlinth[0] / 2 && Math.abs(p.z) < W.heartPlinth[2] / 2, 'on the plinth');
});

test('the tower is a quarter of the real one\'s OSM heights: the deck 88–112 m, the antenna to 236.7 m', async () => {
  const { NAMSAN_TOWER: T } = await import('../src/core/namsan-tower.js');
  // (units of T.unit real metres: drawn at 0.75 game metres each, a quarter)
  const P = osm.towerParts, real = (u) => u * T.unit;
  // the head as measured on Yozi's photo (2026-11-29): 93 m to the body's top at 135.7 m (the antenna mast is the other 101 m)
  assert.ok(Math.abs(real(T.top) - 135.7) < 1, `the body's top ${real(T.top)} m`);
  assert.ok(Math.abs(real(T.tip - T.top) - 101) < 1.5, 'the antenna mast 101 m');
  assert.ok(real(T.drum[0]) <= P.deck[0] + 9 && real(T.upper) >= P.upper[1], 'OSM\'s glass floors (88-112 m) inside the head');
  assert.ok(Math.abs(real(T.drumR * 2) - 30) < 1.5, 'the main drum ~30 m across, wider than the upper drum');
  assert.ok(T.drum[1] - T.drum[0] < T.drumR * 2, 'the drum wider than tall');
  assert.ok(Math.abs(real(T.tip) - P.top) < 2, `the tip ${real(T.tip)} m`);
  assert.ok(Math.abs(real(T.deckR * 2) - P.deckD) < 1.5);
});

test('the summit at 37.5% (Yozi 2026-12-02): the tower 89 m to the tip, its building and the mast with it', async () => {
  const THREE = await import('three');
  const { NAMSAN_SUMMIT: S, namsanTower } = await import('../src/core/namsan-tower.js');
  assert.equal(S * 0.25, 0.375);
  const g = new THREE.Group();
  namsanTower(g);
  g.scale.setScalar(0.75 * S); // (core/landmarks.js)
  g.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(g);
  assert.ok(Math.abs(box.max.y - S - 236.7 * 0.375) < 1.5, `the tip ${(box.max.y - S).toFixed(1)} m over the plaza (its base S m into it)`);
  // the cable car's upper station keeps its real spot: the plaza stops short of its door
  const cable = itaewon.landmarks.find((l) => l.type === 'cablecar');
  const T = [hill.x + ox + hill.px, hill.z + oz + hill.pz], door = [cable.x + ox + cable.door[0], cable.z + oz + cable.door[1]];
  const { namsanFlat } = await import('../src/core/namsan-shape.js');
  assert.ok(namsanFlat(hill, Math.atan2(door[1] - T[1], door[0] - T[0])) < dist(door, T) - 1, 'the plaza ends before the station');
});

// The summit plaza on its real outline (Yozi 2026-11-19: "원 모양이 아닌데"):
// scripts/build-namsan-plaza.mjs.
test('the summit plaza\'s level top follows the real plaza (OSM), not a disc', async () => {
  const { namsanFlat } = await import('../src/core/namsan-shape.js');
  const { NAMSAN_WALK: W, PALGAK, plazaEdge } = await import('../src/game/namsan-walk.js');
  const { NAMSAN_SUMMIT: S } = await import('../src/core/namsan-tower.js');
  const P = { min: 12 * S }; // (scripts/build-namsan-plaza.mjs NAMSAN_PLAZA.min: the summit at 37.5%)
  assert.equal(hill.flatRad.length, hill.rad.length, 'on the angles of the outline');
  const T = [hill.x + ox + hill.px, hill.z + oz + hill.pz];
  const edgeAt = (x, z) => namsanFlat(hill, Math.atan2(z - T[1], x - T[0]));
  // every corner of the real plaza's paved and decked areas is on the level top
  for (const w of Object.values(osm.summit.areas)) for (const p of w) {
    const [gx, gz] = toGame(...p), x = T[0] + (gx - T[0]) * S, z = T[1] + (gz - T[1]) * S; // (at 37.5% round the tower)
    assert.ok(Math.hypot(x - T[0], z - T[1]) <= edgeAt(x, z) - W.rail, `OSM plaza corner ${p} inside the railing`);
  }
  // not much bigger than it: south of the tower the real plaza ends ~7 m out (at 1/4)
  assert.ok(namsanFlat(hill, Math.PI / 2) <= P.min + 0.5, 'south: the tower\'s terrace only');
  { const { NAMSAN_TOWER: T } = await import('../src/core/namsan-tower.js'); for (const [x, z] of T.block.map(([u, v]) => [u * S, v * S])) assert.ok(Math.hypot(x, z) < plazaEdge(hill, Math.atan2(z, x)) - W.rail - 1.5, 'room round the plaza building'); }
  assert.ok(Math.max(...hill.flatRad) - Math.min(...hill.flatRad) > 15, 'not a disc');
  // the approximated angles (no OSM area there) are listed, with why
  assert.ok(Array.isArray(hill.plazaApprox) && hill.plazaWhy);
  // what stands on the plaza is inside its railing
  const tw = (dx, dz) => [T[0] + dx, T[1] + dz];
  const inside = ([x, z], m, what) => assert.ok(Math.hypot(x - T[0], z - T[1]) < plazaEdge(hill, Math.atan2(z - T[1], x - T[0])) - W.rail - m, what);
  inside(tw(...W.palgak), PALGAK.steps[0][0], 'Palgakjeong\'s base');
  inside(tw(...W.heart), 1.5, 'the love-lock heart');
  // the trails that come up to it end on it, and reach the plaza's edge level
  for (const run of [hill.trail, ...hill.wtrail.filter((r) => r.length)]) {
    const e = run.at(-1), d = Math.hypot(e[0] - hill.px, e[1] - hill.pz);
    if (d > hill.flat + 1) continue;
    assert.ok(d <= namsanFlat(hill, Math.atan2(e[1] - hill.pz, e[0] - hill.px)), 'a trail ends on the plaza');
  }
});

test('the ground near the trails ramps, never steps, where ways at different heights pass close (no sky under the wall)', () => {
  const l = itaewon.landmarks.find((q) => q.type === 'namsan');
  let worst = 0, at = null;
  for (const L of l.spur.lines) for (const [x, z, h] of L) {
    if (h <= 0.5) continue;
    for (let dx = -8; dx <= 8; dx += 1) for (let dz = -8; dz <= 8; dz += 1) {
      const px = x + dx - l.px, pz = z + dz - l.pz;
      if (Math.hypot(px, pz) < namsanFlat(l, Math.atan2(pz, px)) + 3) continue; // (the plaza's edge, where the city wall's trail passes below it, is a step)
      const a = namsanGround(l, x + dx, z + dz), b = namsanGround(l, x + dx + 0.5, z + dz), c = namsanGround(l, x + dx, z + dz + 0.5);
      const s = Math.max(Math.abs(b - a), Math.abs(c - a));
      if (s > worst) { worst = s; at = [x + dx, z + dz]; }
    }
    // and the way keeps its own height
    assert.ok(Math.abs(namsanGround(l, x, z) - h) < 0.1, `on the way at its height (${x}, ${z})`);
  }
  assert.ok(worst < 1.5, `at most ${worst.toFixed(2)} m across half a metre (${at})`); // (steps of up to 9 m before: Yozi 2026-12-05)
});
