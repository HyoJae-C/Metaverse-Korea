// The Anyangcheon riverside park at the all-1/4 size (?scale=quarter,
// game/quarter-places-west.js): what only it has. The paths, pitches and trees
// are drawn as in every park (game/park-grounds.js).
//
//   Three road bridges overhead on their piers (real outlines), and the two
//     low footbridges you cross the river by.
//   The inline rink's blue track, and the park golf course with its 18 flags.
//   Benches along the paths (made up).
//
// Loaded with import() when you come near; two draw calls of its own.
import { BY_40 } from '../core/world-scale.js';
import * as THREE from 'three';
import { build as buildPark } from './park-grounds.js';
import { benches, box, loop, meshes, painted, sheet, shrunk, slab } from './place-paint.js';

const HIGH = 2.3, RAMP = 9; // m: a road bridge over the banks, and how soon it is up

function roadBridge({ a, b, w, len, piers }) {
  const out = [], ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len, h = w / 2;
  const at = (s, t) => [a[0] + ux * s - uz * t, a[1] + uz * s + ux * t];
  const high = (s) => { const k = Math.min(1, Math.min(s, len - s) / RAMP); return HIGH * k * k * (3 - 2 * k); };
  const cuts = [0, 2, 4, 6, 8, 10, ...Array.from({ length: 3 }, (_, i) => 10 + (len - 20) * (i + 1) / 4), len - 10, len - 8, len - 6, len - 4, len - 2, len];
  const strip = (t0, y0, t1, y1, hex) => { // a band along the bridge between two edges
    const pos = [];
    for (let i = 1; i < cuts.length; i++) {
      const [p, q] = [cuts[i - 1], cuts[i]], v = [[p, t0, y0], [q, t0, y0], [q, t1, y1], [p, t0, y0], [q, t1, y1], [p, t1, y1]];
      for (const [s, t, y] of v) { const [x, z] = at(s, t); pos.push(x, high(s) + y, z); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    out.push(painted(g, hex));
  };
  strip(-h, 0.1, h, 0.1, 0x8f9196); strip(-0.06, 0.12, 0.06, 0.12, 0xe8c04a); strip(-h, -0.3, h, -0.3, 0xa9a7a0);
  for (const s of [-1, 1]) { strip(s * h, -0.3, s * h, 0.42, 0xc4c1b8); strip(s * h * 0.5 - 0.03, 0.12, s * h * 0.5 + 0.03, 0.12, 0xf0f0ea); }
  const ry = -Math.atan2(uz, ux);
  for (const s of piers) { const [x, z] = at(s, 0); out.push(painted(box(0.5, Math.max(0.3, high(s) - 0.3), w * 0.8, x, 0, z, ry), 0xb5b2a9)); }
  return out;
}

export function build({ scene, data, groundY, lowSpec = false }) {
  const park = buildPark({ scene, data, groundY, lowSpec }), flat = [], up = benches(data.benches);
  for (const b of data.bridges) up.push(...roadBridge(b));
  for (const l of data.low) for (let i = 1; i < l.length; i++) { // the footbridges: planks and a rail each side
    const [ax, az] = l[i - 1], [bx, bz] = l[i], n = Math.hypot(bx - ax, bz - az), x = (ax + bx) / 2, z = (az + bz) / 2, ry = -Math.atan2(bz - az, bx - ax);
    if (n < 0.05) continue;
    flat.push(painted(sheet([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => [x + (bx - ax) / 2 * s - (bz - az) / n * 0.65 * t, z + (bz - az) / 2 * s + (bx - ax) / n * 0.65 * t]), 0.085), 0xb08a5e));
    for (const t of [-1, 1]) up.push(painted(box(n, 0.05, 0.05, x - (bz - az) / n * 0.7 * t, 0.34 * BY_40, z + (bx - ax) / n * 0.7 * t, ry), 0xdad7cf), ...[-0.45, -0.15, 0.15, 0.45].map((s) => painted(box(0.05, 0.36 * BY_40, 0.05, x + (bx - ax) * s - (bz - az) / n * 0.7 * t, 0, z + (bz - az) * s + (bx - ax) / n * 0.7 * t, ry), 0xdad7cf)));
  }
  flat.push(painted(sheet(data.inline, 0.032), 0x4a86b8), painted(sheet(shrunk(data.inline, 0.72), 0.034), 0x9ccb7a), ...loop(shrunk(data.inline, 0.97), 0.07, 0.05, 0xf3f3ee), ...loop(shrunk(data.inline, 0.86), 0.05, 0.05, 0xf3f3ee));
  flat.push(painted(sheet(data.golf, 0.03), 0x86bd68));
  data.holes.forEach(([x, z], i) => {
    const green = Array.from({ length: 12 }, (_, k) => [x + Math.cos(k / 6 * Math.PI) * 1.1, z + Math.sin(k / 6 * Math.PI) * 0.9]);
    flat.push(painted(sheet(green, 0.05), 0x5fa552));
    up.push(painted(box(0.035, 0.75, 0.035, x, 0, z), 0xf4f4f0), painted(slab([[x, z - 0.012], [x + 0.32, z - 0.012], [x + 0.32, z + 0.012], [x, z + 0.012]], 0.52, 0.2), [0xd9483b, 0xf0c14b, 0x3f7fbf][i % 3]));
  });
  park.group.add(meshes('anyangcheon', flat, up, lowSpec));
  return park;
}
