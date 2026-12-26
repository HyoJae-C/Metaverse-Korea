import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

globalThis.location = { search: '', hostname: 'moduseoul.com', href: 'https://moduseoul.com/' }; // (the 1/4 size)
const { createDrawnFloor } = await import('../src/game/drawn-floor.js');
const { FEET } = await import('../src/core/world-scale.js');
const { FORET_BED, FORET_FLOOR } = await import('../src/core/modu-foret-shape.js');

// Yozi 2026-12-27: "남산도그렇고 땅에파묻혀" (the 1/4 people stood waist-deep).
const place = (name, meshes) => { const g = new THREE.Group(); g.name = name; g.add(...meshes); return g; };
const slab = (w, d, y, x = 0, z = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2)); m.position.set(x, y, z); return m; };
const learnt = (scene, p = { x: 0, z: 0 }) => { const f = createDrawnFloor(scene); for (let i = 0; i < 200; i++) f.update(p); return f; };

test('feet stand on what is drawn over the walked height, and come down to it on a hill', () => {
  const scene = new THREE.Scene();
  scene.add(place('han-bridges', [slab(20, 20, 0.3)]), place('north-wall', [slab(20, 20, 9.8, 100)]));
  const f = learnt(scene), g = learnt(scene, { x: 100, z: 0 });
  assert.ok(Math.abs(f.y(3, 4, FEET) - 0.3) < 1e-9);
  assert.equal(f.y(30, 4, FEET), FEET, 'off it: as walked');
  assert.ok(Math.abs(g.y(103, 4, 10) - 9.8) < 1e-9, 'a hill drawn lower: down on it');
  assert.equal(f.y(3, 4, 5), 5, 'a floor far under (a bridge over it) is not the floor');
});

test('level streets never pull feet down; roofs and shrubs are not floors; models and far places are not learnt', () => {
  const scene = new THREE.Scene();
  const shrub = slab(0.5, 0.5, 0.4, 5, 5);
  scene.add(place('landmarks', [slab(20, 20, -0.02), slab(4, 4, 2, -5, -5), shrub]), place('shops', [slab(20, 20, 0.3)]));
  const f = learnt(scene);
  assert.equal(f.y(0, 0, FEET), FEET);
  assert.equal(f.y(-5, -5, FEET), FEET);
  assert.equal(f.y(5, 5, FEET), FEET);
});

test('the 1/4 streets and Modu Foret\'s lawns hide no more than a sole', () => {
  assert.ok(0.06 - FEET <= 0.021 && FEET < 0.05); // (the highest road layer)
  assert.ok(FORET_BED - FEET <= 0.021 && FORET_FLOOR < FORET_BED);
});
