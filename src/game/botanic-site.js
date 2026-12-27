// What Seoul Botanic Park looks like from the street (loaded by
// game/botanic-near.js when you come near): the glass greenhouse, closed
// (core/greenhouse-shell.js), the lid over the garden with its gates
// (core/botanic-lid-model.js), and what is outside it: the Open Forest's
// trees, flower beds, reeds and benches, instanced. The greenhouse and the
// garden themselves are rooms (core/greenhouse-room.js, core/theme-garden.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PEOPLE_K } from '../core/world-scale.js';
import { buildGreenhouseShell } from '../core/greenhouse-shell.js';
import { buildBotanicLid } from '../core/botanic-lid-model.js';
import { createPlanting } from '../core/garden-kit.js';
import { SEASON, TURNED, MIX, leafColor, leafHash } from '../core/season.js';

// The flower field by season (core/season.js has summer and autumn today):
// stripes of these colours, kind: the drawn tuft (core/garden-kit.js).
export const FIELD_FLOWERS = {
  spring: { colors: ['#e8423a', '#f5c832', '#f28ab0', '#fbf7f2'], ground: '#5fa04a', kind: 'tulips' }, // tulips
  summer: { colors: ['#6f8fe0', '#a47ad8', '#f29ac0', '#8fc0f0'], ground: '#4f8f4a', kind: 'daisies' }, // hydrangeas
  autumn: { colors: ['#f29ac0', '#fbf7f2', '#d94f9a', '#f2c230'], ground: '#6f9a52', kind: 'daisies' }, // cosmos
  winter: { colors: ['#e6d9b0', '#d9c89a', '#efe6c8'], ground: '#b8a45a', kind: 'plumes' }, // silver grass
};

