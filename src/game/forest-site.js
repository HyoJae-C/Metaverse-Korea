// What Seoul Forest looks like from the street (loaded by game/botanic-near.js
// when you come near): a hedge round its real ground, an autumn wood over it
// and a gate at each of its six ways in, a walk under real trees going in
// behind it and bending out of sight (a picture hung there looked flat, Yozi
// 2026-12-29: "매우 어색"). Nothing of the park itself is drawn out here: that is
// a room (core/seoul-forest-room.js). Always autumn, as it is in there.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex } from '../core/three-kit.js';
import { createPlanting, rnd } from '../core/garden-kit.js';
import { GATES, LIDS, inLids, lidEdge } from '../core/seoul-forest-lid.js';

const FONT = '"Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif';
const CELL = 48, FAR = 190, WHOLE = 26, LEAVES = 34, HEDGE = 0.9; // m: a stretch of the wood; how far off it is drawn, whole trees, and leaves
const GATE_FAR = 95, GROVE = 11, WALK = 26; // m: how far off a gate's leafy trees are drawn; how far from it they stand; the length of its walk
const COLORS = [['#d9862e', '#e59a3c', '#c9742a'], ['#e0aa2c', '#ecc04a', '#cf9626'], ['#b8402c', '#cc5238', '#a03626'], ['#5f8f48', '#74a558', '#4f7f3e'], ['#a8703c', '#ba8248', '#946030']];
const LEAFY = [['#d6502f', '#e2683a', '#b9402b'], ['#f0a23a', '#e88a2c', '#d47822'], ['#f2c838', '#f7da62', '#dfae22'], ['#d29a55', '#e2b06a', '#bb8444'], ['#6c9a4a', '#7fae58', '#5a863f']]; // (the room's own trees)

