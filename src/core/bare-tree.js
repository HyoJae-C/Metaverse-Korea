// Bare winter trees (Yozi 2026-12-03: the ginkgos' yellow is over, show the
// winter trees with their leaves gone). The street and park trees of
// core/world.js wear these in winter in place of their leafy crowns: a few
// thin limbs out of the trunk top, each forking into twigs. Same trunk, same
// size; the crown is drawn by the same instanced mesh, so the draw calls stay
// the same, and the triangles about the same (round: 108 against 80; ginkgo:
// 120 against 80).
//
// The tips (TIPS) are where Christmas baubles hang and the lights run
// (game/xmas-trees.js), in the crown's own space before its instance scale.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const UP = new THREE.Vector3(0, 1, 0);

// A tapered stick from a to b ([x, y, z]), r0 thick at a and r1 at b.
function stick(a, b, r0, r1, sides) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, sides, 1, true).translate(0, len / 2, 0);
  g.deleteAttribute('uv');
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  return g.translate(A.x, A.y, A.z);
}

// A point r out at angle a (radians), height y.
const out = (r, a, y) => [Math.cos(a) * r, y, Math.sin(a) * r];

// A round street tree (zelkova, plane): five limbs spreading out of the
// trunk top (1.45 m), each forking in two near the old crown's edge
// (1.25 m round at 2.5 m), and a leader up the middle to 3.75 m.
function roundPlan() {
  const limbs = [], twigs = [], tips = [];
  limbs.push([[0, 1.4, 0], [0.05, 3.7, -0.04], 0.1, 0.035]); // (the leader)
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 + 0.3, end = out(0.8, a, 2.75 + (k % 2) * 0.15);
    limbs.push([[0, 1.45, 0], end, 0.085, 0.045]);
    for (const s of [-0.45, 0.4]) {
      const tip = out(1.2, a + s, 3.3 + ((k + (s > 0 ? 1 : 0)) % 3) * 0.15);
      twigs.push([end, tip, 0.045, 0.02]);
      tips.push(tip);
    }
  }
  return { limbs, twigs, tips };
}

// A ginkgo: a straight leader to 5.2 m and limbs in four tiers going up and
// out (old ginkgos are wide), shorter higher up, each with one fork.
function ginkgoPlan() {
  const limbs = [], twigs = [], tips = [];
  limbs.push([[0, 1.4, 0], [0, 5.2, 0], 0.12, 0.035]);
  [[1.9, 1.7, 0.9], [2.7, 1.5, 0.8], [3.5, 1.15, 0.75], [4.1, 0.75, 0.45]].forEach(([y, r, lift], t) => {
    for (const side of [0, Math.PI]) {
      const a = side + t * 1.25, end = out(r, a, y + lift);
      limbs.push([[0, y, 0], end, 0.08 - t * 0.008, 0.035]);
      const tip = out(r * 1.25, a + 0.45, y + lift + 0.55);
      twigs.push([end, tip, 0.035, 0.018]);
      tips.push(end, tip);
    }
  });
  return { limbs, twigs, tips };
}

const PLANS = { round: roundPlan(), ginkgo: ginkgoPlan() };

// The crown geometry for 'round' or 'ginkgo' (limbs 4-sided, twigs 3).
export function bareCrown(kind = 'round') {
  const p = PLANS[kind];
  return mergeGeometries([
    ...p.limbs.map(([a, b, r0, r1]) => stick(a, b, r0, r1, 4)),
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
