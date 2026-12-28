// Who shows in Seoul Forest's Mirror Pond, and how their image is made (core/pond-mirror.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createPondMirror, pondDistance, whoShows } from '../src/core/pond-mirror.js';

const pond = { x: 10, z: 0, l: 5, w: 1, ax: 1, az: 0 };
const who = (x, z, kind = 'person') => { const g = new THREE.Group(); g.userData[kind] = true; g.position.set(x, 0, z); g.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshBasicMaterial())); return g; };

test('how far someone is from the water', () => {
  assert.equal(pondDistance(pond, 12, 0.5), 0);
  assert.equal(pondDistance(pond, 10, 3), 2);
  assert.equal(pondDistance({ ...pond, ax: 0, az: 1 }, 10, 7), 2, 'turned a quarter');
});

test('you first, then the nearest, and only by the water', () => {
  const me = who(10, 4), near = who(10, 2), pet = who(10, 3, 'animal'), far = who(10, 9), hidden = who(10, 2), tree = new THREE.Group();
  hidden.visible = false;
  const all = [tree, far, near, pet, hidden, me];
  assert.deepEqual(whoShows(all, me, pond, 9), [me, near, pet]);
  assert.deepEqual(whoShows(all, me, pond, 2), [me, near]);
});

test('an image stands upside down under the water, only while the pond is in view', () => {
  const scene = new THREE.Scene(), me = who(10, 2), camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  scene.add(me);
  const m = createPondMirror(scene, pond, { y: -0.06, max: 2 });
  const look = (z) => { camera.position.set(10, 2, -6); camera.lookAt(10, 0, z); camera.updateMatrixWorld(); scene.updateMatrixWorld(); scene.onBeforeRender(null, scene, camera); };
  m.me = me;
  look(2);
  const [img] = m.group.children, box = new THREE.Box3().copy(img.geometry.boundingBox || (img.geometry.computeBoundingBox(), img.geometry.boundingBox)).applyMatrix4(img.matrixWorld);
  assert.ok(img.visible && img.geometry === me.children[0].geometry, 'the same geometry');
  assert.ok(Math.abs(box.max.y + 0.12) < 1e-6 && Math.abs(box.min.y + 1.12) < 1e-6);
  look(-20);
  assert.equal(m.shown, 0);
  assert.ok(!img.visible);
});