export function buildBotanicSite(l) {
  const U = PEOPLE_K; // (the park's own things go by the people)
  const group = new THREE.Group();
  group.name = 'botanic';
  group.position.set(l.x, 0, l.z);
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v4 = new THREE.Vector3(), s4 = new THREE.Vector3();

  // --- The greenhouse's glass (its inside is a room), and the garden's lid ----------
  const shell = buildGreenhouseShell({ r: l.r / l.k, doors: l.doors });
  shell.scale.setScalar(l.k);
  group.add(shell);
  const [ox, oz] = l.lid, { group: lid, near } = buildBotanicLid([l.x - ox, l.z - oz, l.r]);
  lid.position.set(ox - l.x, 0, oz - l.z);
  group.add(lid);

  // --- The park: trees, flower beds, reeds (instanced) -----------------------------
  const up = new THREE.Vector3(0, 1, 0), inst = (geo, color, n) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color }), n); group.add(m); return m; };
  const P = (x, z) => v4.set(x, 0, z); // (the map's spots are in metres from the greenhouse's middle)
  const trees = l.trees || [], leafy = trees.filter((t) => !t[3]), pines = trees.filter((t) => t[3]);
  const T = 0.55; // (a real 14 m tree)
  if (trees.length) {
    const trunks = inst(new THREE.CylinderGeometry(0.2, 0.3, 3, 5, 1, true).translate(0, 1.5, 0), '#6b4a32', trees.length);
    trees.forEach(([x, z, s], i) => trunks.setMatrixAt(i, m4.compose(P(x, z), q4.setFromAxisAngle(up, i), s4.set(s * T, s * T, s * T))));
    const crowns = inst(new THREE.IcosahedronGeometry(2.1, 0).translate(0, 4.3, 0), TURNED ? '#e6e6e6' : '#5d8f4a', Math.max(1, leafy.length));
    const greens = ['#5d8f4a', '#6f9a52', '#4f8045', '#7aa35a'].map((c) => new THREE.Color(c));
    leafy.forEach(([x, z, s], i) => { crowns.setMatrixAt(i, m4.compose(P(x, z), q4.setFromAxisAngle(up, i * 0.7), s4.set(s * T, s * 0.92 * T, s * T))); crowns.setColorAt(i, leafColor(greens[i % 4], leafHash(i, 9), MIX.park)); });
    crowns.count = leafy.length;
    const cones = inst(new THREE.ConeGeometry(1.7, 4.6, 7).translate(0, 4.6, 0), '#3c6b3e', Math.max(1, pines.length));
    pines.forEach(([x, z, s], i) => cones.setMatrixAt(i, m4.compose(P(x, z), q4.setFromAxisAngle(up, i), s4.set(s * T, s * 1.1 * T, s * T))));
    cones.count = pines.length;
  }
  const beds = l.beds || [];
  if (beds.length) {
    const FL = ['#f2668a', '#f2c230', '#a06ad8', '#f08a4a', '#fbf7f2'].map((c) => new THREE.Color(c));
    const soil = inst(new THREE.CylinderGeometry(1, 1.05, 0.18, 14).translate(0, 0.09, 0), '#7a5a40', beds.length), per = 14;
    const blooms = inst(new THREE.OctahedronGeometry(0.24, 0).translate(0, 0.42, 0), '#ffffff', beds.length * per);
    beds.forEach(([x, z, r, c], i) => {
      soil.setMatrixAt(i, m4.compose(P(x, z), q4.identity(), s4.set(r, U, r)));
      for (let k = 0; k < per; k++) { const a = k * 2.4, d = r * 0.86 * Math.sqrt((k + 0.5) / per); blooms.setMatrixAt(i * per + k, m4.compose(v4.set(x + Math.cos(a) * d, 0, z + Math.sin(a) * d), q4.identity(), s4.set(U, (1 + (k % 3) * 0.25) * U, U))); blooms.setColorAt(i * per + k, FL[(c + (k % 4 === 0 ? 4 : 0)) % 5]); }
    });
  }
  const reeds = l.reeds || [];
  if (reeds.length) {
    const tuft = mergeGeometries([0, 1, 2, 3, 4].map((k) => new THREE.ConeGeometry(0.07, 1.5 + (k % 3) * 0.3, 4).translate(Math.cos(k * 1.3) * 0.25, 0.8, Math.sin(k * 1.3) * 0.25)));
    const r = inst(tuft, '#b8a45a', reeds.length);
    reeds.forEach(([x, z], i) => r.setMatrixAt(i, m4.compose(P(x, z), q4.setFromAxisAngle(up, i * 1.7), s4.set(U, (0.85 + (i % 4) * 0.12) * U, U))));
  }
  // The theme garden's flower field: the season's flowers in stripes of colour,
  // a low clump every metre or so over a darker ground.
  const fields = l.fields || []; let tall = null, mid = null;
  if (fields.length) {
    const inP = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
    const F = FIELD_FLOWERS[SEASON] || FIELD_FLOWERS.summer;
    const ground = new THREE.Mesh(mergeGeometries(fields.map((p) => new THREE.ShapeGeometry(new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, 0.04, 0))), new THREE.MeshLambertMaterial({ color: F.ground }));
    ground.matrixAutoUpdate = false;
    group.add(ground);
    const spots = [], STEP = 0.7;
    for (const p of fields) {
      const xs = p.map((q) => q[0]), zs = p.map((q) => q[1]);
      for (let x = Math.min(...xs); x < Math.max(...xs); x += STEP) for (let z = Math.min(...zs); z < Math.max(...zs); z += STEP) {
        const k = spots.length + 1, px = x + (leafHash(k, 1) - 0.5) * 0.6, pz = z + (leafHash(k, 2) - 0.5) * 0.6;
        if (inP(px, pz, p)) spots.push([px, pz]);
      }
    }
    const plants = createPlanting(); tall = new THREE.Group(); group.add(tall);
    spots.forEach(([x, z], i) => plants.tuft(F.kind, F.colors[(Math.floor((x * 0.8 + z * 0.6) / 4.5 + 100) + (leafHash(i, 4) < 0.12 ? 1 : 0)) % F.colors.length], x, z, 0.42 + leafHash(i, 3) * 0.2)); // stripes across the field, a stray one here and there
    plants.build(tall);
    mid = fields.map((p) => p.reduce((s, q) => [s[0] + q[0] / p.length, s[1] + q[1] / p.length], [0, 0])); // (its tufts only from close by, like the lid's flowers)
  }
  // Wood: the footbridges' boards and rails, the lookout deck, the park's
  // benches and the photo frame in the flowers (boxes, one mesh).
  const boxes = []; // [x, y, z, sx, sy, sz, turn, colour]
  const WOOD = '#b88a5a', RAIL = '#8a6240';
  const along = (p, w, rails, y = 0.07) => {
    for (let i = 1; i < p.length; i++) {
      const [ax, az] = p[i - 1], [bx, bz] = p[i], len = Math.hypot(bx - ax, bz - az), t = Math.atan2(bx - ax, bz - az), nx = Math.cos(t), nz = -Math.sin(t), mx = (ax + bx) / 2, mz = (az + bz) / 2;
      boxes.push([mx, y, mz, w, 0.1, len + 0.3, t, WOOD]);
      if (rails) for (const sd of [-1, 1]) {
        const ox = nx * sd * (w / 2 - 0.08 * U), oz = nz * sd * (w / 2 - 0.08 * U);
        boxes.push([mx + ox, 1.0 * U, mz + oz, 0.09 * U, 0.09 * U, len + 0.2, t, RAIL]);
        for (let d = 0; d < len; d += 2.2 * U) boxes.push([ax + ox + (bx - ax) * (d / len), 0.55 * U, az + oz + (bz - az) * (d / len), 0.11 * U, 0.95 * U, 0.11 * U, t, RAIL]);
      }
    }
  };
  for (const p of l.bridges || []) along(p, 2.6 * U, true);
  if (l.deck) {
    const [[ax, az], [bx, bz]] = l.deck, t = Math.atan2(bx - ax, bz - az), W2 = 3.2 * U;
    along(l.deck, W2, true);
    boxes.push([bx, 1.0 * U, bz, W2, 0.09 * U, 0.09 * U, t, RAIL]); // the rail across the end
  }
  const parkBenches = l.benches || [];
  for (const [x, z, ry] of parkBenches) {
    const c = Math.cos(ry), sn = Math.sin(ry);
    boxes.push([x, 0.44 * U, z, 1.7 * U, 0.08 * U, 0.5 * U, ry, WOOD], [x - sn * 0.24 * U, 0.72 * U, z - c * 0.24 * U, 1.7 * U, 0.4 * U, 0.07 * U, ry, WOOD]);
    for (const u of [-0.7 * U, 0.7 * U]) boxes.push([x + c * u - sn * 0.1 * U, 0.36 * U, z - sn * u - c * 0.1 * U, 0.08 * U, 0.72 * U, 0.4 * U, ry, RAIL]);
  }
  // The photo frame: stand behind it with the flowers and the glass house at your back.
  let frame = null;
  if (fields.length) {
    const big = fields.reduce((a, b) => (Math.abs(b.reduce((t, q, i) => t + q[0] * b[(i + 1) % b.length][1] - b[(i + 1) % b.length][0] * q[1], 0)) > Math.abs(a.reduce((t, q, i) => t + q[0] * a[(i + 1) % a.length][1] - a[(i + 1) % a.length][0] * q[1], 0)) ? b : a));
    const fx = big.reduce((t, q) => t + q[0], 0) / big.length, fz = big.reduce((t, q) => t + q[1], 0) / big.length, t = Math.atan2(fx, fz), c = Math.cos(t), sn = Math.sin(t), WHITE = '#fbf7f2';
    frame = { x: fx, z: fz, ry: t };
    for (const u of [-1.3 * U, 1.3 * U]) boxes.push([fx + c * u, 1.15 * U, fz - sn * u, 0.14 * U, 2.3 * U, 0.14 * U, t, WHITE]);
    for (const y of [0.55 * U, 2.25 * U]) boxes.push([fx, y, fz, 2.74 * U, 0.14 * U, 0.14 * U, t, WHITE]);
  }
  if (boxes.length) {
    const b = inst(new THREE.BoxGeometry(1, 1, 1), '#ffffff', boxes.length), col = new THREE.Color();
    boxes.forEach(([x, y, z, sx, sy, sz, t, c], i) => { b.setMatrixAt(i, m4.compose(v4.set(x, y, z), q4.setFromAxisAngle(up, t), s4.set(sx, sy, sz))); b.setColorAt(i, col.set(c)); });
  }
  group.traverse((o) => { if (o.isInstancedMesh) { o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; o.computeBoundingSphere(); } });
  group.updateMatrixWorld(true);

  // --- What you can't walk through (the district's metres) -------------------------
  const W = (p) => p.map(([x, z]) => [l.x + x, l.z + z]);
  const benches = parkBenches.map(([x, z, ry]) => ({ x, z, ry }));
  const colliders = [
    ...benches.map((b) => { const c = Math.cos(b.ry), s = Math.sin(b.ry); return W([[-0.85, -0.25], [0.85, -0.25], [0.85, 0.25], [-0.85, 0.25]].map(([u, v]) => [b.x + (u * c + v * s) * U, b.z - (u * s - v * c) * U])); }),
    ...(frame ? [-1.3 * U, 1.3 * U].map((u) => { const x = frame.x + Math.cos(frame.ry) * u, z = frame.z - Math.sin(frame.ry) * u; return W([[x - 0.12, z - 0.12], [x + 0.12, z - 0.12], [x + 0.12, z + 0.12], [x - 0.12, z + 0.12]]); }) : []),
  ];
  const seats = benches.flatMap((b) => { const c = Math.cos(b.ry), s = Math.sin(b.ry); return [-0.45 * U, 0.45 * U].map((u) => ({ x: l.x + b.x + u * c, z: l.z + b.z - u * s, ry: b.ry, stand: [l.x + b.x + u * c + 0.85 * s * U, l.z + b.z - u * s + 0.85 * c * U], street: true })); });
  return { group, colliders, seats, near: (p) => { near(p.x - ox, p.z - oz); if (tall) tall.visible = mid.some(([x, z]) => Math.hypot(p.x - l.x - x, p.z - l.z - z) < 58); } };
}
