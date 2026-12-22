// The blocks between Wangsimni-ro and Seongsuil-ro, across the road from the
// home's towers (Modumodu Foret): the big buildings that really stand there,
// at 1/4, in place of one building as wide and high as a block
// (scripts/build-seongsu.mjs "The real big buildings", Yozi 2026-12-01).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { toGame } from '../src/core/seoul-grid.js';
import { FORET_H } from '../src/core/modu-foret-shape.js';
import { WEST_REAL, westReal, toGrid } from '../scripts/build-seongsu.mjs';

const map = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/map.json', import.meta.url)));
const mid = (p) => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
const area = (p) => Math.abs(p.reduce((a, q, i) => { const r = p[(i + 1) % p.length]; return a + q[0] * r[1] - r[0] * q[1]; }, 0)) / 2;
const inPoly = (p, [x, z]) => {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [a, b] = p[i], [u, v] = p[j];
    if ((b > z) !== (v > z) && x < ((u - a) * (z - b)) / (v - b) + a) c = !c;
  }
  return c;
};
const segDist = ([px, pz], [ax, az], [bx, bz]) => {
  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
  const t = L ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L)) : 0;
  return Math.hypot(px - ax - t * dx, pz - az - t * dz);
};
// The blocks: west of Seongsuil-ro (grid u -127), from the map's north edge to Ttukseom-ro (grid v 155).
const here = map.buildings.filter((b) => { if (b.custom) return false; const [u, v] = toGrid(mid(b.p)); return u < -127 && v < 155; });

test('across from the towers the buildings are as high as the real ones at 1/4, and none is a block wide', () => {
  const tallest = Math.max(...WEST_REAL.map((r) => r.height || 0)) / 4; // (85 m: 21 m in the game)
  assert.ok(here.length >= 45, `${here.length} buildings`);
  for (const b of here) {
    assert.ok(b.h <= tallest + 0.1, `a building ${b.h} m high at ${mid(b.p).map(Math.round)}`);
    assert.ok(b.h < FORET_H / 2, 'well under the towers');
    assert.ok(area(b.p) < 500, `a building of ${Math.round(area(b.p))} m² at ${mid(b.p).map(Math.round)}`); // (the biggest real one, a school, is 7,772 m²: 486 in the game)
  }
});

test('the real buildings stand on their own spot (moved 12 m at most, off the wider streets), in their own outline and height', () => {
  assert.ok(westReal.length >= 35, `${westReal.length} real buildings`);
  for (const w of westReal) {
    const r = WEST_REAL.find((x) => x.id === w.id);
    assert.ok(w.moved <= 12, `${w.id} moved ${w.moved} m`);
    const real = r.p.map(([la, lo]) => toGame(la, lo)), at = mid(real);
    const b = here.find((x) => Math.hypot(mid(x.p)[0] - at[0], mid(x.p)[1] - at[1]) <= w.moved + 2 && Math.abs(area(x.p) - area(real)) < area(real) * 0.12 + 2);
    assert.ok(b, `${w.id} is on the map`);
    if (r.height) assert.ok(Math.abs(b.h - Math.max(3.5, r.height / 4)) < 0.06, // (3.5 m at least: a storey you can stand by)
      `${w.id}: ${b.h} m for ${r.height} m`);
    // Its outline: each corner within 0.5 m of the real outline (moved as one piece).
    const [dx, dz] = [mid(b.p)[0] - at[0], mid(b.p)[1] - at[1]];
    if (w.moved === 0) for (const v of b.p) assert.ok(Math.min(...real.map((a, i) => segDist(v, a, real[(i + 1) % real.length]))) < 0.5, `${w.id}: a corner off its real outline (${dx.toFixed(1)}, ${dz.toFixed(1)})`);
  }
});

test('the buildings there do not overlap, and stand off the streets', () => {
  for (const a of here) for (const b of map.buildings) {
    if (a === b) continue;
    assert.ok(!a.p.some((v) => inPoly(b.p, v)) && !b.p.some((v) => inPoly(a.p, v)), `buildings overlap at ${mid(a.p).map(Math.round)}`);
  }
  for (const b of here) for (const r of map.roads) {
    if (r.k === 'walk') continue;
    for (let i = 0; i + 1 < r.p.length; i++) for (const v of b.p) assert.ok(segDist(v, r.p[i], r.p[i + 1]) >= r.w / 2 + 1, `a building on ${r.n?.en || 'a street'} at ${v}`);
  }
});

test('the ground between the buildings and the sidewalks by the big roads are paving blocks, not bare ground', () => {
  const paved = map.areas.filter((a) => a.k === 'paving');
  assert.ok(paved.length >= 30, `${paved.length} paved blocks`);
  const on = (x, z) => paved.some((a) => inPoly(a.p, [x, z]));
  for (const b of here) if (mid(b.p)[0] > -236) assert.ok(on(...mid(b.p)), // (east of Wangsimni-ro: west of it is Seoul Forest)
    `bare ground under the building at ${mid(b.p).map(Math.round)}`);
  // Wangsimni-ro's east sidewalk across from the towers (the road's middle is at x -238, 10 m wide), and Seongsu Station's.
  assert.ok(on(-231.5, -4) && on(-232, 12), 'the sidewalk by Wangsimni-ro');
  assert.ok(on(20, 14), 'by Seongsu Station');
  assert.ok(!on(-245, 0), 'not across Wangsimni-ro (the towers have their own paving)');
});
