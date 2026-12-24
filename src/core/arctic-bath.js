// The log sauna, the ice hole it looks onto, and the room behind its door, in
// Santa Claus Village (core/arctic-site.js; the play: game/arctic-bath.js).
// Yozi 2026-12-24. Modelled on Finnish lakeside saunas in general, not on one.
import * as THREE from 'three';
import { WOOD } from './arctic-houses.js';

export const ROOM_SAUNA = { w: 10.5, d: 8.5, h: 3.9 };
export const FLOAT_Y = -0.46; // where your feet are in the water (shoulders and head out)
const ALDER = '#d9a266', ALDER2 = '#c98e52', STEEL = '#3a4048';

// The pond's ice, the hole sawn in it, the deck and its ladder, the boards from the sauna.
export function buildAvanto({ L, scene, b, block, bulbs, pools, door }) {
  const A = L.avanto, P = L.pond, x0 = A.x - A.w / 2, x1 = A.x + A.w / 2, z0 = A.z - A.d / 2, z1 = A.z + A.d / 2;
  b.add(new THREE.CircleGeometry(P.r, 48).rotateX(-Math.PI / 2), '#a9d4ee', P.x, 0.008, P.z);
  b.add(new THREE.RingGeometry(P.r, P.r + 0.6, 48).rotateX(-Math.PI / 2), '#f4f8fc', P.x, 0.007, P.z);
  // The water, dark, with a lighter edge under the ice; ripples ride on it.
  b.box(A.w + 0.5, 0.02, A.d + 0.5, A.x, 0.012, A.z, '#e8f6ff');
  b.box(A.w, 0.02, A.d, A.x, 0.02, A.z, '#1d6f9c'); b.box(A.w - 0.4, 0.02, A.d - 0.4, A.x, 0.025, A.z, '#0e3f69');
  // Blocks of sawn ice round three sides.
  for (const [x, z, s, ry] of [[x0 - 0.45, z1 + 0.3, 0.55, 0.3], [x0 - 0.5, A.z + 0.2, 0.42, 0.8], [x1 + 0.5, z1 + 0.2, 0.6, -0.4], [x1 + 0.45, A.z - 0.3, 0.4, 1.0], [A.x + 0.5, z1 + 0.55, 0.45, 0.1], [A.x - 0.7, z1 + 0.6, 0.36, 0.7], [x1 + 0.6, z1 - 0.7, 0.34, 0.5]]) {
    b.box(s, s * 0.8, s, x, s * 0.4, z, '#8fd0f2', { ry }); b.box(s * 0.92, 0.05, s * 0.92, x, s * 0.8 + 0.02, z, '#f4fbff', { ry });
  }
  // The deck on the north side, flush with the ice, a ladder with tall rails into the water.
  const dw = A.w + 1.2, dz = z0 - 1.15;
  for (let i = 0; i < 8; i++) b.box(dw, 0.05, 0.25, A.x, 0.045, z0 - 0.15 - i * 0.285, i % 2 ? ALDER : ALDER2);
  const lx = x1 - 0.5;
  for (const s of [-1, 1]) { b.add(new THREE.CylinderGeometry(0.05, 0.05, 1.15, 8), '#eef3f6', lx + s * 0.34, 0.6, z0 - 0.12); b.add(new THREE.TorusGeometry(0.3, 0.05, 7, 12, Math.PI / 2).rotateY(-Math.PI / 2), '#eef3f6', lx + s * 0.34, 0.87, z0 + 0.0); }
  for (const y of [0.08, 0.2]) b.box(0.66, 0.05, 0.12, lx, y, z0 + 0.1, ALDER);
  // A rope fence behind, two lanterns, towels on a rack.
  const zb = z0 - 2.35;
  for (const s of [-1, 1]) { b.box(0.14, 2.1, 0.14, A.x + s * (dw / 2 + 0.05), 1.05, zb + 0.2, WOOD.trim); bulbs.warm.push([A.x + s * (dw / 2 + 0.05), 2.25, zb + 0.2]); block(A.x + s * (dw / 2 + 0.05), zb + 0.2, 0.4, 0.4); }
  const rx = A.x - dw / 2 - 1.1, rz = dz;
  for (const s of [-1, 1]) b.box(0.09, 1.3, 0.09, rx, 0.65, rz + s * 0.75, WOOD.trim);
  b.box(0.07, 0.07, 1.6, rx, 1.3, rz, WOOD.trim);
  for (const [i, c] of ['#e0482f', '#ffffff', '#2f7fd6'].entries()) { b.box(0.13, 0.8, 0.42, rx, 0.95, rz - 0.48 + i * 0.48, c); b.box(0.135, 0.07, 0.42, rx, 0.68, rz - 0.48 + i * 0.48, i === 1 ? '#2f7fd6' : '#ffffff'); }
  block(rx, rz, 0.3, 1.7);
  // The boards from the sauna's step, over the snow and onto the ice.
  const from = [door.x, door.z - 1.2], to = [A.x - 1.0, zb + 0.4], n = Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 0.42), ry = Math.atan2(to[0] - from[0], to[1] - from[1]);
  for (let i = 0; i <= n; i++) b.box(1.3, 0.04, 0.32, from[0] + (to[0] - from[0]) * i / n, 0.03, from[1] + (to[1] - from[1]) * i / n, i % 2 ? ALDER : ALDER2, { ry });
  pools.push([A.x, dz, 5, 0.85], [door.x, door.z - 1.5, 4.5, 0.85]);
  // Nobody walks into the water: you jump (and the ice blocks are ice blocks).
  block(A.x, A.z + 0.15, A.w + 1.5, A.d + 0.4);
  // Ripples: a few rings that spread and fade.
  const ringGeo = new THREE.RingGeometry(0.9, 1, 36).rotateX(-Math.PI / 2), rings = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: '#bfeaff', transparent: true, opacity: 0, depthWrite: false })); m.position.y = 0.045; m.visible = false; scene.add(m); return { m, t: 9 }; });
  let next = 0;
  return {
    slots: [-1.25, -0.42, 0.42, 1.25].map((dx, i) => ({ x: A.x + dx, z: A.z + (i % 2 ? 0.45 : -0.05) })),
    deck: { x: A.x, z: z0 - 0.75, w: dw, z0: zb, z1: z0 }, out: { x: lx - 0.1, z: z0 - 0.9 }, ladder: { x: lx, z: z0 + 0.25 },
    guard: { x: A.x + dw / 2 + 0.8, z: dz - 0.2, ry: -1.2 }, door, water: A,
    ripple(x, z) { const r = rings[next++ % rings.length]; r.t = 0; r.m.visible = true; r.m.position.x = x; r.m.position.z = z; },
    tick(dt) {
      for (const r of rings) {
        if (!r.m.visible) continue;
        r.t += dt; const k = r.t / 1.5, s = 0.25 + k * 0.75; // (small enough to stay on the water)
        r.m.scale.set(s, 1, s); r.m.material.opacity = 0.8 * (1 - k); if (k >= 1) r.m.visible = false;
      }
    },
  };
}

