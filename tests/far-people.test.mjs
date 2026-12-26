import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { FarPeople } from '../src/core/far-people.js';

const person = (x) => {
  const g = new THREE.Group();
  const m = new THREE.SkinnedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
  g.add(m);
  g.position.set(x, 0, 0);
  g.updateMatrixWorld(true);
  return [g, m];
};

test('takes far people off the camera layer and brings them back', () => {
  const scene = new THREE.Scene();
  const [nearG, near] = person(20);
  const [farG, far] = person(400);
  scene.add(nearG, farG);
  const box = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
  box.position.x = 500; scene.add(box); scene.updateMatrixWorld(true);
  const camera = new THREE.PerspectiveCamera();
  const fp = new FarPeople({ far: 150 });
  fp.update(1, scene, camera);
  assert.equal(near.layers.isEnabled(0), true);
  assert.equal(far.layers.isEnabled(0), false);
  assert.equal(far.visible, true); // .visible untouched
  assert.equal(box.layers.isEnabled(0), true); // only people
  farG.position.x = 30; scene.updateMatrixWorld(true);
  fp.update(1, scene, camera);
  assert.equal(far.layers.isEnabled(0), true);
});

test('looks only every so often', () => {
  const scene = new THREE.Scene();
  const [g, m] = person(400); scene.add(g);
  const fp = new FarPeople({ far: 150, every: 0.25 });
  const camera = new THREE.PerspectiveCamera();
  fp.update(0.01, scene, camera);
  assert.equal(m.layers.isEnabled(0), false);
  g.position.x = 10; scene.updateMatrixWorld(true);
  fp.update(0.01, scene, camera); // too soon
  assert.equal(m.layers.isEnabled(0), false);
  fp.update(0.3, scene, camera);
  assert.equal(m.layers.isEnabled(0), true);
});

test('never takes your own character off the camera layer', () => {
  const scene = new THREE.Scene();
  const [meG, mine] = person(400); scene.add(meG);
  mine.layers.disable(0); mine.userData.farHidden = true; // (taken for far away earlier)
  const fp = new FarPeople({ far: 150 });
  fp.update(1, scene, new THREE.PerspectiveCamera(), meG);
  assert.equal(mine.layers.isEnabled(0), true);
  assert.equal(mine.userData.farHidden, false);
});

test('takes a whole far person off the camera layer: shadow, hat and all', () => {
  const scene = new THREE.Scene();
  const [g, body] = person(400);
  g.userData.person = true;
  const blob = new THREE.Mesh(new THREE.CircleGeometry(), new THREE.MeshBasicMaterial());
  const hat = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
  g.add(blob); body.add(hat); scene.add(g); scene.updateMatrixWorld(true);
  const fp = new FarPeople({ far: 150 });
  const camera = new THREE.PerspectiveCamera();
  fp.update(1, scene, camera);
  for (const m of [body, blob, hat]) assert.equal(m.layers.isEnabled(0), false);
  const held = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()); // picked up while far away
  body.add(held);
  fp.update(1, scene, camera);
  assert.equal(held.layers.isEnabled(0), false);
  g.position.x = 20; scene.updateMatrixWorld(true);
  fp.update(1, scene, camera);
  for (const m of [body, blob, hat, held]) assert.equal(m.layers.isEnabled(0), true);
});

test('at the 1/4 size far shoes go before the person does', () => {
  const scene = new THREE.Scene(), shoes = (x) => {
    const [g, m] = person(x), s = new THREE.SkinnedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
    g.userData.person = true; s.name = 'Outfit_Shoes_sneaker'; g.add(s); scene.add(g); scene.updateMatrixWorld(true);
    return [g, m, s];
  };
  const [g, body, pair] = shoes(60), fp = new FarPeople({ far: 85, shoes: 45 }), camera = new THREE.PerspectiveCamera(), on = (m) => m.layers.isEnabled(0);
  fp.update(1, scene, camera);
  assert.deepEqual([on(body), on(pair)], [true, false]);
  g.position.x = 20; scene.updateMatrixWorld(true);
  fp.update(1, scene, camera);
  assert.deepEqual([on(body), on(pair)], [true, true]);
  g.position.x = 100; scene.updateMatrixWorld(true);
  fp.update(1, scene, camera);
  assert.deepEqual([on(body), on(pair)], [false, false]);
});
