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
  root.updateMatrixWorld = function (force) {
    let top = this;
    while (top.parent) top = top.parent;
    const k = top === streetScene ? size : 1;
    if (this.userData.k !== k) { this.userData.k = k; resize(k); force = true; }
    place.call(this, force);
  };
  return root;
}
