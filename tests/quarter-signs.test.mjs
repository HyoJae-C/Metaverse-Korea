// The shops of the 1/4 city: no shop's sign hangs over another's (Yozi
// 2026-12-27: Maison Seoulsup and Clear Lab were on one short wall).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';

globalThis.location = { hostname: 'moduseoul.com', search: '' }; // (the size the site has: core/world-scale.js QUARTER)
const ctx = new Proxy({}, { get: (t, k) => (k === 'measureText' ? () => ({ width: 10 }) : () => {}) });
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
const { loadRegionMap } = await import('../src/core/districts.js');
const { CollisionMap } = await import('../src/core/collision.js');
const { Storefronts } = await import('../src/core/storefronts.js');
const { SIGN_SHAPES } = await import('../src/core/sign-shapes.js');
const { quarterFetch, loadQuarter, moveShops } = await import('../src/game/quarter-map.js');

const { quarterHeights, PEOPLE_K } = await import('../src/core/world-scale.js');
const { facadeOf, storeysOf, fitBays } = await import('../src/core/facades.js');
const { shopWalls } = await import('../src/core/wall-columns.js');
const { cornerCuts } = await import('../src/core/cute.js');
// (a cute building's bays share the wall between its round corners)
const flat = ({ b, i, len }) => { const c = cornerCuts(b.p); return len - c[i] - c[(i + 1) % c.length]; };

const root = new URL('../public/regions/another-seoul/', import.meta.url);
const read = async (f) => JSON.parse(readFileSync(new URL(f, root), 'utf8'));
const region = await read('region.json');
const map = await loadQuarter(await loadRegionMap(region, quarterFetch(read)), region, read);
const stores = (await read('stores.json')).stores;
quarterHeights(map.buildings);
moveShops(stores, map.quarterShops, map.quarterDoor, map.quarterLake);
const collision = new CollisionMap(map.buildings.filter((b) => !b.visit).concat(map.blockers || []));
const items = new Storefronts({ add() {} }, stores, map, region.center, collision).items;
const signs = items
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

// The building a front stands on, and that wall.
const wallOf = ({ x, z }) => {
  for (const b of map.buildings) {
    if (b.m) continue;
    for (let i = 0; i < b.p.length; i++) {
      const [x1, z1] = b.p[i], [x2, z2] = b.p[(i + 1) % b.p.length], len = Math.hypot(x2 - x1, z2 - z1);
      const at = ((x - x1) * (x2 - x1) + (z - z1) * (z2 - z1)) / len;
      if (at >= 0 && at <= len && Math.abs((x - x1) * (z2 - z1) - (z - z1) * (x2 - x1)) / len < 0.02) return { b, at, len, i };
    }
  }
  return null;
};
const shops = items.filter((i) => i.sign && !i.store.front && i.store.category !== 'home').map((i) => ({ i, id: i.store.id, k: i.group.scale.x, y: i.group.position.y, w: wallOf(i.group.position) }));
const boxOf = (i) => { const b = new THREE.Box3().setFromBufferAttribute(i.group.getObjectByName('front').geometry.attributes.position); return b; };

test('every information center has its front', () => {
  for (const s of stores.filter((o) => o.category === 'info')) assert.ok(items.some((i) => i.store.id === s.id), s.id);
});

test('a shop door is taller than a person, stands on the street, and is a whole bay wide', () => {
  assert.ok(shops.length > 200);
  for (const { i, id, k, y, w } of shops) {
    const box = boxOf(i), high = box.max.y * k;
    assert.ok(high > 1.2 * PEOPLE_K && high < 0.9, `${id}: ${high.toFixed(2)} m high`);
    if (w.b.y && map.quarterSlope) assert.ok(Math.abs(y - map.quarterSlope(i.group.position.x, i.group.position.z)) < 0.1, `${id}: off the slope`);
    const n = fitBays(w.len, w.len - flat(w)), wide = flat(w) / n; // (as many bays as core/world.js gives that wall)
    if (facadeOf(w.b).kind && n) assert.ok(Math.abs((box.max.x - box.min.x) * k - wide) < 0.02 && wide > 0.44, `${id}: not a bay wide (${wide.toFixed(2)})`);
  }
});

test('a wide sign stays off the next floor\'s windows and on its wall', () => {
  for (const { i, id, k, y, w } of shops) {
    if (w.b.custom || !['board', 'wide', 'short', 'pill'].includes(i.shape)) continue;
    const { w: sw, h: sh } = SIGN_SHAPES[i.shape], foot = w.b.y0 ?? (w.b.y || 0), tall = w.b.h + (w.b.y || 0) - foot;
    const top = y + (i.sign.position.y + (sh * i.sign.scale.y) / 2) * k - foot;
    assert.ok(top <= (tall / storeysOf(tall)) * 1.22 + 0.12, `${id}: up to ${top.toFixed(2)} m`);
    assert.ok((sw * i.sign.scale.x * k) / 2 <= Math.min(w.at, w.len - w.at) + 0.01, `${id}: past the end of its wall`);
  }
});

test('the wall a shop is on has show windows along its ground floor, others keep theirs', () => {
  const g = new THREE.BufferGeometry(), quad = (x) => [x, 0, 0, x + 6, 0, 0, x + 6, 3, 0, x, 3, 0];
  g.setAttribute('position', new THREE.Float32BufferAttribute([...quad(0), ...quad(20)], 3));
  g.setAttribute('facade', new THREE.Uint8BufferAttribute(new Array(8).fill(4 * 32 + 3), 1));
  assert.equal(shopWalls({ geometry: g }, [{ x: 3, z: 0 }]), 1);
  assert.deepEqual([...g.attributes.facade.array], [...new Array(4).fill(6 * 32 + 3), ...new Array(4).fill(4 * 32 + 3)]);
});
