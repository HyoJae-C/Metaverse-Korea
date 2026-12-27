// The lid over Seoul Botanic Park's garden, as the street sees it: a hedge
// round it, hills of grass with ribbons of flowers, low trees, and a white
// gate at each way in with the garden painted behind it. Nothing of the real
// garden is drawn out here (that is a room: core/theme-garden.js). About ten
// draw calls. Where it is: core/botanic-lid.js. Comes with game/botanic-site.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex } from './three-kit.js';
import { rnd, grass, createPlanting } from './garden-kit.js';
import { LID, GATES, inLid, edgeDist } from './botanic-lid.js';

const FONT = '"Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif';
const STEP = 4.5, HEDGE = 0.95;
const CUTS = [22, -48, -118], NEAR = 46; // m: the drawn flowers and leaves come in stretches (north of each z), each only from close by; further off the hills' own colour says it
const FLOWERS = ['#ff5f7e', '#ffc93d', '#ffffff', '#9a7be0', '#ff9fcb', '#ff8a4a'], KIND = ['tulips', 'tulips', 'daisies', 'spikes', 'daisies', 'tulips'];
const GREENS = ['#6fae52', '#82bf60', '#5b9c4a', '#93c76a'].map((c) => new THREE.Color(c));
const PINKS = ['#ffbdd6', '#ffd3e4', '#f9a3c4'].map((c) => new THREE.Color(c));

// How high the hills are, d metres in from the edge.
const hill = (x, z, d) => HEDGE - 0.12 + Math.min(1, d / 12) * (0.95 + 0.55 * Math.sin(x * 0.11 + 1) * Math.cos(z * 0.09) + 0.3 * Math.sin(z * 0.21 + x * 0.05));
// Which ribbon of flowers a spot is in, or -1: grass.
const ribbon = (x, z) => { const patch = Math.sin(x * 0.075 + 1.2) + Math.cos(z * 0.068 + x * 0.03); return patch < 0.1 ? -1 : ((Math.floor(z * 0.42 + Math.sin(x * 0.16) * 1.8 + x * 0.12) % FLOWERS.length) + FLOWERS.length) % FLOWERS.length; };
const nearestEdge = (x, z) => { let best = null, bd = Infinity; LID.forEach(([ax, az], i) => { const [bx, bz] = LID[(i + 1) % LID.length], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), q = [ax + dx * t, az + dz * t], d = Math.hypot(x - q[0], z - q[1]); if (d < bd) { bd = d; best = q; } }); return best; };