// The room: three steps of alder benches, the stove full of stones, a window onto the lake.
export function saunaRoom(R) {
  const { b, f, w, d, h, scene, block, seats, tick } = R, back = -d / 2;
  // Upright boards over the back wall behind the benches, each a little different.
  for (let i = 0; i < 30; i++) b.box(0.23, h - 0.7, 0.05, -w / 2 + 0.55 + i * 0.245, h / 2 + 0.25, back + 0.24, i % 2 ? ALDER : ALDER2);
  // Benches: lower and upper along the back wall, stopping short of the stove.
  const bw = 7.0, bx = -w / 2 + 0.35 + bw / 2, zU = back + 0.95, zL = back + 1.95;
  const bench = (z, top, dep) => {
    for (let i = 0; i < 4; i++) b.box(bw, 0.07, dep / 4 - 0.03, bx, top - 0.035, z - dep / 2 + (i + 0.5) * dep / 4, i % 2 ? ALDER : '#e4b27a');
    b.box(bw, 0.12, 0.07, bx, top - 0.13, z + dep / 2 - 0.05, ALDER2);
    for (let i = 0; i < 12; i++) b.box(0.1, top - 0.2, 0.05, bx - bw / 2 + 0.3 + i * (bw - 0.6) / 11, (top - 0.2) / 2, z + dep / 2 - 0.1, '#b57c45');
  };
  bench(zU, 0.96, 0.95); bench(zL, 0.46, 0.95);
  b.box(bw - 0.6, 0.09, 0.07, bx, 1.75, back + 0.36, ALDER2); // the back rest
  block(bx, (zU + zL) / 2, bw, 1.98);
  for (const up of [false, true]) for (let i = 0; i < 5; i++) {
    const x = bx - bw / 2 + 0.8 + i * 1.32 + (up ? 0.05 : 0);
    seats.push({ x, z: (up ? zU : zL) + 0.05, y: up ? 0.54 : 0.04, ry: 0, sauna2: up ? 'upper' : 'lower', stand: [x, zL + 0.95] });
  }
  // A low light behind the back rest and a paper-wood lamp in the corner.
  b.box(bw - 0.8, 0.03, 0.03, bx, 1.68, back + 0.33, '#ffc266', { basic: true });
  // The stove: a steel cage of stones that glow from below, its pipe, a rail round it.
  const sx = w / 2 - 1.75, sz = back + 1.75, stone = new THREE.DodecahedronGeometry(0.17, 0), cols = ['#6d6862', '#57534f', '#7d766e', '#4a4643'];
  b.box(1.5, 0.08, 1.5, sx, 0.05, sz, '#8d8780');
  b.box(1.0, 0.62, 0.95, sx, 0.42, sz, STEEL); b.box(0.62, 0.36, 0.03, sx, 0.42, sz + 0.49, '#1c1f24'); b.box(0.5, 0.26, 0.02, sx, 0.42, sz + 0.51, '#ff8a2a', { basic: true });
  for (let i = 0; i < 4; i++) b.box(0.025, 0.28, 0.03, sx - 0.2 + i * 0.133, 0.42, sz + 0.525, STEEL);
  for (let y = 0; y < 3; y++) for (let i = 0; i < 16 - y * 5; i++) { const a = i * 2.4, r = Math.sqrt((i + 0.4) / (16 - y * 5)) * (0.47 - y * 0.09), g = stone.clone(); g.rotateX(i * 1.3 + y); g.rotateY(i * 0.7); f.add(g, cols[(i + y) % 4], sx + Math.cos(a) * r, 0.86 + y * 0.17, sz + Math.sin(a) * r); }
  for (const [px, pz] of [[-0.5, -0.47], [0.5, -0.47], [-0.5, 0.47], [0.5, 0.47]]) b.box(0.05, 0.5, 0.05, sx + px, 0.96, sz + pz, STEEL);
  for (const y of [0.95, 1.18]) { for (const s of [-1, 1]) { b.box(1.05, 0.03, 0.03, sx, y, sz + s * 0.47, STEEL); b.box(0.03, 0.03, 0.97, sx + s * 0.5, y, sz, STEEL); } }
  b.add(new THREE.CylinderGeometry(0.13, 0.13, h - 1.0, 14), STEEL, sx + 0.1, (h + 1.0) / 2, sz - 0.3);
  for (const [ax, az, lx, lz] of [[-0.95, 0.05, 0.06, 1.8], [0, 0.95, 1.95, 0.06]]) { b.box(lx, 0.07, lz, sx + ax, 0.95, sz + az, ALDER2); b.box(lx, 0.07, lz, sx + ax, 0.55, sz + az, ALDER2); }
  for (const [px, pz] of [[-0.95, 0.95], [0.95, 0.95], [-0.95, -0.85]]) b.box(0.09, 1.0, 0.09, sx + px, 0.5, sz + pz, ALDER);
  block(sx, sz, 2.0, 2.0);
  const ember = new THREE.PointLight(0xff7a2c, 7, 6); ember.position.set(sx - 0.2, 1.5, sz + 0.5); scene.add(ember);
  tick.push((t) => { ember.intensity = 7 + Math.sin(t * 8) * 0.9 + Math.sin(t * 19) * 0.5; });
  // The water bucket and its ladle on the rail's corner, birch whisks on the wall.
  const kx = sx - 1.35, kz = sz + 0.75;
  b.add(new THREE.CylinderGeometry(0.25, 0.2, 0.4, 16), ALDER, kx, 0.2, kz); for (const y of [0.1, 0.31]) b.add(new THREE.TorusGeometry(0.215 + y * 0.12, 0.018, 5, 20).rotateX(Math.PI / 2), STEEL, kx, y, kz);
  b.add(new THREE.CylinderGeometry(0.22, 0.22, 0.02, 16), '#6fc4ea', kx, 0.36, kz); b.add(new THREE.CylinderGeometry(0.02, 0.02, 0.75, 6), ALDER2, kx + 0.12, 0.62, kz, { rz: -0.5 });
  for (const [i, z] of [0.4, 1.1].entries()) { // vihta: birch twigs in leaf
    b.add(new THREE.CylinderGeometry(0.035, 0.045, 0.34, 7), '#e9e0cd', w / 2 - 0.34, 2.25, z);
    for (let k = 0; k < 9; k++) b.add(new THREE.SphereGeometry(0.13, 7, 5), ['#4f9a3a', '#3f8430', '#66b04a'][(k + i) % 3], w / 2 - 0.36 - (k % 2) * 0.05, 1.95 - Math.floor(k / 3) * 0.17, z + ((k % 3) - 1) * 0.13, { sy: 1.2 });
  }
  // Hooks with towels and felt hats by the door, a bench under them.
  const hx = -w / 2 + 0.3, hz = 1.75;
  b.box(0.08, 0.14, 2.7, hx, 1.75, hz, ALDER2);
  for (const [i, c] of ['#ffffff', '#e0482f', '#2f7fd6', '#f2c230'].entries()) { const z = hz - 1.0 + i * 0.66; b.box(0.09, 0.95, 0.42, hx + 0.08, 1.25, z, c); b.box(0.095, 0.08, 0.42, hx + 0.08, 0.92, z, i ? '#ffffff' : '#e0482f'); b.add(new THREE.ConeGeometry(0.17, 0.26, 12), ['#c9bfae', '#8d9a6a', '#b8705a', '#c9bfae'][i], hx + 0.12, 2.0, z); }
  b.box(0.5, 0.08, 2.5, hx + 0.2, 0.45, hz, ALDER); for (const s of [-1, 1]) b.box(0.4, 0.42, 0.08, hx + 0.2, 0.21, hz + s * 1.0, ALDER2);
  block(hx + 0.2, hz, 0.5, 2.5);
  // A slatted mat to the door.
  for (let i = 0; i < 9; i++) b.box(1.5, 0.03, 0.12, 0, 0.02, 2.9 - i * 0.3, ALDER);
  return { kind: 'sauna', stove: { x: sx, y: 1.35, z: sz }, hooks: { x: hx + 0.75, z: hz }, host: { x: sx - 0.6, z: sz + 2.1, ry: -2.4 } };
}
