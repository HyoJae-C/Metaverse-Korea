import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadRegionMap } from '../src/core/districts.js';
import { BRIDGES, ROAD } from '../scripts/cheonggyecheon-line.mjs';

// Cheonggyecheon's bridge walks (scripts/build-cheonggyecheon.mjs) stop
// square at the inner edge of Cheonggyecheon-ro on both sides: with round
// ends they poked half across the road (Yozi 2026-12-04, core/world.js
// squareEnds).
const R = new URL('../public/regions/another-seoul/', import.meta.url);
const rj = (f) => JSON.parse(readFileSync(new URL(f, R), 'utf8'));
const map = await loadRegionMap(rj('region.json'), async (f) => rj(f));

test('the walks over Cheonggyecheon end square at the road, not across it', () => {
  const names = new Set(BRIDGES.map((b) => b.name.en));
  const walks = map.roads.filter((r) => r.cg && r.k === 'walk' && names.has(r.n?.en));
  assert.equal(walks.length, BRIDGES.length);
  const edge = ROAD.off - ROAD.w / 2;
  for (const r of walks) {
    assert.equal(r.squareEnds, 1, r.n.en);
    const [a, b] = [r.p[0], r.p.at(-1)];
    assert.ok(Math.abs(Math.hypot(b[0] - a[0], b[1] - a[1]) - 2 * edge) < 0.5, `${r.n.en}: ${Math.hypot(b[0] - a[0], b[1] - a[1]).toFixed(1)} m`);
  }
});
