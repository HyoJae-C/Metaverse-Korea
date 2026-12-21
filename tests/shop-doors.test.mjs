import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadRegionMap } from '../src/core/districts.js';
import { CollisionMap } from '../src/core/collision.js';
import { facadeOf, baysOf } from '../src/core/facades.js';

// A shop's door takes the place of one of its wall's windows: it stands in
// the middle of a bay (Yozi 2026-12-21: a door half over a window "is a
// pity"), and no two shops share a door.
const ctx = new Proxy({}, { get: (t, k) => (k === 'measureText' ? () => ({ width: 10 }) : () => {}) });
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
const { Storefronts } = await import('../src/core/storefronts.js');

const R = new URL('../public/regions/another-seoul/', import.meta.url);
const rj = (f) => JSON.parse(readFileSync(new URL(f, R), 'utf8'));
const region = rj('region.json');
const map = await loadRegionMap(region, async (f) => rj(f));
const collision = new CollisionMap(map.buildings.filter((b) => !b.visit).concat(map.blockers || []));
const items = new Storefronts({ add() {} }, rj('stores.json').stores, map, region.center, collision).items
  .filter((i) => !i.bare && i.store.category !== 'home' && !i.store.front);

// The made wall a door stands on: [metres along it, its bay width], or null.
function wallOf({ x, z }) {
  for (const b of map.buildings) {
    if (!facadeOf(b).kind) continue;
    for (let i = 0; i < b.p.length; i++) {
      const [x1, z1] = b.p[i], [x2, z2] = b.p[(i + 1) % b.p.length];
      const len = Math.hypot(x2 - x1, z2 - z1), n = baysOf(len);
      if (!n) continue;
      const dx = (x2 - x1) / len, dz = (z2 - z1) / len, at = (x - x1) * dx + (z - z1) * dz;
      if (at < 0 || at > len || Math.abs((x - x1) * dz - (z - z1) * dx) > 0.05) continue;
      return [at, len / n];
    }
  }
  return null;
}

test('shop doors stand in the middle of a bay of their wall', () => {
  let on = 0, off = 0;
  for (const it of items) {
    const w = wallOf(it.group.position);
    if (!w) continue;
    const k = w[0] / w[1] - 0.5;
    if (Math.abs(k - Math.round(k)) < 0.02) on++; else off++;
  }
  assert.ok(on > 150, `${on} doors on made walls`);
  assert.ok(off <= on * 0.03, `${off} of ${on + off} doors are not in the middle of a bay`);
});

test('no two shops share a door', () => {
  const bad = [];
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
    const a = items[i].group.position, b = items[j].group.position;
    if (Math.hypot(a.x - b.x, a.z - b.z) < 2.2 && Math.abs(a.y - b.y) < 1) bad.push(`${items[i].store.id} / ${items[j].store.id}`);
  }
  assert.deepEqual(bad, []);
});
