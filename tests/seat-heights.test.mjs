// Home seats are as high as the sitting pose is made for (game/seat-fit.js:
// a 0.38 m chair), so feet rest on the floor (Yozi 2026-11-30: bought chairs
// stood 0.47-0.53 m and looked too tall for a 1.2 m character). The steel
// stool stays a little taller, as a stool is.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {} }) }) }; // (a canvas texture: the retro sofa's check)
const { FURNITURE, buildFurniture, furnitureSeats } = await import('../src/core/furniture.js');
await import('../src/core/furniture-shop.js'); // (how the shops' pieces are drawn)

const TALLER = { 'f-steel-stool': 0.42 };
const LOW = new Set(['f-modular']); // a low lounge sofa, on purpose

test('every chair and sofa for the home has its seat top at 0.38 m', () => {
  const ray = new THREE.Raycaster();
  let n = 0;
  for (const f of FURNITURE) {
    if (!f.seat || f.floor || LOW.has(f.id)) continue;
    const g = buildFurniture(f.id);
    g.updateMatrixWorld(true);
    const [s] = furnitureSeats({ id: f.id, x: 0, z: 0, ry: 0, mesh: g });
    ray.set(new THREE.Vector3(s.x, 0.62, s.z), new THREE.Vector3(0, -1, 0)); // (from under the arms and the back)
    const top = ray.intersectObject(g, true)[0]?.point.y;
    assert.ok(Math.abs(top - (TALLER[f.id] ?? 0.38)) <= 0.01, `${f.id} seat top ${top}`);
    n++;
  }
  assert.ok(n >= 10);
});

test('the round white table: a chair each side to sit on, facing the table', () => {
  const [l, r] = furnitureSeats({ id: 'f-white-dining', x: 0, z: 0, ry: 0 });
  assert.ok(l.x < -0.4 && r.x > 0.4 && l.z === 0 && r.z === 0);
  assert.ok(Math.abs(l.ry - Math.PI / 2) < 1e-9 && Math.abs(r.ry + Math.PI / 2) < 1e-9, 'each faces the middle');
  for (const s of [l, r]) assert.ok(Math.abs(s.stand[1]) > 0.5, 'up beside the chair, off the piece');
});
