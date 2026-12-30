// Street lamps along the big streets at the all-1/4 size (?scale=quarter,
// core/world-scale.js): the real streets of game/quarter-map.js stood bare.
// About 9 m tall in Seoul, 2.2 m here, one every 40 real metres on each side
// by turns, the arm over the road. Loaded only with the switch on. The head
// glows after dark; there is no real light (phones), like the lit windows.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { roadFinder } from '../core/world.js';
import { splitInstances } from '../core/split-instances.js';
import { inSlices } from '../core/in-slices.js';

export const LAMP = { h: 2.2, arm: 0.5, every: 10, kerb: 0.32, wide: 2.5, room: 0.12 };

// Where they stand: [x, z, turn (the arm, +x, reaches over the road)].
// blocked(x, z, r): a wall there. trees: [[x, z]] to keep out of.
export function lampSpots(...a) {
  const g = spotSteps(...a);
  for (;;) { const r = g.next(); if (r.done) return r.value; }
}
function* spotSteps(roads, blocked, trees = []) {
  const cell = (x, z) => Math.floor(x / 4) + ',' + Math.floor(z / 4), taken = new Map();
  const put = (x, z) => { const k = cell(x, z); if (!taken.has(k)) taken.set(k, []); taken.get(k).push([x, z]); };
  for (const [x, z] of trees) put(x, z);
  const free = (x, z) => {
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [a, b] of taken.get(cell(x + i * 4, z + j * 4)) || []) if (Math.hypot(a - x, b - z) < 1.2) return false;
    return true;
  };
  const out = [], onRoad = roadFinder(roads);
  for (const r of roads) {
    if (r.k === 'walk' || r.k === 'service' || r.w < LAMP.wide || r.w > 8 || r.slope || r.hill || r.base || r.bridge) continue;
    const off = r.w / 2 + LAMP.kerb;
    let next = LAMP.every / 2, side = 1;
    yield; // (a street at a time: in one go all of Seoul's was a stop just after you arrive)
    for (let i = 0; i + 1 < r.p.length; i++) {
      const [x1, z1] = r.p[i], [x2, z2] = r.p[i + 1], len = Math.hypot(x2 - x1, z2 - z1);
      if (len < 0.01) continue;
      const ux = (x2 - x1) / len, uz = (z2 - z1) / len;
      for (; next < len; next += LAMP.every) {
        side = -side;
        const x = x1 + ux * next - uz * off * side, z = z1 + uz * next + ux * off * side;
        if (blocked(x, z, LAMP.room) || !free(x, z) || onRoad(x, z, 0)) continue;
        put(x, z);
        out.push([x, z, Math.atan2(ux * side, uz * side)]);
      }
      next -= len;
    }
  }
  return out;
}

export async function createStreetLamps({ scene, roads, blocked, trees, dark }) {
  const spots = await inSlices(spotSteps(roads, blocked, trees));
  const group = new THREE.Group();
  group.name = 'street-lamps';
  const { h, arm } = LAMP;
  const pole = mergeGeometries([
    new THREE.CylinderGeometry(0.022, 0.04, h, 5, 1, true).translate(0, h / 2, 0),
    new THREE.BoxGeometry(arm, 0.03, 0.03).translate(arm / 2, h - 0.02, 0),
  ].map((g) => g.toNonIndexed()));
  const head = new THREE.BoxGeometry(0.24, 0.04, 0.1).translate(arm, h - 0.03, 0);
  const glow = new THREE.MeshBasicMaterial({ color: '#cfd2d4' });
  const m = new THREE.Matrix4();
  for (const [geo, mat] of [[pole, new THREE.MeshLambertMaterial({ color: '#5d6166' })], [head, glow]]) {
    const mesh = new THREE.InstancedMesh(geo, mat, spots.length);
    spots.forEach(([x, z, ry], i) => mesh.setMatrixAt(i, m.makeRotationY(ry).setPosition(x, 0, z)));
    mesh.userData.noSnow = true;
    group.add(mesh);
  }
  scene.add(group);
  splitInstances(group);
  const day = new THREE.Color('#cfd2d4'), night = new THREE.Color('#fff0c4');
  let last = -1;
  return {
    group,
    count: spots.length,
    update() {
      const k = Math.max(0, Math.min(1, dark() * 1.6));
      if (Math.abs(k - last) < 0.01) return;
      last = k;
      glow.color.copy(day).lerp(night, k);
    },
  };
}
