// People and pets in still water (Seoul Forest's Mirror Pond; Yozi
// 2026-12-29: "내 얼굴도 비치게"). As the trees there, whoever stands by the
// edge is drawn once more, upside down under the water: the ground hides it
// everywhere but in the pond. No second picture of the park is drawn: each
// part of them (body, hair, clothes, what they hold) is drawn again from the
// same geometry, material and bones, so it moves as they do and holds no
// memory of its own. Only those near the water, only while the pond is in
// view, and only a few at once (you always, then the nearest).
import * as THREE from 'three';

const NEAR = 4; // m from the water's edge: further off, the bank hides their image
export const MIRROR_MAX = { phone: 2, big: 6 }; // people and pets at once, you included

// How far (x, z) is from a pond's edge, 0 inside. pond: { x, z, l, w, ax, az }:
// its middle, its half length and half width, and which way its length runs.
export function pondDistance(pond, x, z) {
  const dx = x - pond.x, dz = z - pond.z;
  const u = Math.abs(dx * pond.ax + dz * pond.az) - pond.l, v = Math.abs(dz * pond.ax - dx * pond.az) - pond.w;
  return Math.hypot(Math.max(0, u), Math.max(0, v));
}

// Who is in the water, of a scene's children: you first, then the nearest.
export function whoShows(children, me, pond, max) {
  const out = [];
  for (const root of children) {
    if (!root.visible || (!root.userData.person && !root.userData.animal)) continue;
    const d = pondDistance(pond, root.position.x, root.position.z);
    if (d < NEAR) out.push({ root, d: root === me ? -1 : d });
  }
  return out.sort((a, b) => a.d - b.d).slice(0, max).map((o) => o.root);
}

export function createPondMirror(scene, pond, { y = 0, max = MIRROR_MAX.big } = {}) {
  const group = new THREE.Group(), flip = new THREE.Matrix4().makeScale(1, -1, 1).setPosition(0, 2 * y, 0);
  group.name = 'pond-mirror';
  group.matrixAutoUpdate = false;
  group.updateMatrixWorld = () => {}; // (placed below, once everyone else is)
  scene.add(group);
  const plain = [], skinned = []; // the images, used again each frame
  let np = 0, ns = 0;
  const frustum = new THREE.Frustum(), view = new THREE.Matrix4();
  const ball = new THREE.Sphere(new THREE.Vector3(pond.x, y, pond.z), Math.hypot(pond.l, pond.w));
  const image = (o) => {
    const list = o.isSkinnedMesh ? skinned : plain, k = o.isSkinnedMesh ? ns++ : np++;
    let m = list[k];
    if (!m) {
      m = list[k] = o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry, o.material) : new THREE.Mesh(o.geometry, o.material);
      m.matrixAutoUpdate = false; m.frustumCulled = false;
      group.add(m);
    }
    m.visible = true;
    m.geometry = o.geometry; m.material = o.material; m.renderOrder = o.renderOrder;
    m.morphTargetInfluences = o.morphTargetInfluences; m.morphTargetDictionary = o.morphTargetDictionary;
    if (o.isSkinnedMesh) { m.skeleton = o.skeleton; m.bindMatrix.copy(o.bindMatrix); m.bindMatrixInverse.copy(o.bindMatrixInverse); }
    m.matrixWorld.multiplyMatrices(flip, o.matrixWorld);
  };
  const walk = (o) => {
    if (o.isMesh && !o.isInstancedMesh && o.layers.mask & 1 && !(o.material.transparent && !o.material.depthWrite)) image(o); // (not their soft shadow)
    for (const c of o.children) if (c.visible) walk(c);
  };
  const api = { me: null, group, shown: 0 };
  // (just before the room is drawn: everyone's place this frame is known)
  scene.onBeforeRender = (_, __, camera) => {
    np = ns = 0; api.shown = 0;
    if (camera.matrixWorld.elements[13] > y && frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)).intersectsSphere(ball)) {
      const who = whoShows(scene.children, api.me, pond, max);
      api.shown = who.length;
      who.forEach(walk);
    }
    for (let i = np; i < plain.length; i++) plain[i].visible = false;
    for (let i = ns; i < skinned.length; i++) skinned[i].visible = false;
  };
  return api;
}
