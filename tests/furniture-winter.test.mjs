// Winter 2026's home pieces (core/furniture-winter.js): three limited-time, four for good (Yozi 2026-12-26).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ctx = new Proxy({}, { get: (t, k) => (/Gradient|Pattern/.test(k) ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
globalThis.document ??= { createElement: () => ({ getContext: () => ctx, width: 0, height: 0, style: {} }) };
const { buildFurniture, furnitureById, furnitureSeats, isLamp } = await import('../src/core/furniture.js');
await import('../src/core/furniture-shop.js'); // (how the shops' pieces are drawn)
const { WINTER_FURNITURE, WINTER_TIMED } = await import('../src/core/furniture-list.js');
const { ITEMS, canHaveMany } = await import('../src/core/inventory.js');
const stores = JSON.parse(readFileSync(new URL('../public/regions/another-seoul/stores.json', import.meta.url))).stores;
const seats = (id, ry = 0) => furnitureSeats({ id, x: 2, z: -1, ry, mesh: buildFurniture(id) });

test('three are limited-time and cheap, four are kept', () => {
  assert.deepEqual([...WINTER_TIMED].sort(), ['f-fireplace', 'f-quilt-table', 'f-tent']);
  assert.equal(WINTER_FURNITURE.length, 7);
  for (const [id] of WINTER_FURNITURE) {
    const p = stores.flatMap((s) => s.products || []).find((q) => q.furniture === id), timed = WINTER_TIMED.includes(id);
    assert.equal(ITEMS[id].secs, timed ? 7 * 24 * 3600 : undefined, id);
    assert.equal(canHaveMany(id), !timed, id);
    assert.equal(!!furnitureById(id).timed, timed, id);
    assert.ok(timed ? p.price <= 60000 : p.price >= 150000, id);
    assert.equal(/기간제/.test(p.desc.ko), timed, id);
  }
});

test('each is a handful of meshes on its footprint, and a copy shares the geometry', () => {
  for (const [id, , [w, d]] of WINTER_FURNITURE) {
    const g = buildFurniture(id), h = buildFurniture(id), geos = (r) => { const a = []; r.traverse((o) => { if (o.isMesh) a.push(o.geometry); }); return a; };
    assert.ok(geos(g).length <= 9, `${id}: ${geos(g).length} meshes`);
    assert.deepEqual(geos(g).map((x) => x.uuid), geos(h).map((x) => x.uuid), id);
    for (const x of geos(g)) assert.ok(x.attributes.position.count > 0, id);
    let n = 0; for (const x of geos(g)) n += (x.index?.count ?? x.attributes.position.count) / 3;
    assert.ok(n < 40000, `${id}: ${n} triangles`);
    assert.ok(w <= 1.9 && d <= 1.8, id);
  }
});

test('places to sit and lie turn with the piece', () => {
  assert.equal(seats('f-quilt-table').length, 4);
  assert.equal(seats('f-pocha').length, 2);
  assert.ok(seats('f-tent').length === 2 && seats('f-tent').every((s) => s.lie && s.mat));
  const [den, top] = seats('f-loft-bed', Math.PI / 2);
  assert.ok(!den.lie && den.also.lie && top.lie && top.y > 1.5);
  assert.deepEqual([den.also.x, den.also.z], [top.x, top.z]);
  assert.ok(Math.hypot(den.x - top.x, den.z - top.z) > 0.35, 'two people, two places');
  assert.ok(Math.abs(top.x - (2 - 0.17)) < 1e-9 && Math.abs(top.z + 1) < 1e-9, 'turned a quarter');
  const [egg] = seats('f-egg-chair');
  assert.ok(egg.rock.swing && egg.rock.piece.mesh.userData.swing?.children.length);
  assert.ok(seats('f-recliner')[0].recline);
  for (const [id] of WINTER_FURNITURE) for (const s of seats(id)) assert.ok(s.stand.every(Number.isFinite), id);
});

test('the fire goes out, the lights dim', () => {
  assert.ok(isLamp('f-fireplace') && isLamp('f-pocha') && !isLamp('f-recliner'));
  assert.ok(buildFurniture('f-fireplace').getObjectByName('fire0'));
  assert.ok(!buildFurniture('f-fireplace', { off: true }).getObjectByName('fire0'));
  assert.ok(buildFurniture('f-fireplace').getObjectByName('fire1'), 'the kept piece still has it');
});
