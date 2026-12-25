// Bare winter trees (Yozi 2026-12-03: the ginkgos' yellow is over, show the
// winter trees with their leaves gone). The street and park trees of
// core/world.js wear these in winter in place of their leafy crowns: a few
// thin limbs out of the trunk top, a few and plain. Same trunk, same
// size; the crown is drawn by the same instanced mesh, so the draw calls stay
// the same, and the triangles fewer (round: 30 against 80; ginkgo: 42).
//
// The tips (TIPS) are where Christmas baubles hang and the lights run
// (game/xmas-trees.js), in the crown's own space before its instance scale.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TRUNK_K } from './world-scale.js';

const UP = new THREE.Vector3(0, 1, 0);

// A tapered stick from a to b ([x, y, z]), r0 thick at a and r1 at b.
function stick(a, b, r0, r1, sides) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
  const g = new THREE.CylinderGeometry(r1 * TRUNK_K, r0 * TRUNK_K, len, sides, 1, true).translate(0, len / 2, 0);
  g.deleteAttribute('uv');
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  return g.translate(A.x, A.y, A.z);
}

// A point r out at angle a (radians), height y.
const out = (r, a, y) => [Math.cos(a) * r, y, Math.sin(a) * r];

// A round street tree (zelkova, plane): four limbs spreading out of the
// trunk top (1.45 m) to the old crown's edge (1.25 m round at 2.5 m), and a
// leader up the middle to 3.6 m. Kept plain on purpose (Yozi 2026-12-04:
// simpler bare trees, lighter to draw): 30 triangles, less than the leafy
// crown's 80.
function roundPlan() {
  const limbs = [[[0, 1.4, 0], [0.05, 3.6, -0.04], 0.11, 0.04]], tips = []; // (the leader)
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + 0.4, tip = out(1.1, a, 3.1 + (k % 2) * 0.25);
    limbs.push([[0, 1.45, 0], tip, 0.09, 0.035]);
    tips.push(tip);
  }
  return { limbs, twigs: [], tips };
}

// A ginkgo: a straight leader to 5.1 m and limbs in three tiers going up and
// out, shorter higher up. 42 triangles.
function ginkgoPlan() {
  const limbs = [[[0, 1.4, 0], [0, 5.1, 0], 0.13, 0.04]], tips = [];
  [[1.9, 1.8, 1.3], [2.9, 1.4, 1.1], [3.9, 0.9, 0.8]].forEach(([y, r, lift], t) => {
    for (const side of [0, Math.PI]) {
      const tip = out(r, side + t * 1.25, y + lift);
      limbs.push([[0, y, 0], tip, 0.085 - t * 0.01, 0.035]);
      tips.push(tip);
    }
  });
  return { limbs, twigs: [], tips };
}

const PLANS = { round: roundPlan(), ginkgo: ginkgoPlan() };

// The crown geometry for 'round' or 'ginkgo' (3-sided sticks).
export function bareCrown(kind = 'round') {
  const p = PLANS[kind];
  return mergeGeometries([
    ...p.limbs.map(([a, b, r0, r1]) => stick(a, b, r0, r1, 3)),
    ...p.twigs.map(([a, b, r0, r1]) => stick(a, b, r0, r1, 3)),
  ]);
}

// Where things can hang: the twig tips, and points along the limbs (for a
// string of lights), [x, y, z] in the crown's own space.
export const TIPS = { round: PLANS.round.tips, ginkgo: PLANS.ginkgo.tips };
export function limbPoints(kind = 'round', per = 3) {
  const pts = [];
  for (const [a, b] of [...PLANS[kind].limbs.slice(1), ...PLANS[kind].twigs]) {
    for (let i = 1; i <= per; i++) {
      const t = i / (per + 0.5);
      pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
    }
  }
  return pts;
}
