// The shops of the 1/4 city: no shop's sign hangs over another's (Yozi
// 2026-12-27: Maison Seoulsup and Clear Lab were on one short wall).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

globalThis.location = { hostname: 'moduseoul.com', search: '' }; // (the size the site has: core/world-scale.js QUARTER)
const ctx = new Proxy({}, { get: (t, k) => (k === 'measureText' ? () => ({ width: 10 }) : () => {}) });
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
const { loadRegionMap } = await import('../src/core/districts.js');
const { CollisionMap } = await import('../src/core/collision.js');
const { Storefronts } = await import('../src/core/storefronts.js');
const { SIGN_SHAPES } = await import('../src/core/sign-shapes.js');
const { quarterFetch, loadQuarter, moveShops } = await import('../src/game/quarter-map.js');

const root = new URL('../public/regions/another-seoul/', import.meta.url);
const read = async (f) => JSON.parse(readFileSync(new URL(f, root), 'utf8'));
const region = await read('region.json');
const map = await loadQuarter(await loadRegionMap(region, quarterFetch(read)), region, read);
const stores = (await read('stores.json')).stores;
moveShops(stores, map.quarterShops, map.quarterDoor, map.quarterLake);
const collision = new CollisionMap(map.buildings.filter((b) => !b.visit).concat(map.blockers || []));
const signs = new Storefronts({ add() {} }, stores, map, region.center, collision).items
  .filter((i) => i.sign && !SIGN_SHAPES[i.shape].blade)
  .map(({ store, group, sign, shape }) => {
    const k = group.scale.x, { w, h } = SIGN_SHAPES[shape];
    return { id: store.id, x: group.position.x, z: group.position.z, y: group.position.y + sign.position.y * k, ry: group.rotation.y, w: w * sign.scale.x * k, h: h * sign.scale.y * k };
  });

test('no sign hangs over another on the same wall', () => {
  assert.ok(signs.length > 200, `${signs.length} signs`);
  const bad = [];
  signs.forEach((a, i) => {
    const c = Math.cos(a.ry), s = Math.sin(a.ry);
    for (const b of signs.slice(i + 1)) {
      const dx = b.x - a.x, dz = b.z - a.z;
      const along = Math.abs(dx * c - dz * s), out = Math.abs(dx * s + dz * c);
      if (Math.cos(a.ry - b.ry) > 0.9 && out < 0.6 && along < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2) bad.push(`${a.id} / ${b.id}`);
    }
  });
  assert.deepEqual(bad, []);
});
