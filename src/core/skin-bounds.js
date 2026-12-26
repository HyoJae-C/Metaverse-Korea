// The room a skinned mesh (a person) takes, for three.js to tell whether it is
// on the screen. three.js works it out bone by bone, corner by corner, the first
// time each one is drawn: 10 to 40 ms a person, so a street stopped for a moment
// as its people came into view. Here it is the shape as modelled, taken once a
// shape, wide enough to hold it bent, sitting or dancing.
import * as THREE from 'three';

THREE.SkinnedMesh.prototype.computeBoundingSphere = function () {
  const g = this.geometry;
  if (!g.boundingSphere) g.computeBoundingSphere();
  this.boundingSphere ||= new THREE.Sphere();
  this.boundingSphere.copy(g.boundingSphere);
  this.boundingSphere.radius += g.boundingSphere.center.length();
};

// A mesh's box in its rest pose, in its own space; measured once a shape.
const boxes = new WeakMap();
export function restBox(mesh) {
  let box = boxes.get(mesh.geometry);
  if (!box) {
    mesh.computeBoundingBox();
    boxes.set(mesh.geometry, box = mesh.boundingBox.clone());
  }
  return box.clone();
}
