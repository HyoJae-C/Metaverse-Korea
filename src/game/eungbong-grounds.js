// Eungbongsan (응봉산) at the all-1/4 size (?scale=quarter): what you see there
// (its land and houses are put into the map by game/quarter-places-east.js;
// tools/seoul-city/build_eungbong.py made the numbers). The hill with its bare
// rock and its ways up, trees (game/park-grounds.js) and the forsythias it is
// known for, the eight-sided pavilion on its top and the climbing walls at its
// foot (both on their real outlines, their looks made up).
import * as THREE from 'three';
import { SEASON, leafColor, leafHash } from '../core/season.js';
import { buildParkGrounds } from './park-grounds.js';
import { heightOn, hillMeshes, offHills, painter, tufts } from './place-hills.js';

const BLOOM = new THREE.Color('#f6cf2a'), green = new THREE.Color('#7da04e'), NEAR = 120; // m: past it no bush is drawn

// The pavilion (팔각정): red posts at the corners, a painted beam, a tiled roof with a knob.
function pavilion(out, p, y) {
  const n = p.length, x = p.reduce((s, q) => s + q[0], 0) / n, z = p.reduce((s, q) => s + q[1], 0) / n, r = Math.max(...p.map((q) => Math.hypot(q[0] - x, q[1] - z)));
  const turn = Math.atan2(p[0][0] - x, p[0][1] - z), ring = (a, b, h, at, hex, open = false) => out.add(new THREE.CylinderGeometry(a, b, h, 8, 1, open).rotateY(turn).translate(x, y + at + h / 2, z), hex);
  ring(r, r + 0.12, 0.06, 0, 0xb9b2a4); // (low: you walk in over it)
  for (const [a, b] of p) { const px = x + (a - x) * 0.86, pz = z + (b - z) * 0.86; out.rod([px, y, pz], [px, y + 1.15, pz], 0.06, 0x9c3b2c); }
  ring(r * 0.92, r * 0.92, 0.14, 1.1, 0x2f7a68, true); ring(r * 0.98, r * 0.92, 0.08, 1.24, 0xb8492f, true);
  ring(r * 0.62, r * 1.25, 0.32, 1.3, 0x4d5358); ring(0.1, r * 0.62, 0.48, 1.62, 0x4d5358); ring(0.03, 0.09, 0.22, 2.1, 0xc9b27a);
  p.forEach((q, i) => { const a = turn + i / n * Math.PI * 2; out.rod([x + Math.sin(a) * r * 1.25, y + 1.33, z + Math.cos(a) * r * 1.25], [x + Math.sin(a) * r * 0.62, y + 1.64, z + Math.cos(a) * r * 0.62], 0.025, 0x3d4246); });
}

// A climbing wall: grey panels with coloured bands, holds all over its sides.
const HOLDS = [0xe5533d, 0xf2b632, 0x3b82c4, 0x49a35b, 0xb45fc0];
function wall(out, { p, h }) {
  out.slab(p, 0, h, 0xd9d4c8); out.slab(p, h, 0.06, 0x8d9296);
  const cx = p.reduce((s, q) => s + q[0], 0) / p.length, cz = p.reduce((s, q) => s + q[1], 0) / p.length;
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.6) return;
    const ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, s = (a[0] - cx) * uz - (a[1] - cz) * ux > 0 ? 1 : -1, ry = -Math.atan2(uz, ux);
    const on = (w, t, d, at, y, hex) => out.box(w, t, d, a[0] + ux * at + uz * s * d / 2, y, a[1] + uz * at - ux * s * d / 2, ry, hex);
    if (h > 2) { on(l * 0.32, h * 0.98, 0.05, l * 0.3, 0, i % 2 ? 0x5b93b8 : 0xd98a4a); on(l, 0.05, 0.07, l / 2, h * 0.5, 0x8d9296); }
    for (let k = 0, n = Math.round(l * h * 3.5); k < n; k++) on(0.09, 0.07, 0.11, (0.06 + leafHash(k * 3 + i, 1.7) * 0.88) * l, 0.12 + leafHash(k * 5 + i, 9.1) * (h - 0.3), HOLDS[k % 5]);
  });
}

export function build({ scene, data, lowSpec = false }) {
  const group = new THREE.Group(), y = heightOn(data.hills);
  group.name = 'eungbong';
  const park = buildParkGrounds({ scene: group, real: { ...data, trees: offHills(data.trees, y) }, y, lowSpec });
  group.add(...hillMeshes(data.hills, y, { cell: 3, rocks: data.rocks }));

  // Forsythias, about 0.5 m high (2 m really): yellow in spring, bare twigs in winter.
  const bushes = tufts(data.bushes.filter((_, i, l) => !lowSpec || leafHash(l[i - i % 2], 9) < 0.7), y, {
    w: SEASON === 'winter' ? 0.055 : 0.24, tint: (h) => (SEASON === 'spring' ? BLOOM : leafColor(green, h)),
  });
  bushes.name = 'eungbong-forsythias';
  group.add(bushes);

  const built = painter(), [H] = data.hills;
  pavilion(built, data.pavilion.p, H.topH);
  for (const w of data.walls) wall(built, w);
  const made = built.mesh('eungbong-built', new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  made.castShadow = !lowSpec;
  group.add(made);

  scene.add(group);
  const [x0, z0, x1, z1] = data.box;
  return {
    group,
    update(p, dt) {
      const far = Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(z0 - p.z, 0, p.z - z1));
      group.visible = far < 520;
      if (!group.visible) return;
      bushes.visible = far < NEAR;
      park.update(p, dt);
    },
  };
}
