// What Seoul Forest looks like from the street (loaded by game/botanic-near.js
// when you come near): a hedge round its real ground, an autumn wood over it
// and a gate at each of its six ways in, with the park painted behind it.
// Nothing of the park itself is drawn out here: that is a room
// (core/seoul-forest-room.js). Always autumn, as it is in there.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex } from '../core/three-kit.js';
import { createPlanting, rnd } from '../core/garden-kit.js';
import { GATES, LIDS, inLids, lidEdge } from '../core/seoul-forest-lid.js';

const FONT = '"Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif';
const CELL = 48, FAR = 190, WHOLE = 26, LEAVES = 34, HEDGE = 0.9; // m: a stretch of the wood; how far off it is drawn, whole trees, and leaves
const COLORS = [['#d9862e', '#e59a3c', '#c9742a'], ['#e0aa2c', '#ecc04a', '#cf9626'], ['#b8402c', '#cc5238', '#a03626'], ['#5f8f48', '#74a558', '#4f7f3e'], ['#a8703c', '#ba8248', '#946030']];

export function buildForestSite(l) {
  const group = new THREE.Group(), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s3 = new THREE.Vector3(), tint = new THREE.Color();
  group.name = 'forest-site';
  group.position.set(l.x, 0, l.z); group.updateMatrixWorld(true);
  const world = new THREE.Group(); world.position.set(-l.x, 0, -l.z); group.add(world); // (everything below in the city's metres)
  const still = (geo, mat) => { const m = new THREE.Mesh(geo, mat); world.add(m); return m; };
  const lam = (o) => new THREE.MeshLambertMaterial(o);
  const offGate = (x, z) => Math.min(...GATES.map((g) => Math.hypot(x - g.at[0], z - g.at[1])));

  // --- The hedge, clipped square, open at the gates ----------------------------
  const hedge = [];
  for (const p of LIDS) p.forEach(([ax, az], i) => {
    const [bx, bz] = p[(i + 1) % p.length], len = Math.hypot(bx - ax, bz - az), n = Math.ceil(len / 3);
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (offGate(x, z) < 1.9) continue; const g = new THREE.BoxGeometry(0.7, HEDGE, len / n + 0.25), uv = g.attributes.uv; for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) * 2, uv.getY(j)); hedge.push(g.rotateY(Math.atan2(bx - ax, bz - az)).translate(x, HEDGE / 2, z)); }
  });
  const leaves = canvasTex(256, 256, (g) => { g.fillStyle = '#5a7f42'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 700; i++) { g.fillStyle = ['#486c38', '#6f9650', '#87a85c', '#b5843c'][i % 9 ? i % 3 : 3]; g.beginPath(); g.ellipse(rnd(i, 1) * 256, rnd(i, 2) * 256, 9, 5, i, 0, 6.3); g.fill(); } });
  leaves.wrapS = leaves.wrapT = THREE.RepeatWrapping;
  still(mergeGeometries(hedge), lam({ map: leaves })).name = 'hedge';

  // --- The wood: thick by the edge, wider and trunkless further in ----------------
  const cells = new Map(), cellOf = (x, z) => { const k = Math.floor(x / CELL) + ',' + Math.floor(z / CELL); let c = cells.get(k); if (!c) cells.set(k, c = { list: [], deep: [], P: createPlanting(), g: new THREE.Group(), near: 0, x: (Math.floor(x / CELL) + 0.5) * CELL, z: (Math.floor(z / CELL) + 0.5) * CELL }); return c; };
  const xs = LIDS.flat().map((p) => p[0]), zs = LIDS.flat().map((p) => p[1]);
  let k = 0;
  const grow = (step, d0, d1) => {
    for (let x = Math.min(...xs); x < Math.max(...xs); x += step) for (let z = Math.min(...zs); z < Math.max(...zs); z += step) {
      k++; const X = x + (rnd(k, 1) - 0.5) * step * 0.8, Z = z + (rnd(k, 2) - 0.5) * step * 0.8;
      if (!inLids(X, Z)) continue;
      const d = lidEdge(X, Z); if (d < d0 || d >= d1 || offGate(X, Z) < 3.2) continue;
      const deep = d1 > 50, s = deep ? 1.9 + rnd(k, 3) * 0.7 : 1.15 + rnd(k, 3) * 0.55, C = COLORS[Math.floor(rnd(k, 5) * 5)], c = cellOf(X, Z), H = deep ? 2.6 + rnd(k, 4) : 1.7 + rnd(k, 4) * 0.9;
      (deep ? c.deep : c.list).push([X, H, Z, s, C, k]);
      if (d < 5) { c.near = 1; c.P.crown('clump', C, X, H + s * 0.55, Z, s * 0.95, s * 0.95, s * 0.95, 16, s * 0.72, -0.8); }
    }
  };
  grow(3.3, 1, 11); grow(6.2, 11, 999);
  // By the edge a tree is two balls on a trunk (its colour times the tree's own); further in, and from afar, one ball.
  const paint = (g, hex) => { const h = g.index ? g.toNonIndexed() : g, c = tint.set(hex), a = new Float32Array(h.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) { a[i] = c.r; a[i + 1] = c.g; a[i + 2] = c.b; } h.setAttribute('color', new THREE.BufferAttribute(a, 3)); return h; };
  const whole = mergeGeometries([paint(new THREE.IcosahedronGeometry(1, 0).translate(0, 0.5, 0), '#ffffff'), paint(new THREE.IcosahedronGeometry(0.72, 0).translate(0.3, 1.15, 0.12), '#fff3e2'), paint(new THREE.CylinderGeometry(0.1, 0.15, 3, 3, 1, true).translate(0, -1.4, 0), '#6a5648')]);
  const ball = paint(new THREE.IcosahedronGeometry(1, 0).scale(1, 1.3, 1).translate(0.1, 0.65, 0), '#ffffff'), mat = lam({ vertexColors: true });
  const stand = (geo, list) => { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach(([x, y, z, s, C, i], n) => { m.setMatrixAt(n, m4.compose(v.set(x, y, z), q4.setFromAxisAngle(up, i), s3.set(s, s, s))); m.setColorAt(n, tint.set(C[i % 3])); }); m.computeBoundingSphere(); m.name = 'forest-trees'; world.add(m); return m; };
  for (const c of cells.values()) {
    c.m = stand(whole, c.list); c.far = stand(ball, c.list); c.in = stand(ball, c.deep);
    if (c.near) { c.P.build(c.g); c.g.visible = false; world.add(c.g); }
  }

  // --- The gates: a wooden frame with its name, the park painted behind -----------------
  const wood = [], stone = [], signs = [], views = [];
  GATES.forEach((g, i) => {
    const put = (geo) => geo.rotateY(g.face).translate(g.at[0], 0, g.at[1]), main = i === 0, W = main ? 2.1 : 1.35, H = main ? 2.5 : 2.05;
    for (const s of [-1, 1]) wood.push(put(new THREE.BoxGeometry(0.2, H, 0.2).translate(s * W, H / 2, 0.1)));
    wood.push(put(new THREE.BoxGeometry(W * 2 + 0.7, 0.2, 0.26).translate(0, H, 0.1)), put(new THREE.BoxGeometry(W * 2 + 0.3, 0.12, 0.2).translate(0, H - 0.62, 0.1)));
    if (main) for (const s of [-1, 1]) stone.push(put(new THREE.BoxGeometry(2.6, 0.8, 0.45).translate(s * (W + 1.7), 0.4, 0.4)));
    const sg = new THREE.PlaneGeometry(W * 2 - 0.2, 0.46), uv = sg.attributes.uv; for (let j = 0; j < 4; j++) uv.setY(j, 1 - (i + 1 - uv.getY(j)) / GATES.length); signs.push(put(sg.translate(0, H - 0.31, 0.16)));
    views.push(put(new THREE.PlaneGeometry(W * 2, H - 0.1).translate(0, (H - 0.1) / 2, -0.12)));
  });
  still(mergeGeometries(wood), lam({ color: '#8a6446' })); still(mergeGeometries(stone), lam({ color: '#c9c4b8' }));
  still(mergeGeometries(signs), new THREE.MeshBasicMaterial({ map: canvasTex(512, 100 * GATES.length, (c) => { c.fillStyle = '#2f6b3c'; c.fillRect(0, 0, 512, 600); c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; GATES.forEach((g, i) => { c.font = `800 46px ${FONT}`; c.fillText('서울숲 ' + g.name.ko, 256, i * 100 + 38); c.font = `600 24px ${FONT}`; c.fillText('Seoul Forest · ' + g.name.en, 256, i * 100 + 78); }); }) }));
  const scenery = canvasTex(512, 512, (c, w, h) => { // a walk under autumn trees to the pond
    const sky = c.createLinearGradient(0, 0, 0, h * 0.5); sky.addColorStop(0, '#8fcdf2'); sky.addColorStop(1, '#eef6f4'); c.fillStyle = sky; c.fillRect(0, 0, w, h);
    c.fillStyle = '#9cb85a'; c.fillRect(0, h * 0.5, w, h); c.fillStyle = '#7fc4d6'; c.fillRect(w * 0.36, h * 0.5, w * 0.28, h * 0.035);
    c.fillStyle = '#ecdfc6'; c.beginPath(); c.moveTo(w * 0.46, h * 0.53); c.lineTo(w * 0.54, h * 0.53); c.lineTo(w * 0.86, h); c.lineTo(w * 0.14, h); c.fill();
    for (let i = 0; i < 9; i++) { const t = i / 8, r = 26 + t * 92, C = COLORS[(i * 2) % 5]; for (const s of [-1, 1]) { const x = w / 2 + s * w * (0.13 + t * 0.4), y = h * (0.45 - t * 0.17); c.fillStyle = '#6a5040'; c.fillRect(x - r * 0.07, y, r * 0.14, h * (0.08 + t * 0.4)); for (let q = 0; q < 34; q++) { c.fillStyle = C[q % 3]; c.beginPath(); c.arc(x + (rnd(q, i) - 0.5) * r * 1.6, y + (rnd(q, i + 9) - 0.5) * r * 1.4, r * 0.24, 0, 6.3); c.fill(); } } }
  });
  still(mergeGeometries(views), lam({ map: scenery, emissive: '#ffffff', emissiveMap: scenery, emissiveIntensity: 0.3 }));
  world.traverse((o) => { o.matrixAutoUpdate = false; o.updateMatrix(); });
  group.updateMatrixWorld(true);
  return { group, colliders: [], seats: [], near: (p) => { for (const c of cells.values()) { const d = Math.hypot(p.x - c.x, p.z - c.z) - CELL * 0.7; c.m.visible = d < WHOLE; c.far.visible = !c.m.visible && d < FAR; c.in.visible = d < FAR; c.g.visible = d < LEAVES; } } };
}
