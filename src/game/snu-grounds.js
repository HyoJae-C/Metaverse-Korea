// The square before Seoul National University's gate at the all-1/4 size
// (?scale=quarter, game/quarter-places-west.js): the steel gate everyone reads
// as "샤", on its real spot and as wide as it is. Its height and strokes are
// made up from its well-known shape until there is a photo to go by.
// Loaded with import() when you come near.
import * as THREE from 'three';
import { build as buildPark } from './park-grounds.js';
import { benches, meshes, painted } from './place-paint.js';

const STEEL = 0x7e8b96, SIDE = 0x67737d;

export function build({ scene, data, groundY, lowSpec = false }) {
  const park = buildPark({ scene, data, groundY, lowSpec }), up = benches(data.benches), { x, z, w, d, h } = data.gate;
  // One stroke between two points of the gate's face, t thick (you come from the north: right is -x).
  const stroke = (a, b, t) => {
    const [ax, ay, bx, by] = [-a[0] * w, a[1] * h, -b[0] * w, b[1] * h], l = Math.hypot(bx - ax, by - ay);
    up.push(painted(new THREE.BoxGeometry(l, t, d).rotateZ(Math.atan2(by - ay, bx - ax)).translate(x + (ax + bx) / 2, (ay + by) / 2, z), STEEL));
    for (const s of [-1, 1]) up.push(painted(new THREE.BoxGeometry(l, t * 0.35, 0.03).rotateZ(Math.atan2(by - ay, bx - ax)).translate(x + (ax + bx) / 2, (ay + by) / 2, z + s * (d / 2 + 0.01)), SIDE));
  };
  stroke([-0.48, 0], [-0.14, 0.98], 0.32); stroke([-0.17, 0.92], [0.1, 0], 0.32); // ㅅ
  stroke([0.24, 0], [0.24, 1], 0.32); stroke([0.24, 0.68], [0.5, 0.68], 0.26); stroke([0.24, 0.42], [0.5, 0.42], 0.26); // ㅑ
  park.group.add(meshes('snu', [], up, lowSpec));
  return park;
}
