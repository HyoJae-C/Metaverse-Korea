// A bike's wheel with spokes, so that you see it roll (Yozi 2027-01-01).
// Tyre, rim and spokes are one mesh, coloured by vertex: a wheel is one draw
// call however much there is on it, and the same wheel is built only once.
import * as THREE from 'three';
import { bakeColors } from './merge-static.js';

const TYRE = '#2b2f36', SPOKE = '#dfe5ea', REFLECTOR = '#ffb02e';
const SPOKES = 5;
const built = new Map();

// fat: the racing bike's deep tyre; rim: the coloured inner rim, if any.
export function makeBikeWheel({ fat = false, rim = null } = {}) {
  const key = `${fat}:${rim}`;
  if (!built.has(key)) {
    const g = new THREE.Group();
    const add = (geo, color) => { const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color })); g.add(m); return m; };
    add(new THREE.TorusGeometry(0.27, fat ? 0.06 : 0.045, 6, 18).rotateY(Math.PI / 2), TYRE);
    if (rim) add(new THREE.TorusGeometry(fat ? 0.2 : 0.22, 0.018, 6, 18).rotateY(Math.PI / 2), rim);
    for (let k = 0; k < SPOKES; k++) add(new THREE.BoxGeometry(0.016, 0.24, 0.016).translate(0, 0.12, 0).rotateX((k / SPOKES) * Math.PI * 2), SPOKE);
    add(new THREE.BoxGeometry(0.05, 0.05, 0.05), SPOKE); // hub
    add(new THREE.BoxGeometry(0.03, 0.07, 0.045).translate(0, 0.14, 0), REFLECTOR); // (on one spoke: a full turn can be followed)
    bakeColors(g);
    built.set(key, g.children[0]);
  }
  const one = built.get(key);
  return new THREE.Mesh(one.geometry, one.material);
}

// How far the wheels turn in a frame, in radians. Slower than real ones: at
// 25 km/h those turn nine times a second, which on a screen flickers or looks
// like rolling backwards. So it grows with the speed up to MAX_TURN, which is
// under half the gap between two spokes at 30 frames a second.
export const TURN_PER_M = 1.45, MAX_TURN = 12; // rad per metre, rad per second
export const wheelTurn = (metres, dt) => Math.sign(metres) * Math.min(Math.abs(metres) * TURN_PER_M, MAX_TURN * Math.min(dt, 1 / 30));

// Rolls a ride's wheels by how far root has come since the last frame, along
// the way it faces. ride.userData.wheels: its meshes.
export function rollWheels(ride, root, dt) {
  const u = ride.userData, { x, z } = root.position;
  if (!u.wheels) return;
  const d = u.at ? (x - u.at.x) * Math.sin(root.rotation.y) + (z - u.at.z) * Math.cos(root.rotation.y) : 0;
  (u.at ||= {}).x = x; u.at.z = z;
  if (Math.abs(d) < 0.001 || Math.abs(d) > 3) return; // (standing, or put down somewhere else)
  const turn = wheelTurn(d, dt);
  for (const w of u.wheels) w.rotation.x = (w.rotation.x + turn) % (Math.PI * 2);
}
