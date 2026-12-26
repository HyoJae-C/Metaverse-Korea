// The street's people size (core/world-scale.js): a person, a pet or any
// other animal is drawn at PEOPLE_K whenever it stands in the street scene,
// at 1 anywhere else (an interior). Checked as the scene places it, so one
// walking through a door changes size on the spot. root.userData.k says the
// size it is drawn at.
import { PEOPLE_K } from './world-scale.js';

let streetScene = null;
export function setStreetScene(scene) { streetScene = scene; }
// How big it is drawn, against its size indoors.
export const personK = (root) => root?.userData.k || 1;
// resize(k): how it takes its size (the whole root, unless it says otherwise).
export function streetSize(root, resize = (k) => root.scale.setScalar(k), size = PEOPLE_K) {
  if (size === 1) return root;
  const place = root.updateMatrixWorld;
  // Its size for the scene it is in; true when that changed.
  const take = () => {
    let top = root;
    while (top.parent) top = top.parent;
    const k = top === streetScene ? size : 1;
    if (root.userData.k === k) return false;
    root.userData.k = k;
    resize(k);
    return true;
  };
  // (The street's own walk, core/visible-matrices.js, passes by what a person
  // wears hidden: three.js's would place all ~35 parts of everyone, each frame.)
  root.takeSize = take;
  root.updateMatrixWorld = function (force) { place.call(this, take() || force); };
  return root;
}
