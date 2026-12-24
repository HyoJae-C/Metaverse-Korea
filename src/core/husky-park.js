// The Husky Park of Rovaniemi and its trail (Yozi 12-24): a yard of kennels
// with resting huskies, the way out to the start, and the packed-snow trail
// through the woods with its banks, lantern posts, arch, humps, logs and bones.
// The rules: core/husky-trail.js; the dogs: core/husky-figure.js; the play: game/arctic-husky.js.
import * as THREE from 'three';
import { HALF, LAP, THINGS, trailAt, trailDist } from './husky-trail.js';
import { recordBoard } from './arctic-signs.js';
import { pennants } from './elf-homes.js';
import { huskyPack, painted, limb, COATS } from './husky-figure.js';

const WOOD = '#8a5a34', LOG = '#c08a55', SNOW = '#f8fbff', RED = '#d42a34';
const rnd = (i) => { const q = Math.sin(i * 127.1 + 11.7) * 43758.5453; return q - Math.floor(q); };

// The trail: a strip with dog tracks down the middle, runner lines and a bank of snow on each side.
function ribbon() {
  // [metres from the middle, height, colour]
  const across = [[-HALF - 1.5, -0.05, '#dfe8f3'], [-HALF - 0.7, 0.42, '#f6faff'], [-HALF, 0.05, '#cfdcec'], [-HALF + 0.5, 0.03, '#eef4fb'], [-1.5, 0.03, '#f7fbff'], [-0.8, 0.03, '#c9d7e9'], [0, 0.03, '#dfe9f5'],
    [0.8, 0.03, '#c9d7e9'], [1.5, 0.03, '#f7fbff'], [HALF - 0.5, 0.03, '#eef4fb'], [HALF, 0.05, '#cfdcec'], [HALF + 0.7, 0.42, '#f6faff'], [HALF + 1.5, -0.05, '#dfe8f3']];
  const n = Math.round(LAP / 1.5), W = across.length, pos = [], col = [], idx = [], c = new THREE.Color(), gap = (s, off) => off < 0 && (s < 7 || s > LAP - 7); // (no bank where the way from the village meets it)
  for (let i = 0; i <= n; i++) {
    const s = i / n * LAP;
    for (const [off, y, hex] of across) {
      const p = trailAt(s, off);
      pos.push(p.x, y > 0.1 ? (gap(s, off) ? 0.03 : y * (0.75 + 0.5 * rnd(Math.round(s / 3) % 200))) : y, p.z);
      c.set(hex).toArray(col, col.length);
    }
    if (i < n) for (let k = 0; k < W - 1; k++) { const a = i * W + k, b = a + 1; idx.push(a, a + W, b, b, a + W, b + W); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
}
function spruce(light) {
  const out = [], n = light ? 6 : 8;
  for (let i = 0; i < (light ? 3 : 4); i++) {
    const r = 0.31 - i * 0.068, y = 0.25 + i * 0.2;
    out.push([new THREE.ConeGeometry(r, 0.36, n).translate(0, y, 0), i % 2 ? '#2f6450' : '#27543f'], [new THREE.ConeGeometry(r * 0.74, 0.225, n).translate(0, y + 0.083, 0), '#eef4fa']);
  }
  out.push([new THREE.CylinderGeometry(0.035, 0.05, 0.2, 5).translate(0, 0.08, 0), '#4a3424']);
  return painted(out);
}
const boneGeo = () => {
  const G = '#ffd23f', out = [[limb([-0.27, 0, 0], [0.27, 0, 0], 0.075, 0.075, 8), G]];
  for (const s of [-1, 1]) for (const k of [-1, 1]) out.push([new THREE.SphereGeometry(0.115, 9, 7).translate(s * 0.31, k * 0.085, 0), G]);
  return painted(out);
};
const humpGeo = () => painted([[new THREE.SphereGeometry(0.95, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.62, 0.85), SNOW], [new THREE.SphereGeometry(0.55, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.7, 1).translate(0.62, 0, 0.35), '#dbe6f2'],
  [limb([0.1, 0.5, 0], [0.25, 1.25, 0.05], 0.03, 0.02, 5), WOOD], [new THREE.BoxGeometry(0.36, 0.2, 0.02).translate(0.42, 1.12, 0.05), '#ff7a2f']]); // (an orange flag: seen from afar)
const logGeo = () => painted([[new THREE.CylinderGeometry(0.27, 0.3, 2.3, 10).rotateZ(Math.PI / 2).translate(0, 0.26, 0), '#7a5136'], [new THREE.CylinderGeometry(0.2, 0.2, 2.32, 10).rotateZ(Math.PI / 2).translate(0, 0.26, 0), '#e0b57c'],
  [new THREE.CapsuleGeometry(0.17, 1.7, 3, 8).rotateZ(Math.PI / 2).scale(1, 0.6, 1.1).translate(0, 0.5, 0), SNOW], [limb([0.5, 0.4, 0], [0.8, 0.95, 0.1], 0.06, 0.03, 6), '#7a5136']]);

// b: the site's Batch; block(x, z, sx, sz); hang: core/arctic-signs.js's hangSign.
export function buildHuskyPark({ L, scene, b, block, hang, bulbs, pools, light, ROOM }) {
  const H = L.husky, G = L.gate, St = L.start, x0 = H.x - H.w / 2, x1 = H.x + H.w / 2, z0 = H.z - H.d / 2, z1 = H.z + H.d / 2;
  const obj = new THREE.Object3D();
  scene.add(ribbon());

  // ---- the woods the trail runs through ----
  const spots = [];
  for (let i = 0; spots.length < (light ? 170 : 330) && i < 3000; i++) {
    const s = rnd(i) * LAP, side = rnd(i + 5000) < 0.5 ? -1 : 1, p = trailAt(s, side * (HALF + 2.6 + rnd(i + 9000) ** 1.6 * 15));
    if ((Math.abs(p.x) < ROOM.w / 2 + 1 && Math.abs(p.z) < ROOM.d / 2 + 1) || trailDist(p.x, p.z) < HALF + 2.4 || (p.x > 55 && Math.abs(p.z - St.z) < 7)) continue;
    spots.push([p.x, p.z, 4.5 + rnd(i + 300) * 6]);
  }
  const treeGeo = spruce(light), treeMat = new THREE.MeshLambertMaterial({ vertexColors: true }), PARTS = 8; // (by direction from the village: those behind you are not drawn)
  for (let k = 0; k < PARTS; k++) {
    const own = spots.filter(([x, z]) => Math.floor((Math.atan2(z, x) / (Math.PI * 2) + 0.5) * PARTS) % PARTS === k);
    if (!own.length) continue;
    const wood = new THREE.InstancedMesh(treeGeo, treeMat, own.length);
    own.forEach(([x, z, h], i) => { obj.position.set(x, 0, z); obj.rotation.set(0, i, 0); obj.scale.set(h, h, h); obj.updateMatrix(); wood.setMatrixAt(i, obj.matrix); });
    wood.computeBoundingSphere(); scene.add(wood);
  }
  obj.scale.set(1, 1, 1);

  // ---- lantern posts along both sides, closer in the bends (red arrows there) ----
  const posts = [], arrows = [];
  for (let s = 9; s < LAP - 6; s += 15) for (const side of [-1, 1]) { const p = trailAt(s + (side > 0 ? 7 : 0), side * (HALF + 1.1)); posts.push([p.x, p.z, p.ry]); }
  for (let s = 20; s < LAP - 12; s += 6) { const m = trailAt(s); if (Math.abs(m.bend) > 0.045) { const p = trailAt(s, -Math.sign(m.bend) * (HALF + 1.5)); arrows.push([p.x, p.z, p.ry, Math.sign(m.bend)]); } }
  const postMesh = new THREE.InstancedMesh(painted([[new THREE.CylinderGeometry(0.05, 0.06, 1.7, 6).translate(0, 0.85, 0), WOOD], [new THREE.ConeGeometry(0.2, 0.16, 6).translate(0, 2.0, 0), SNOW]]), new THREE.MeshLambertMaterial({ vertexColors: true }), posts.length);
  posts.forEach(([x, z], i) => { obj.position.set(x, 0, z); obj.rotation.set(0, i, 0); obj.updateMatrix(); postMesh.setMatrixAt(i, obj.matrix); bulbs.warm.push([x, 1.8, z]); });
  postMesh.frustumCulled = false; scene.add(postMesh);
  // A board with a red chevron, facing whoever comes; it points into the bend.
  const chevron = (k) => painted([[new THREE.BoxGeometry(1.3, 0.8, 0.06).translate(0, 1.15, 0), '#ffffff'], [new THREE.BoxGeometry(0.09, 1.1, 0.09).translate(0, 0.5, 0.06), WOOD],
    ...[-0.3, 0.12].flatMap((x) => [1, -1].map((u) => [new THREE.BoxGeometry(0.46, 0.17, 0.05).rotateZ(-k * u * 0.8).translate(k * (x + 0.08), 1.15 + u * 0.15, -0.05), RED]))]);
  for (const k of [-1, 1]) {
    const list = arrows.filter((a) => a[3] === k);
    if (!list.length) continue;
    const im = new THREE.InstancedMesh(chevron(k), new THREE.MeshLambertMaterial({ vertexColors: true }), list.length);
    list.forEach(([x, z, ry], i) => { obj.position.set(x, 0, z); obj.rotation.set(0, ry, 0); obj.updateMatrix(); im.setMatrixAt(i, obj.matrix); });
    im.frustumCulled = false; scene.add(im);
  }

  // ---- the arch over the start and finish, a chequered line under it ----
  const a0 = trailAt(0), put = (off, along) => trailAt(along, off);
  for (const s of [-1, 1]) { const p = put(s * (HALF + 0.9), 0); b.add(new THREE.CylinderGeometry(0.2, 0.24, 4.9, 10), LOG, p.x, 2.45, p.z); b.add(new THREE.SphereGeometry(0.32, 10, 6), SNOW, p.x, 4.95, p.z, { sy: 0.6 }); }
  b.box(HALF * 2 + 2.4, 0.26, 0.3, a0.x, 4.6, a0.z, LOG, { ry: a0.ry });
  hang(scene, b, 'race', HALF * 2 + 0.2, a0.x, 3.62, a0.z, a0.ry, { two: true, bulbs: bulbs.mini });
  { const e = [-1, 1].map((k) => put(k * (HALF + 0.9), 0)); for (const [i, q] of e.entries()) for (const along of [-7, 7]) { const p = put((i ? 1 : -1) * (HALF + 1.6), along); b.box(0.13, 2.7, 0.13, p.x, 1.35, p.z, RED); b.add(new THREE.SphereGeometry(0.13, 8, 6), '#ffc12e', p.x, 2.78, p.z); pennants(b, [q.x, 4.4, q.z], [p.x, 2.7, p.z], ['#d8203a', '#ffffff', '#2f6fd6', '#ffc12e'], 0.3); } }
  for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { const p = put(-HALF + 0.31 + i * (HALF * 2 / 16), j * 0.6 - 0.3); b.box(HALF * 2 / 16, 0.012, 0.6, p.x, 0.045, p.z, (i + j) % 2 ? '#22252c' : '#ffffff', { ry: a0.ry }); }
  for (let i = 0; i < 13; i++) { const p = put(-HALF - 0.6 + i * (HALF * 2 + 1.2) / 12, 0); bulbs.mini.push([p.x, 4.86, p.z]); }

  // ---- the things on the trail: one instanced set of each ----
  const things = {};
  for (const [kind, geo, mat] of [['hump', humpGeo()], ['log', logGeo()], ['bone', boneGeo(), new THREE.MeshBasicMaterial({ vertexColors: true })]]) {
    const im = new THREE.InstancedMesh(geo, mat || new THREE.MeshLambertMaterial({ vertexColors: true }), THINGS.filter((o) => o.kind === kind).length);
    im.frustumCulled = false; scene.add(im); things[kind] = im;
  }
  // got: Set of the indexes gone on my screen; t: seconds (the bones turn).
  function showThings(got, t = 0, all = true) {
    const n = { hump: 0, log: 0, bone: 0 };
    THINGS.forEach((o, i) => {
      const k = n[o.kind]++, bone = o.kind === 'bone';
      if (!all && !bone) return;
      const s = got?.has(i) ? 0.0001 : 1;
      obj.position.set(o.x, bone ? 0.75 + Math.sin(t * 3 + o.s) * 0.1 : 0, o.z); obj.rotation.set(0, bone ? t * 2.4 + o.s : o.ry, 0); obj.scale.set(s, s, s); obj.updateMatrix();
      things[o.kind].setMatrixAt(k, obj.matrix);
    });
    obj.scale.set(1, 1, 1);
    for (const im of Object.values(things)) im.instanceMatrix.needsUpdate = true;
  }
  showThings(null);

  // ---- the yard: a fence with an opening to the south, kennels, straw, bowls ----
  const rail = (ax, az, bx, bz) => {
    const len = Math.hypot(bx - ax, bz - az), n = Math.round(len / 2), along = Math.abs(bx - ax) > Math.abs(bz - az);
    for (let i = 0; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; b.box(0.13, 1.05, 0.13, x, 0.52, z, WOOD); b.box(0.2, 0.08, 0.2, x, 1.08, z, SNOW); }
    for (const y of [0.42, 0.82]) b.box(along ? len : 0.07, 0.09, along ? 0.07 : len, (ax + bx) / 2, y, (az + bz) / 2, LOG);
    block((ax + bx) / 2, (az + bz) / 2, along ? len : 0.25, along ? 0.25 : len);
  };
  const way = 2.2;
  rail(x0, z0, x1, z0); rail(x0, z0, x0, z1); rail(x1, z0, x1, z1); rail(x0, z1, H.x - way, z1); rail(H.x + way, z1, x1, z1);
  const roofs = [RED, '#2f6fb6', '#1f7a44', '#e2a53a'], beds = [];
  const kennel = (x, z, ry, i) => {
    const c = Math.cos(ry), s = Math.sin(ry), at = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c];
    const box = (w, h, d, dx, y, dz, color, o = {}) => { const [px, pz] = at(dx, dz); b.box(w, h, d, px, y, pz, color, { ry, ...o }); };
    box(1.3, 0.14, 1.5, 0, 0.12, 0, WOOD); box(1.15, 0.8, 1.35, 0, 0.58, 0, i % 2 ? LOG : '#b57f4c');
    for (const y of [0.35, 0.58, 0.81]) box(1.17, 0.018, 1.37, 0, y, 0, WOOD);
    const roof = new THREE.ExtrudeGeometry(new THREE.Shape([[-0.82, 0.9], [0, 1.5], [0.82, 0.9]].map((q) => new THREE.Vector2(...q))), { depth: 1.7, bevelEnabled: false }).translate(0, 0, -0.85);
    b.add(roof, roofs[i % 4], x, 0, z, { ry });
    b.add(new THREE.CapsuleGeometry(0.2, 1.3, 3, 9).rotateX(Math.PI / 2).scale(2.6, 0.55, 1), SNOW, x, 1.42, z, { ry });
    { const [px, pz] = at(0, 0.69); b.add(new THREE.CircleGeometry(0.3, 16, 0, Math.PI), '#2a1a12', px, 0.55, pz, { ry }); b.add(new THREE.PlaneGeometry(0.6, 0.36), '#2a1a12', px, 0.37, pz, { ry }); }
    { const [px, pz] = at(0, 1.55); b.add(new THREE.CylinderGeometry(0.75, 0.85, 0.06, 14), '#d9bd6a', px, 0.03, pz); beds.push([px, pz, ry, i]); }
    { const [px, pz] = at(0.75, 1.0); b.add(new THREE.CylinderGeometry(0.17, 0.13, 0.12, 12), '#4a90c8', px, 0.07, pz); }
    block(x, z, Math.abs(c) * 1.4 + Math.abs(s) * 1.6, Math.abs(s) * 1.4 + Math.abs(c) * 1.6);
  };
  [-4.9, -1.65, 1.65, 4.9].forEach((dx, i) => kennel(H.x + dx, z0 + 1.6, 0, i));
  kennel(x0 + 1.6, H.z + 1.2, Math.PI / 2, 4); kennel(x1 - 1.6, H.z + 1.2, -Math.PI / 2, 5);
  pools.push([H.x, H.z, 8, 0.6], [G.x, G.z, 5, 0.6], [St.x - 5, St.z, 6, 0.6]);

  // ---- the gate from the village, the way out to the start, its board ----
  for (const s of [-1, 1]) { b.add(new THREE.CylinderGeometry(0.17, 0.2, 3.6, 9), LOG, G.x, 1.8, G.z + s * 2.4); block(G.x, G.z + s * 2.4, 0.5, 0.5); bulbs.warm.push([G.x, 3.85, G.z + s * 2.4]); }
  b.box(0.3, 0.24, 5.4, G.x, 3.45, G.z, LOG); b.add(new THREE.CapsuleGeometry(0.14, 5, 3, 8).rotateX(Math.PI / 2), SNOW, G.x, 3.62, G.z, { sy: 0.6 });
  hang(scene, b, 'husky', 4.5, G.x, 2.72, G.z, Math.PI / 2, { two: true, bulbs: bulbs.mini });
  { // a carved husky's head on the gate, crossed skis behind it, pennants to either side
    const ears = new THREE.ConeGeometry(0.2, 0.5, 4), at = (g, c, dz, y, dx = 0, o) => b.add(g, c, G.x + dx, y, G.z + dz, o);
    at(new THREE.SphereGeometry(0.62, 14, 10), '#46566c', 0, 4.25); for (const k of [-1, 1]) {
      at(ears.clone(), '#46566c', k * 0.36, 4.88, 0, { rx: k * 0.2 }); at(new THREE.CylinderGeometry(0.06, 0.06, 2.9, 6).scale(1, 1, 1.6), k > 0 ? RED : '#2f6fd6', 0, 4.35, 0, { rx: k * 0.95 });
      for (const q of [-1, 1]) { at(new THREE.SphereGeometry(0.33, 10, 8), '#ffffff', q * 0.24, 4.1, k * 0.36); at(new THREE.SphereGeometry(0.075, 7, 6), '#2f9bf0', q * 0.22, 4.36, k * 0.56, { basic: true }); }
      at(new THREE.SphereGeometry(0.2, 10, 8), '#ffffff', 0, 4.08, k * 0.62); at(new THREE.SphereGeometry(0.09, 8, 6), '#1a1f28', 0, 4.18, k * 0.8);
      b.box(0.13, 2.6, 0.13, G.x + 0.4, 1.3, G.z + k * 7, WOOD); pennants(b, [G.x, 3.5, G.z + k * 2.5], [G.x + 0.4, 2.6, G.z + k * 7], ['#2f6fd6', '#ffffff'], 0.35);
    }
  }
  for (const z of [St.z - 3.6, St.z + 3.6]) { // ropes between posts, lamps on them
    for (let x = 51; x <= 71; x += 4) { if (z < St.z && Math.abs(x - H.x) < 3) continue; b.box(0.12, 1.1, 0.12, x, 0.55, z, WOOD); bulbs.mini.push([x, 1.16, z]); }
  }
  // Through the drifts: snow walls either side, and the rope where the trail begins.
  for (const s of [-1, 1]) { block(67.4, St.z + s * 4.4, 10.8, 0.6); for (let i = 0; i < 5; i++) b.add(new THREE.SphereGeometry(1.5, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#f4f8fc', 63.4 + i * 2, 0, St.z + s * 5.4, { sy: 0.8 }); }
  block(72.2, St.z, 0.4, 9.4);
  for (const z of [-3, -1, 1, 3]) b.box(0.12, 1.0, 0.12, 72, 0.5, St.z + z, RED); b.box(0.06, 0.08, 7.4, 72, 0.9, St.z, '#ffffff');
  // The record board: a roofed stand with a gold cup on top, turned to whoever walks up (core/arctic-signs.js paints it).
  const board = { x: 66, z: St.z + 3.2, ry: Math.PI + 0.55 }, records = recordBoard();
  {
    const c = Math.cos(board.ry), k = Math.sin(board.ry), at = (dx, dz) => [board.x + dx * c + dz * k, board.z - dx * k + dz * c], W = 3.3, Hb = W * 0.78, y = 0.75 + Hb / 2;
    const add = (geo, color, dx, py, dz, o = {}) => { const [px, pz] = at(dx, dz); b.add(geo, color, px, py, pz, { ry: board.ry, ...o }); };
    add(new THREE.BoxGeometry(W + 0.1, Hb + 0.05, 0.12), '#4a2714', 0, y, 0);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(W, Hb), records.mat), [fx, fz] = at(0, 0.075); face.position.set(fx, y, fz); face.rotation.y = board.ry; scene.add(face);
    for (const s of [-1, 1]) {
      add(new THREE.CylinderGeometry(0.13, 0.15, 3.5, 9), LOG, s * (W / 2 + 0.12), 1.75, 0);
      add(new THREE.BoxGeometry(W * 0.62, 0.1, 1.0).rotateZ(-s * 0.36).translate(s * W * 0.29, 0, 0), RED, 0, 3.72, 0.1); add(new THREE.CapsuleGeometry(0.17, W * 0.5, 3, 8).rotateZ(Math.PI / 2).scale(1, 0.8, 3).rotateZ(-s * 0.36).translate(s * W * 0.29, 0.12, 0), SNOW, 0, 3.72, 0.1);
      const [lx, lz] = at(s * (W / 2 + 0.12), 0.5); bulbs.warm.push([lx, 3.1, lz]);
      add(new THREE.TorusGeometry(0.17, 0.045, 6, 12), '#ffcb2e', s * 0.3, 4.98, 0.1);
    }
    add(new THREE.CylinderGeometry(0.34, 0.16, 0.5, 14), '#ffcb2e', 0, 4.95, 0.1); add(new THREE.CylinderGeometry(0.07, 0.07, 0.25, 8), '#e2a51e', 0, 4.62, 0.1); add(new THREE.CylinderGeometry(0.24, 0.28, 0.16, 12), WOOD, 0, 4.45, 0.1); // the cup
    for (let i = 0; i <= 8; i++) { const [px, pz] = at((i / 8 - 0.5) * W, 0.62); bulbs.mini.push([px, 3.62 - Math.abs(i / 8 - 0.5) * 1.15, pz]); }
    pools.push([board.x - 1, board.z - 1.6, 3.4, 0.9]);
  }
  block(board.x + 0.1, board.z + 0.2, 3, 1.2);

  // ---- the resting dogs, and room in the same pack for every team on the trail ----
  const pack = huskyPack(6 + 4 * (light ? 5 : 9), light);
  scene.add(pack.root);
  const home = beds.map(([x, z, ry, i]) => ({ x, z, ry: ry + (rnd(i + 70) - 0.5) * 0.8, coat: i % COATS.length, sit: i % 3 !== 1, i, love: 0, y: 0.03 }));
  function restingDogs(t, p) {
    for (const im of Object.values(things)) im.visible = !p || this.racing || p.x > 40; // (on the trail, out of sight from the village)
    if (p && Math.hypot(p.x - H.x, p.z - H.z) > 48) return; // (too far to see)
    // They look round, wag, and turn to whoever comes near.
    for (const d of home) {
      const near = p && Math.hypot(p.x - d.x, p.z - d.z) < 3.2, want = near ? Math.atan2(p.x - d.x, p.z - d.z) : beds[d.i][2] + Math.sin(t * 0.23 + d.i * 2) * 0.7;
      d.ry += Math.atan2(Math.sin(want - d.ry), Math.cos(want - d.ry)) * 0.06; d.love = Math.max(0, d.love - 1 / 60);
      pack.put({ coat: d.coat, x: d.x, z: d.z, y: d.y + (d.love ? Math.abs(Math.sin(t * 9)) * 0.12 : 0), ry: d.ry + Math.sin(t * (near ? 11 : 2) + d.i) * (near ? 0.05 : 0.015), sit: d.sit && !d.love ? 1 : 0, nod: Math.sin(t * 1.3 + d.i * 1.7) * 0.03 });
    }
  }
  return {
    pack, home, restingDogs, showThings, board, records, startSpot: { x: St.x, z: St.z }, yardDoor: { x: H.x, z: z1 + 1 }, musher: { x: 62.6, z: St.z - 2.4, ry: -0.6 },
    // Where walking people may stand past the village's edge: the way to the start.
    inWay: (x, z) => x < 74 && Math.abs(z - St.z) < 5,
  };
}