// glass: [x, z, r] of the greenhouse, in the same metres (the district's).
export function buildBotanicLid(glass) {
  const group = new THREE.Group(), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3();
  group.name = 'botanic-lid';
  const still = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.matrixAutoUpdate = false; group.add(m); return m; };
  const inst = (geo, mat, list) => { // list: [x, y, z, sx, sy, sz, turn, colour]
    const m = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach(([x, y, z, sx, sy, sz, t, c], i) => { m.setMatrixAt(i, m4.compose(v.set(x, y, z), q4.setFromEuler(e.set(0, t, 0)), s3.set(sx, sy, sz))); m.setColorAt(i, c); });
    m.computeBoundingSphere(); group.add(m);
  };
  const lam = (o) => new THREE.MeshLambertMaterial(o);
  const offGlass = (x, z) => Math.hypot(x - glass[0], z - glass[1]) - glass[2];
  const offGate = (x, z) => Math.min(...GATES.map((g) => Math.hypot(x - g.at[0], z - g.at[1])));

  // --- The hills: a grid, its outer corners pulled onto the edge ------------------
  const xs = LID.map((p) => p[0]), zs = LID.map((p) => p[1]), x0 = Math.min(...xs) - STEP, z0 = Math.min(...zs) - STEP, nx = Math.ceil((Math.max(...xs) - x0) / STEP) + 1, nz = Math.ceil((Math.max(...zs) - z0) / STEP) + 1;
  const P = [], N = [], C = [], tint = new THREE.Color(), idx = [], ins = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    let x = x0 + i * STEP, z = z0 + j * STEP; const inside = inLid(x, z), d = edgeDist(x, z);
    ins.push(inside);
    if (!inside && d < STEP * 1.5) [x, z] = nearestEdge(x, z);
    P.push(x, inside ? hill(x, z, d) : HEDGE - 0.12, z); N.push(x / 3, z / 3);
    const b = inside && d < 13 ? ribbon(x, z) : -1; tint.set(b < 0 ? '#ffffff' : FLOWERS[b]); C.push(tint.r, tint.g, tint.b);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; if (ins[a] || ins[b] || ins[c] || ins[d]) idx.push(a, c, b, b, c, d); }
  const top = new THREE.BufferGeometry();
  top.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); top.setAttribute('uv', new THREE.Float32BufferAttribute(N, 2)); top.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); top.setIndex(idx); top.computeVertexNormals();
  const lawn = grass('#83c762'); lawn.wrapS = lawn.wrapT = THREE.RepeatWrapping;
  still(top, lam({ map: lawn, vertexColors: true, side: THREE.DoubleSide }));

  // --- The hedge round it, clipped square ------------------------------------------
  const hedge = [];
  LID.forEach(([ax, az], i) => { const [bx, bz] = LID[(i + 1) % LID.length], len = Math.hypot(bx - ax, bz - az), cx = (ax + bx) / 2, cz = (az + bz) / 2; if (offGlass(cx, cz) < -1.5) return; const g = new THREE.BoxGeometry(0.7, HEDGE, len + 0.5); const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * (k < 8 || k > 15 ? Math.max(1, len / 1.6) : 0.6), uv.getY(k) * 0.8); hedge.push(g.rotateY(Math.atan2(bx - ax, bz - az)).translate(cx, HEDGE / 2, cz)); });
  const leaves = canvasTex(256, 256, (g) => { g.fillStyle = '#4f9447'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 700; i++) { g.fillStyle = ['#3f8240', '#64ab54', '#7cc065', '#569c4b'][i % 4]; g.beginPath(); g.ellipse(rnd(i, 1) * 256, rnd(i, 2) * 256, 9, 5, rnd(i, 3) * 6, 0, 6.3); g.fill(); } for (let i = 0; i < 34; i++) { g.fillStyle = i % 3 ? '#ffb3d0' : '#ffffff'; g.beginPath(); g.arc(rnd(i, 5) * 256, rnd(i, 6) * 256, 7, 0, 6.3); g.fill(); } });
  leaves.wrapS = leaves.wrapT = THREE.RepeatWrapping;
  still(mergeGeometries(hedge), lam({ map: leaves }));

  // --- Flowers and trees on the hills: thick by the edge, where you pass ----------------
  // (always in leaf and in bloom: it stands for the garden inside, not for the season)
  const zones = [...CUTS, 0].map(() => ({ g: new THREE.Group(), plants: createPlanting(), pts: [] })), zoneOf = (x, z) => { const i = CUTS.findIndex((c) => z > c), o = zones[i < 0 ? CUTS.length : i]; o.pts.push(x, z); return o.plants; };
  const crowns = [], far = [], cones = [], trunks = [], dark = new THREE.Color('#4a8a55'), bark = new THREE.Color('#7a5c44');
  let k = 0;
  for (let x = x0; x < x0 + nx * STEP; x += 0.78) for (let z = z0; z < z0 + nz * STEP; z += 0.78) {
    k++; const X = x + (rnd(k, 1) - 0.5) * 0.6, Z = z + (rnd(k, 2) - 0.5) * 0.6;
    if (!inLid(X, Z)) continue;
    const d = edgeDist(X, Z), b = ribbon(X, Z);
    if (d < 0.45 || d > 11 || (d > 6 && k % 2) || b < 0 || offGlass(X, Z) < 0.4) continue;
    zoneOf(X, Z).tuft(KIND[b], FLOWERS[b], X, Z, (d > 6 ? 1.05 : 0.72) + rnd(k, 3) * 0.2, hill(X, Z, d) - 0.06);
  }
  for (let x = x0; x < x0 + nx * STEP; x += 6) for (let z = z0; z < z0 + nz * STEP; z += 6) {
    k++; const X = x + (rnd(k, 4) - 0.5) * 4.6, Z = z + (rnd(k, 5) - 0.5) * 4.6;
    if (!inLid(X, Z)) continue;
    const d = edgeDist(X, Z); if (d < 1.4 || offGlass(X, Z) < 2.4 || offGate(X, Z) < 3.4 || (ribbon(X, Z) >= 0 && d < 9 && rnd(k, 9) < 0.7)) continue;
    const y = hill(X, Z, d), s = 0.75 + rnd(k, 6) * 0.55;
    if (d > 13 && k % 2) continue; // (the middle, seen only over the trees in front: half as many, bigger, no trunks)
    if (rnd(k, 7) < 0.16) { cones.push([X, y, Z, 0.5 * s, 3 * s, 0.5 * s, k, dark]); continue; }
    const pink = rnd(k, 8) < 0.2, c = pink ? PINKS[k % 3] : GREENS[k % 4], close = d < 13;
    if (close) trunks.push([X, y - 0.2, Z, 0.13 * s, 1.5 * s, 0.13 * s, k, bark]);
    if (close) crowns.push([X, y + 1.75 * s, Z, 1.2 * s, s, 1.2 * s, k, c]); else far.push([X, y + 1.3 * s, Z, 1.7 * s, 1.45 * s, 1.7 * s, k, c]);
    if (close) zoneOf(X, Z).crown(pink ? 'blossoms' : 'clump', ['#' + c.getHexString()], X, y + 1.8 * s, Z, 1.2 * s, s, 1.2 * s, 15, 0.95 * s, -0.55);
  }
  inst(new THREE.IcosahedronGeometry(1, 0), lam({ color: '#dfe8d8' }), crowns);
  inst(new THREE.IcosahedronGeometry(1, 0), lam({ color: '#ffffff' }), far);
  inst(new THREE.ConeGeometry(1, 1, 7).translate(0, 0.5, 0), lam({ color: '#ffffff' }), cones);
  inst(new THREE.CylinderGeometry(0.7, 1, 1, 4, 1, true).translate(0, 0.5, 0), lam({ color: '#ffffff' }), trunks);

  // --- The gates (roses over the arch) --------------------------------------------------------------------
  const white = [], signs = [], views = [];
  for (const g of GATES) {
    const put = (geo) => geo.rotateY(g.ry).translate(g.at[0], 0, g.at[1]);
    for (const s of [-1, 1]) { white.push(put(new THREE.BoxGeometry(0.26, 1.7, 0.5).translate(s * 1.3, 0.85, 0.55)), put(new THREE.BoxGeometry(0.38, 0.12, 0.62).translate(s * 1.3, 0.06, 0.55))); }
    white.push(put(new THREE.TorusGeometry(1.3, 0.12, 5, 18, Math.PI).translate(0, 1.7, 0.72)), put(new THREE.TorusGeometry(1.3, 0.12, 5, 18, Math.PI).translate(0, 1.7, 0.4)), put(new THREE.BoxGeometry(2.7, 0.52, 0.16).translate(0, 1.78, 0.6)));
    signs.push(put(new THREE.PlaneGeometry(2.6, 0.46).translate(0, 1.78, 0.69)));
    const arch = new THREE.Shape(); arch.moveTo(-1.25, 0.02); arch.lineTo(1.25, 0.02); arch.lineTo(1.25, 1.7); arch.absarc(0, 1.7, 1.25, 0, Math.PI, false); arch.lineTo(-1.25, 0.02);
    const view = new THREE.ShapeGeometry(arch, 12), p = view.attributes.position, uv = view.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 1.25) / 2.5, p.getY(i) / 2.95);
    views.push(put(view.translate(0, 0, 0.42)));
    const cs = Math.cos(g.ry), sn = Math.sin(g.ry), at = (u, w) => [g.at[0] + u * cs + w * sn, g.at[1] - u * sn + w * cs];
    for (let i = 0; i < 34; i++) { const a = (i / 33) * Math.PI, u = Math.cos(a) * 1.4, y = 1.7 + Math.sin(a) * 1.4, r = 0.14 + rnd(i, 3) * 0.1, [X, Z] = at(u, 0.56 + (rnd(i, 4) - 0.5) * 0.4); zoneOf(X, Z).crown('blossoms', [i % 4 ? '#ff9fc6' : '#ffffff'], X, y, Z, r, r, r, 4, 0.5, -0.4); }
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const [X, Z] = at(s * (1.75 + rnd(i, 6) * 0.9), 0.55 + rnd(i, 7) * 0.35), r = 0.17 + rnd(i, 8) * 0.12; zoneOf(X, Z).tuft(KIND[(i + (s > 0 ? 2 : 0)) % 6], FLOWERS[(i + (s > 0 ? 2 : 0)) % 6], X, Z, 0.42 + r); }
  }
  still(mergeGeometries(white.map((g) => (g.index ? g.toNonIndexed() : g))), lam({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.25 }));
  still(mergeGeometries(signs), new THREE.MeshBasicMaterial({ map: canvasTex(1024, 180, (g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 1024, 180); g.fillStyle = '#2f8a4f'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 92px ${FONT}`; g.fillText('서울식물원', 512, 64); g.font = '800 44px system-ui, sans-serif'; g.fillText('SEOUL BOTANIC PARK', 512, 143); }) }));
  const scenery = canvasTex(512, 604, (g, w, h) => { // a walk between flowers to the glass house
    const sky = g.createLinearGradient(0, 0, 0, h * 0.55); sky.addColorStop(0, '#8fcdf2'); sky.addColorStop(1, '#e6f6fa'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    g.fillStyle = '#d5eef0'; g.beginPath(); g.moveTo(w * 0.22, h * 0.34); g.quadraticCurveTo(w * 0.5, h * 0.4, w * 0.78, h * 0.34); g.lineTo(w * 0.74, h * 0.52); g.lineTo(w * 0.26, h * 0.52); g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = 4; for (let i = 0; i <= 10; i++) { g.beginPath(); g.moveTo(w * (0.24 + i * 0.052), h * 0.365); g.lineTo(w * (0.27 + ((i * 3 + 1) % 10) * 0.046), h * 0.52); g.stroke(); }
    for (let i = 0; i < 60; i++) { g.fillStyle = ['#5fa552', '#79ba5f', '#ffc4da', '#4c9150'][i % 4]; const x = rnd(i, 1) * w; if (Math.abs(x - w / 2) < w * 0.2) continue; g.beginPath(); g.arc(x, h * (0.44 + rnd(i, 2) * 0.1), 26 + rnd(i, 3) * 26, 0, 6.3); g.fill(); }
    g.fillStyle = '#86c765'; g.fillRect(0, h * 0.52, w, h); g.fillStyle = '#f3e7cf'; g.beginPath(); g.moveTo(w * 0.47, h * 0.52); g.lineTo(w * 0.53, h * 0.52); g.lineTo(w * 0.86, h); g.lineTo(w * 0.14, h); g.fill();
    for (let i = 0; i < 900; i++) { const t = rnd(i, 4) ** 0.7, y = h * (0.53 + t * 0.47), half = w * (0.04 + t * 0.35), side = i % 2 ? 1 : -1, x = w / 2 + side * (half + rnd(i, 5) * w * 0.5); g.fillStyle = FLOWERS[(Math.floor(t * 9) + (side > 0 ? 2 : 0)) % 6]; g.beginPath(); g.arc(x, y, 2 + t * 9, 0, 6.3); g.fill(); }
  });
  still(mergeGeometries(views), lam({ map: scenery, emissive: '#ffffff', emissiveMap: scenery, emissiveIntensity: 0.35 }));
  for (const o of zones) { o.plants.build(o.g); group.add(o.g); o.box = [0, 1].flatMap((k) => { const v = o.pts.filter((_, i) => i % 2 === k); return [v.reduce((a, b) => Math.min(a, b)), v.reduce((a, b) => Math.max(a, b))]; }); }
  // (x, z): where I am, in the district's metres.
  const near = (x, z) => { for (const { g, box: [a, b, c, d] } of zones) g.visible = Math.hypot(Math.max(a - x, x - b, 0), Math.max(c - z, z - d, 0)) < NEAR; };
  return { group, near };
}
