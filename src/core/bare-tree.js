// Bare winter trees (Yozi 2026-12-03: the ginkgos' yellow is over, show the
// winter trees with their leaves gone). The street and park trees of
// core/world.js wear these in winter in place of their leafy crowns: a few
// thin limbs out of the trunk top, a few and plain. Same trunk, same
// size.
//
// Reshaped 2026-12-28 (they read as posts with sticks stuck on): the trunk
// narrows into its limbs, every limb forks once, and the trunk, the limbs and
// the square of earth it stands in are one mesh, one draw call a kind.
//
// The tips (TIPS) are where Christmas baubles hang and the lights run
// (game/xmas-trees.js), in the crown's own space before its instance scale.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TRUNK_K } from './world-scale.js';

const UP = new THREE.Vector3(0, 1, 0);

// A tapered stick from a to b ([x, y, z]), r0 thick at a and r1 at b (0: a point).
function stick(a, b, r0, r1, sides) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
  const g = new THREE.CylinderGeometry(r1 * TRUNK_K, r0 * TRUNK_K, len, sides, 1, true).translate(0, len / 2, 0).toNonIndexed();
  g.deleteAttribute('uv');
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  return g.translate(A.x, A.y, A.z);
}

// A point r out at angle a (radians), height y.
const out = (r, a, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
const FORK = 0.5; // how far along a limb its side twig leaves it

// A round street tree (zelkova): five limbs opening like a vase out of a
// short trunk, up to the old crown's height.
function roundPlan(N = 5) {
  const limbs = [], twigs = [], tips = [];
  for (let k = 0; k < N; k++) {
    const a = (k / N) * Math.PI * 2 + 0.4, tip = out(0.95 + (k % 2) * 0.2, a, 3.5 - (k % 3) * 0.22), knee = out(0.42, a + 0.12, 2.15 + (k % 2) * 0.2);
    limbs.push([[0, 1.1, 0], knee, 0.12, 0.075], [knee, tip, 0.075, 0]);
    twigs.push([knee, out(0.85, a + 0.75, 2.95 + (k % 2) * 0.3), 0.06, 0]);
    tips.push(tip);
  }
  return { trunk: [[0, 0, 0], [0, 1.2, 0], 0.24, 0.16], limbs, twigs, tips };
}

// A ginkgo: a straight leader to 5.1 m, and limbs going up it in turn, long
// and low to short and high.
function ginkgoPlan() {
  const limbs = [[[0, 1.6, 0], [0.04, 5.1, 0.03], 0.15, 0]], twigs = [], tips = [];
  for (let k = 0; k < 7; k++) {
    const y = 1.5 + k * 0.42, a = k * 2.4, r = 1.35 - k * 0.13, up = 1.35 - k * 0.09, tip = out(r, a, y + up);
    limbs.push([[0, y, 0], tip, 0.09 - k * 0.005, 0]);
    tips.push(tip);
    if (k < 5) twigs.push([out(r * FORK, a, y + up * FORK), out(r * 0.8, a + 0.65, y + up * 1.15), 0.055, 0]);
  }
  return { trunk: [[0, 0, 0], [0, 1.65, 0], 0.26, 0.15], limbs, twigs, tips };
}

const PLANS = { round: roundPlan(), ginkgo: ginkgoPlan() }, LIGHT = roundPlan(4);

// Every corner of a geometry in one colour.
function paint(g, hex) {
  const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  return g.setAttribute('color', new THREE.BufferAttribute(a, 3));
}

// The square of earth a street tree stands in, on the pavement (no underside).
// A tree in a park is set PIT lower, so that it stands in the grass.
export const PIT = 0.13;
function pit() {
  const side = new THREE.CylinderGeometry(0.42, 0.45, PIT, 4, 1, true).translate(0, PIT / 2, 0), top = new THREE.CircleGeometry(0.42, 4, Math.PI / 2).rotateX(-Math.PI / 2).translate(0, PIT, 0);
  return [[side, 0xa08c78], [top, 0x7d6450]].map(([g, hex]) => {
    g.deleteAttribute('uv');
    return paint(g.rotateY(Math.PI / 4).toNonIndexed(), hex);
  });
}

// A whole bare tree, 'round' or 'ginkgo'. Coloured by corner (white wood, for
// the instance's bark colour). light: a plainer round one for
// the woods, on the grass.
export function bareTree(kind = 'round', light = false) {
  const p = light ? LIGHT : PLANS[kind];
  return mergeGeometries([
    stick(...p.trunk, light ? 4 : 6), ...p.limbs.map((l) => stick(...l, 3)), ...(light ? [] : p.twigs).map((l) => stick(...l, 3)),
  ].map((g) => paint(g, 0xffffff)).concat(light ? [] : pit()));
}

// A red pine (소나무), the evergreen on Seoul's streets: a leaning, reddish
// trunk under flat cushions of needles. 4.9 m tall, as the pointed one.
export function redPine() {
  const cushion = (x, y, z, r, h, hex) => {
    const g = new THREE.IcosahedronGeometry(1, 0); // (soft: every corner faces out)
    g.deleteAttribute('uv');
    g.attributes.normal.array.set(g.attributes.position.array);
    return paint(g.scale(r, h, r).rotateY(x * 3 + y).translate(x, y, z), hex);
  };
  return mergeGeometries([
    ...[[[0, 0, 0], [0.22, 1.7, 0.05], 0.24, 0.17, 5], [[0.22, 1.65, 0.05], [-0.05, 3.9, 0], 0.17, 0.08, 4], [[0.18, 2.1, 0.05], [0.95, 2.75, 0.2], 0.09, 0.05, 3], [[0.08, 2.7, 0], [-0.8, 3.3, -0.2], 0.08, 0.05, 3]].map((l) => paint(stick(...l), 0x94634c)),
    cushion(0.95, 2.95, 0.2, 0.85, 0.42, 0x4f8a52), cushion(-0.75, 3.5, -0.2, 0.95, 0.46, 0x57945a), cushion(0.05, 4.3, 0.05, 1.05, 0.6, 0x609f60),
    ...pit(),
  ]);
}

// Where things can hang: the twig tips, and points along the limbs (for a
// string of lights), [x, y, z] in the tree's own space.
export const TIPS = { round: PLANS.round.tips, ginkgo: PLANS.ginkgo.tips };
export function limbPoints(kind = 'round', per = 3) {
  const pts = [];
  for (const [a, b] of [...PLANS[kind].limbs.slice(kind === 'ginkgo' ? 1 : 0), ...PLANS[kind].twigs]) {
    for (let i = 1; i <= per; i++) {
      const t = i / (per + 0.5);
      pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
    }
  }
  return pts;
}