export function buildForestSite(l) {
  const group = new THREE.Group(), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s3 = new THREE.Vector3(), tint = new THREE.Color();
  group.name = 'forest-site';
  group.position.set(l.x, 0, l.z); group.updateMatrixWorld(true);
  const world = new THREE.Group(); world.position.set(-l.x, 0, -l.z); group.add(world); // (everything below in the city's metres)
  const still = (geo, mat) => { const m = new THREE.Mesh(geo, mat); world.add(m); return m; };
  const lam = (o) => new THREE.MeshLambertMaterial(o);
  const offGate = (x, z) => Math.min(...GATES.map((g) => Math.hypot(x - g.at[0], z - g.at[1])));

  // The walk in from each gate: straight, then bending away behind the trees.
  const walks = GATES.map((g, i) => {
    const [nx, nz] = g.n, turn = [1, 1, -1, 1, -1, 1][i], pts = [];
    for (let u = -2; u <= WALK; u += 1) { const b = turn * Math.max(0, u - (g.id === 'flower' ? 0 : 6)) ** 2 * 0.026; pts.push([g.at[0] - nx * u - nz * b, g.at[1] - nz * u + nx * b]); }
    return { g, pts, w: i ? 1.15 : 1.75, P: createPlanting(), g3: new THREE.Group(), far: [] };
  });
  const offWalk = (x, z, w) => Math.min(...w.pts.map((p) => Math.hypot(p[0] - x, p[1] - z)));

  // --- The hedge, clipped square, open at the gates ----------------------------
  const hedge = [];
  for (const p of LIDS) p.forEach(([ax, az], i) => {
    const [bx, bz] = p[(i + 1) % p.length], len = Math.hypot(bx - ax, bz - az), n = Math.ceil(len / 3);
    const piece = (t, long) => { const x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (long < 1.5 && (GATES.some((q, j) => Math.hypot(x - q.at[0], z - q.at[1]) < (j ? 1.35 : 2.1) + long / 2) || walks.some((w) => offWalk(x, z, w) < w.w + 0.2))) return; const g = new THREE.BoxGeometry(0.7, HEDGE, long), uv = g.attributes.uv; for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) * long * 0.62, uv.getY(j)); hedge.push(g.rotateY(Math.atan2(bx - ax, bz - az)).translate(x, HEDGE / 2, z)); };
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, by = offGate(ax + (bx - ax) * t, az + (bz - az) * t) < 5 ? 4 : 1; for (let q = 0; q < by; q++) piece((k + (q + 0.5) / by) / n, len / n / by + (by > 1 ? 0 : 0.25)); } // (in short pieces by a gate, up to its posts)
  });
  const leaves = canvasTex(256, 256, (g) => { g.fillStyle = '#5a7f42'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 700; i++) { g.fillStyle = ['#486c38', '#6f9650', '#87a85c', '#b5843c'][i % 9 ? i % 3 : 3]; g.beginPath(); g.ellipse(rnd(i, 1) * 256, rnd(i, 2) * 256, 9, 5, i, 0, 6.3); g.fill(); } });
  leaves.wrapS = leaves.wrapT = THREE.RepeatWrapping;
  still(mergeGeometries(hedge), lam({ map: leaves })).name = 'hedge';

  // --- The wood: thick by the edge, wider and trunkless further in ----------------
  const cells = new Map(), cellOf = (x, z) => { const k = Math.floor(x / CELL) + ',' + Math.floor(z / CELL); let c = cells.get(k); if (!c) cells.set(k, c = { list: [], deep: [], P: createPlanting(), g: new THREE.Group(), near: 0, x: (Math.floor(x / CELL) + 0.5) * CELL, z: (Math.floor(z / CELL) + 0.5) * CELL }); return c; };
  const xs = LIDS.flat().map((p) => p[0]), zs = LIDS.flat().map((p) => p[1]);
  let k = 0;
  // By a gate the trees are the room's own kind, all leaves; from far off, a ball each.
  const leafy = (w, x, z, i) => { const c = Math.floor(rnd(i, 6) * 5), h = 1.9 + rnd(i, 7) * 0.8, s = 0.95 + rnd(i, 8) * 0.35; const C = LEAFY[c], y = h + 0.6 * s; w.P.bar('#6f5a48', [x, 0, z], [x, h, z], 0.17 * s + 0.05, 'trunk'); w.P.add('ball', C[2], x, y, z, 1.15 * s, 0.85 * s, 1.15 * s, 0, 0, 0, 0.1); w.P.crown('clump', C, x, y, z, 1.5 * s, 1.15 * s, 1.5 * s, 34, 1.5 * s, -0.6); w.far.push([x, h, z, s * 1.25, LEAFY[c], i]); };
  const grow = (step, d0, d1) => {
    for (let x = Math.min(...xs); x < Math.max(...xs); x += step) for (let z = Math.min(...zs); z < Math.max(...zs); z += step) {
      k++; const X = x + (rnd(k, 1) - 0.5) * step * 0.8, Z = z + (rnd(k, 2) - 0.5) * step * 0.8;
      if (!inLids(X, Z)) continue;
      const d = lidEdge(X, Z); if (d < d0 || d >= d1 || offGate(X, Z) < 4.4 || walks.some((w) => offWalk(X, Z, w) < w.w + 3.4)) continue;
      const deep = d1 > 50, s = deep ? 1.9 + rnd(k, 3) * 0.7 : 1.15 + rnd(k, 3) * 0.55, C = COLORS[Math.floor(rnd(k, 5) * 5)], c = cellOf(X, Z), H = deep ? 2.6 + rnd(k, 4) : 1.7 + rnd(k, 4) * 0.9;
      if (!deep && offGate(X, Z) < GROVE) { leafy(walks.reduce((a, b) => (Math.hypot(X - b.g.at[0], Z - b.g.at[1]) < Math.hypot(X - a.g.at[0], Z - a.g.at[1]) ? b : a)), X, Z, k); continue; }
      (deep ? c.deep : c.list).push([X, H, Z, s, C, k]);
      if (d < 5) { c.near = 1; c.P.crown('clump', C, X, H + s * 0.55, Z, s * 0.95, s * 0.95, s * 0.95, 16, s * 0.72, -0.8); }
    }
  };
  grow(3.3, 1, 11); grow(6.2, 11, 999);
  for (const w of walks) for (let i = 0; i < w.pts.length - 1; i++) {
    const [ax, az] = w.pts[i], [bx, bz] = w.pts[i + 1], l = Math.hypot(bx - ax, bz - az), sx = -(bz - az) / l, sz = (bx - ax) / l;
    if (i < 3) continue; // (out on the street)
    for (const s of [-1, 1]) {
      if (i % 3 === 1 && i > 5 && inLids(ax, az)) leafy(w, ax + sx * s * (w.w + 0.95), az + sz * s * (w.w + 0.95), ++k);
      if (i % 3 === 2 && i > 5) leafy(w, ax + sx * s * (w.w + 3.1), az + sz * s * (w.w + 3.1), ++k);
      const q = w.w + 0.3 + rnd(++k, 4) * 0.25; w.P.tuft(i % 2 ? 'daisies' : 'plumes', i % 2 ? ['#ffffff', '#ffd3e4', '#f7da62'][i % 3] : '#dcc592', ax + sx * s * q, az + sz * s * q, i % 2 ? 0.42 : 0.5);
    }
  }
  // By the edge a tree is two balls on a trunk (its colour times the tree's own); further in, and from afar, one ball.
  const paint = (g, hex) => { const h = g.index ? g.toNonIndexed() : g, c = tint.set(hex), a = new Float32Array(h.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) { a[i] = c.r; a[i + 1] = c.g; a[i + 2] = c.b; } h.setAttribute('color', new THREE.BufferAttribute(a, 3)); return h; };
  const whole = mergeGeometries([paint(new THREE.IcosahedronGeometry(1, 0).translate(0, 0.5, 0), '#ffffff'), paint(new THREE.IcosahedronGeometry(0.72, 0).translate(0.3, 1.15, 0.12), '#fff3e2'), paint(new THREE.CylinderGeometry(0.1, 0.15, 3, 3, 1, true).translate(0, -1.4, 0), '#6a5648')]);
  const ball = paint(new THREE.IcosahedronGeometry(1, 0).scale(1, 1.3, 1).translate(0.1, 0.65, 0), '#ffffff'), mat = lam({ vertexColors: true });
  const stand = (geo, list) => { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach(([x, y, z, s, C, i], n) => { m.setMatrixAt(n, m4.compose(v.set(x, y, z), q4.setFromAxisAngle(up, i), s3.set(s, s, s))); m.setColorAt(n, tint.set(C[i % 3])); }); m.computeBoundingSphere(); m.name = 'forest-trees'; world.add(m); return m; };
  for (const c of cells.values()) {
    c.m = stand(whole, c.list); c.far = stand(ball, c.list); c.in = stand(ball, c.deep);
    if (c.near) { c.P.build(c.g); c.g.visible = false; world.add(c.g); }
  }

  for (const w of walks) { w.P.build(w.g3); w.g3.visible = false; world.add(w.g3); w.m = stand(ball, w.far); w.at = w.g.at; }
  // The walks' paving.
  still(mergeGeometries(walks.map((w) => {
    const pos = [], idx = [];
    w.pts.forEach(([x, z], i) => { const a = w.pts[Math.max(0, i - 1)], b = w.pts[Math.min(w.pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), sx = -(b[1] - a[1]) / l * w.w, sz = (b[0] - a[0]) / l * w.w; pos.push(x + sx, 0.07, z + sz, x - sx, 0.07, z - sz); if (i) { const n = i * 2; idx.push(n - 2, n - 1, n, n - 1, n + 1, n); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  })), lam({ color: '#eccfbf', side: THREE.DoubleSide })).name = 'forest-walks';

  // --- The gates: a wooden frame with its name ----------------------------------------
  const wood = [], signs = [];
  GATES.forEach((g, i) => {
    const put = (geo) => geo.rotateY(g.face).translate(g.at[0], 0, g.at[1]), main = i === 0, W = main ? 2.1 : 1.35, H = main ? 2.5 : 2.05;
    for (const s of [-1, 1]) wood.push(put(new THREE.BoxGeometry(0.2, H, 0.2).translate(s * W, H / 2, 0.1)));
    wood.push(put(new THREE.BoxGeometry(W * 2 + 0.7, 0.2, 0.26).translate(0, H, 0.1)), put(new THREE.BoxGeometry(W * 2 + 0.3, 0.12, 0.2).translate(0, H - 0.62, 0.1)));
    const sg = new THREE.PlaneGeometry(W * 2 - 0.2, 0.46), uv = sg.attributes.uv; for (let j = 0; j < 4; j++) uv.setY(j, 1 - (i + 1 - uv.getY(j)) / GATES.length); signs.push(put(sg.translate(0, H - 0.31, 0.16)));
  });
  still(mergeGeometries(wood), lam({ color: '#8a6446' }));
  still(mergeGeometries(signs), new THREE.MeshBasicMaterial({ map: canvasTex(512, 100 * GATES.length, (c) => { c.fillStyle = '#2f6b3c'; c.fillRect(0, 0, 512, 600); c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; GATES.forEach((g, i) => { c.font = `800 46px ${FONT}`; c.fillText('서울숲 ' + g.name.ko, 256, i * 100 + 38); c.font = `600 24px ${FONT}`; c.fillText('Seoul Forest · ' + g.name.en, 256, i * 100 + 78); }); }) }));
  world.traverse((o) => { o.matrixAutoUpdate = false; o.updateMatrix(); });
  group.updateMatrixWorld(true);
  return { group, colliders: [], seats: [], near: (p) => { for (const c of cells.values()) { const d = Math.hypot(p.x - c.x, p.z - c.z) - CELL * 0.7; c.m.visible = d < WHOLE; c.far.visible = !c.m.visible && d < FAR; c.in.visible = d < FAR; c.g.visible = d < LEAVES; } for (const w of walks) { const d = Math.hypot(p.x - w.at[0], p.z - w.at[1]); w.g3.visible = d < GATE_FAR; w.m.visible = !w.g3.visible && d < FAR; } } };
}
