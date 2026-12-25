// The Namsan summit plaza, out on the real hilltop (game/namsan-walk.js
// loads this when you come near): paving round the look-out tower, the
// railing hung with love locks (open where the trail comes up and towards
// the cable car's upper station), the love-lock heart, binoculars and beds
// of pines, and Palgakjeong, the octagonal pavilion (seats on its floor
// edge, returned as `seats`). The tower is the namsan landmark's (core/landmarks.js); the
// Namsan stamp's stand is data/stamps.js's.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NAMSAN_WALK, PALGAK, PALGAK_K } from './namsan-walk.js';
import { QUARTER, PEOPLE_K as K } from '../core/world-scale.js';
import { NAMSAN_MAST, NAMSAN_TOWER, NAMSAN_SUMMIT } from '../core/namsan-tower.js';

const mats = {};
const mat = (c) => (mats[c] ||= new THREE.MeshLambertMaterial({ color: c, flatShading: true }));
const LOCK_COLS = ['#ff5d8f', '#ffd23f', '#5dade2', '#58d68d', '#af7ac5', '#f5b041', '#ec7063', '#ffffff'];

// scene, collision; l the namsan landmark; tower [x, z]; station (the upper
// station's door) or null; trails: the lines [[x, z]...] that come up to the
// plaza (the railing opens where each crosses it); y the plaza's height.
// edge(a): the plaza's edge along angle a (m from the tower; the hill's level
// top, its real outline: scripts/build-namsan-plaza.mjs).
export function buildNamsanSummit({ scene, collision, tower, station, trails = [], y, groundY, edge = () => NAMSAN_WALK.plazaR }) {
  const W = NAMSAN_WALK, [tx, tz] = tower, Y = y + 0.06;
  const g = new THREE.Group();
  g.name = 'namsan-summit';
  g.position.set(tx, 0, tz);
  scene.add(g);
  const blocks = [];
  const block = (x, z, sx, sz) => blocks.push({ p: [[tx + x - sx / 2, tz + z - sz / 2], [tx + x + sx / 2, tz + z - sz / 2], [tx + x + sx / 2, tz + z + sz / 2], [tx + x - sx / 2, tz + z + sz / 2]] });
  const box = (sx, sy, sz, x, yy, z, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat(c)); m.position.set(x, yy, z); g.add(m); return m; };

  // A thing of the plaza at (x, z), drawn k times its size: build(group, block, 0) works round (0, 0).
  const small = (x, z, k, build) => {
    const s = new THREE.Group();
    s.position.set(x, Y, z);
    s.scale.setScalar(k);
    g.add(s);
    return build(s, (a, b, sx, sz) => block(x + a * k, z + b * k, sx * k, sz * k));
  };

  // Paving on the plaza's outline: a darker band at its edge, pale inside.
  const NE = 120, outline = (inset) => Array.from({ length: NE }, (_, i) => { const a = (i / NE) * Math.PI * 2, r = edge(a) - inset; return new THREE.Vector2(Math.cos(a) * r, -Math.sin(a) * r); });
  for (const [inset, c, dy] of [[0, '#b9ad98', 0], [1.2, '#d9d2c3', 0.01]]) {
    const pave = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(outline(inset))).rotateX(-Math.PI / 2), mat(c));
    pave.position.y = Y + dy;
    g.add(pave);
  }
  blocks.push({ p: NAMSAN_TOWER.block.map(([x, z]) => [tx + x * NAMSAN_SUMMIT, tz + z * NAMSAN_SUMMIT]) }); // the tower's plaza building (its door: stores.json namsan-deck)

  // The railing round the edge, with gaps for the trail and the station.
  const R = (a) => edge(a) - W.rail;
  // The railing opens where a trail runs through it (within 3.2 m of its
  // line: a trail can cross the ring at a slant), and towards the station.
  // (The Sowol-ro trail and the city wall's west trail came up against it:
  // only the Sowol-ro trail's last point used to count. Yozi 2026-11-18)
  const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
  const trailD = (x, z) => { let d = Infinity; for (const p of trails) for (let i = 1; i < p.length; i++) d = Math.min(d, segD(x, z, p[i - 1], p[i])); return d; };
  const onTrail = (a, m) => trailD(tx + Math.cos(a) * R(a), tz + Math.sin(a) * R(a)) < m;
  const gaps = [station].filter(Boolean).map(([x, z]) => Math.atan2(z - tz, x - tx));
  const inGap = (a) => gaps.some((b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < (W.stationHalf + 0.2) / R(b)) || onTrail(a, 3.2); // (as wide as the way to the station)
  // (posts about 2.5 m apart along the outline)
  const angs = [0];
  while (angs.at(-1) < Math.PI * 2) angs.push(Math.min(Math.PI * 2, angs.at(-1) + 2.5 / Math.max(6, R(angs.at(-1)) * 1.15)));
  const N = angs.length - 1;
  const locks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.18, 0.06), new THREE.MeshLambertMaterial({ color: '#ffffff' }), 1400);
  const lockCols = LOCK_COLS.map((c) => new THREE.Color(c));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(K, K, K), up = new THREE.Vector3(0, 1, 0);
  let nl = 0, seed = 3;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < N; i++) {
    const a0 = angs[i], a1 = angs[i + 1];
    if (inGap(a0) || inGap(a1)) continue;
    const p0 = [Math.cos(a0) * R(a0), Math.sin(a0) * R(a0)], p1 = [Math.cos(a1) * R(a1), Math.sin(a1) * R(a1)];
    const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), cx = (p0[0] + p1[0]) / 2, cz = (p0[1] + p1[1]) / 2, ry = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]);
    box(0.12 * K, 1.1 * K, 0.12 * K, p0[0], Y + 0.55 * K, p0[1], '#8a8f99');
    box(0.12 * K, 0.1 * K, len, cx, Y + 1.05 * K, cz, '#8a8f99').rotation.y = ry;
    box(0.08 * K, 0.08 * K, len, cx, Y + 0.55 * K, cz, '#8a8f99').rotation.y = ry;
    const out = (p) => { const d = Math.hypot(...p); return [p[0] * (1 + 0.4 / d), p[1] * (1 + 0.4 / d)]; };
    blocks.push({ p: [p0, p1, out(p1), out(p0)].map(([x, z]) => [tx + x, tz + z]), low: true });
    q.setFromAxisAngle(up, ry + Math.PI / 2);
    for (let s = 0.2; s < len && nl < 1400; s += 0.16) {
      if (rnd() < 0.35) continue;
      const k = s / len;
      m4.compose(new THREE.Vector3(p0[0] + (p1[0] - p0[0]) * k, Y + (0.62 + rnd() * 0.42) * K, p0[1] + (p1[1] - p0[1]) * k), q, one);
      locks.setMatrixAt(nl, m4);
      locks.setColorAt(nl, lockCols[nl % lockCols.length]);
      nl++;
    }
  }
  locks.count = nl;
  g.add(locks);

  // A paved way from the plaza's edge to the upper station's door, as wide
  // as the station (it was 4 m: the hill's grass showed in wedges either
  // side of it, and a straight ramp over the slope let it poke through:
  // Yozi 2026-12-04). It lies on the ground (a vertex every half metre), a
  // hair over the plaza's paving where it overlaps it.
  if (station) {
    const sx = station[0] - tx, sz = station[1] - tz, d = Math.hypot(sx, sz), ux = sx / d, uz = sz / d;
    const half = W.stationHalf, e0 = edge(Math.atan2(uz, ux)) - 1.5, e1 = d + 1.5, nu = Math.max(1, Math.ceil((e1 - e0) / 0.5)), nv = Math.max(2, Math.ceil((2 * half) / 0.5));
    const pos = [], idx = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const r = e0 + ((e1 - e0) * i) / nu, v = -half + (2 * half * j) / nv, x = ux * r - uz * v, z = uz * r + ux * v;
      pos.push(x, Math.max(groundY(tx + x, tz + z), r < edge(Math.atan2(z, x)) ? y : -Infinity) + 0.08, z);
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: '#d9d2c3', side: THREE.DoubleSide })));
  }

  // The broadcasting mast's four legs (drawn with the tower: core/namsan-tower.js, at its 0.75 × NAMSAN_SUMMIT).
  { const M = NAMSAN_MAST, k = 0.75 * NAMSAN_SUMMIT, h = (M.foot / 2) * k; for (const sx of [-1, 1]) for (const sz of [-1, 1]) block(M.at[0] * k + sx * h, M.at[1] * k + sz * h, 0.5, 0.5); }

  // The wooden deck east of the tower (OSM way 1214950314 at 1/4), out to the look-out with the heart.
  if (W.woodDeck) {
    const deck = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(W.woodDeck.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2), mat('#a8794f'));
    deck.position.y = Y + 0.025;
    g.add(deck);
  }
  // The love-lock heart at the deck's end, its key box and sign post beside it.
  small(...W.heart, K, (s, b) => heartSculpture(s, b, 0, { ...W, heart: [0, 0] }));
  small(...W.keyBox, K, (s, b) => keyBox(s, b, 0, [0, 0]));
  small(...W.lockSign, K, (s, b) => lockSign(s, b, 0, [0, 0]));

  // Binoculars looking out: east along the ridge from the deck, north over Myeongdong.
  for (const a of [0.3, -Math.PI / 2 + 0.35]) {
    const bx = Math.cos(a) * (R(a) - 1.6), bz = Math.sin(a) * (R(a) - 1.6);
    box(0.18 * K, K, 0.18 * K, bx, Y + 0.5 * K, bz, '#3a3f46');
    const head = box(0.6 * K, 0.35 * K, 0.5 * K, bx, Y + 1.15 * K, bz, '#2f6f8f');
    head.rotation.y = Math.atan2(bx, bz);
    block(bx, bz, 0.6 * K, 0.6 * K);
  }

  // Palgakjeong (north-west, on its real spot).
  const seats = small(...W.palgak, PALGAK_K, (s, b) => palgakjeong(s, b, 0, [0, 0])).map((q) => {
    const at = (x, z) => [tx + W.palgak[0] + x * PALGAK_K, tz + W.palgak[1] + z * PALGAK_K], [x, z] = at(q.x, q.z);
    return { ...q, x, z, y: Y + q.y * PALGAK_K, stand: at(...q.stand), street: true };
  });

  // Beds of pines round the tower, clear of the ways in, the heart and Palgakjeong.
  for (const a of [0.9, 2.5, 3.9, 5.3]) {
    if (inGap(a)) continue;
    const r = Math.min(16, R(a) - 4); // (inside the railing, clear of the plaza building)
    if (r < W.towerR + 3) continue;
    const bx = Math.cos(a) * r, bz = Math.sin(a) * r;
    if (Math.hypot(bx - W.palgak[0], bz - W.palgak[1]) < PALGAK.steps[0][0] + 4) continue;
    if (trailD(tx + bx, tz + bz) < 5.5) continue; // (not on a trail's way across the plaza)
    if (Math.hypot(bx - W.heart[0], bz - W.heart[1]) < 6) continue;
    const T = QUARTER ? 0.6 : 1; // (a pine 3.5 m tall, 14 m real)
    box(5 * T, 0.5 * T, 5 * T, bx, Y + 0.25 * T, bz, '#b9ad98');
    box(4.6 * T, 0.1 * T, 4.6 * T, bx, Y + 0.52 * T, bz, '#7fb06a');
    block(bx, bz, 5 * T, 5 * T);
    for (let k = 1; k < 2; k++) { // (one pine a bed: Yozi 2026-11-17, a few left on the summit)
      const px = bx + (k - 1) * 1.5, pz = bz + ((k % 2) - 0.5) * 1.6 * T;
      box(0.4 * T, 1.6 * T, 0.4 * T, px, Y + 1.3 * T, pz, '#7a5a3a');
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.6 * T, 4 * T, 7), mat('#3f7f49'));
      cone.position.set(px, Y + 3.8 * T, pz);
      g.add(cone);
    }
  }

  collision?.add(blocks); // (all in world metres)
  return { group: g, seats };
}

// The love-lock heart sculpture (NAMSAN_WALK.hearts): three heart frames
// standing on a plinth, a few locks hung on the plinth's top.
const heartCurve = (S, k = 1, dy = 0) => Array.from({ length: 64 }, (_, i) => {
  const t = (i / 64) * Math.PI * 2;
  return new THREE.Vector2(16 * Math.sin(t) ** 3 * S * k, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * S * k + dy);
});
export function plinthLockSpots(W = NAMSAN_WALK) {
  const [pw, , pd] = W.heartPlinth, out = [];
  for (let i = 0; i < 9; i++) out.push({ x: -pw / 2 + 0.16 + (i * (pw - 0.32)) / 8, z: (i % 2 ? 1 : -1) * pd * 0.22, rot: ((i * 37) % 7 - 3) * 0.12 });
  return out;
}
function heartSculpture(g, block, Y, W) {
  const s = new THREE.Group();
  s.position.set(W.heart[0], Y, W.heart[1]);
  s.rotation.y = W.heartRy; // (its face, +z, towards you)
  g.add(s);
  const [pw, ph, pd] = W.heartPlinth;
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, pd), mat('#d9d4ca'));
  plinth.position.y = ph / 2;
  s.add(plinth);
  for (const [c, S, x, z, lean] of W.hearts) {
    const shape = new THREE.Shape(heartCurve(S));
    shape.holes.push(new THREE.Path(heartCurve(S, 0.74, 0.9 * S)));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: false }).translate(0, 17 * S, -0.035); // (its tip at the bottom, on the plinth)
    const m = new THREE.Mesh(geo, mat(c));
    m.position.set(x, ph, z);
    m.rotation.z = lean;
    s.add(m);
  }
  const lockCols = ['#ff5d8f', '#ffd23f', '#5dade2', '#58d68d', '#af7ac5', '#f5b041', '#ec7063', '#ffffff'];
  const spots = plinthLockSpots(W), locks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.15, 0.05), new THREE.MeshLambertMaterial({ color: '#ffffff' }), spots.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
  spots.forEach((p, i) => {
    locks.setMatrixAt(i, m4.compose(new THREE.Vector3(p.x, ph + 0.075, p.z), q.setFromAxisAngle(up, p.rot), one));
    locks.setColorAt(i, new THREE.Color(lockCols[i % lockCols.length]));
  });
  s.add(locks);
  block(W.heart[0], W.heart[1], pd + 0.1, pw + 0.1); // (turned a quarter: across is along z)
}

// The love-lock key box after Yozi's photo (2026-11-29): a stepped white
// base, a slim column, a drum of upright slats round it, a cap and a little
// red box on top, keys dropped in through the slot. ~1.7 m.
function keyBox(g, block, Y, [x, z]) {
  const parts = {};
  const put = (c, geo) => (parts[c] ||= []).push(geo.index ? geo.toNonIndexed() : geo);
  put('#e9e6df', new THREE.BoxGeometry(0.9, 0.18, 0.9).translate(x, Y + 0.09, z));
  put('#e9e6df', new THREE.BoxGeometry(0.7, 0.16, 0.7).translate(x, Y + 0.26, z));
  put('#d8d6d2', new THREE.CylinderGeometry(0.13, 0.15, 0.75, 10).translate(x, Y + 0.715, z));
  put('#cfcdc8', new THREE.CylinderGeometry(0.36, 0.36, 0.3, 16).translate(x, Y + 1.24, z)); // the drum of slats
  put('#bdbab4', new THREE.CylinderGeometry(0.38, 0.38, 0.04, 16).translate(x, Y + 1.41, z));
  put('#bdbab4', new THREE.CylinderGeometry(0.38, 0.38, 0.04, 16).translate(x, Y + 1.07, z));
  put('#d8d6d2', new THREE.CylinderGeometry(0.16, 0.2, 0.12, 12).translate(x, Y + 1.49, z));
  put('#c0392b', new THREE.BoxGeometry(0.12, 0.2, 0.08).translate(x, Y + 1.65, z)); // the red box on top
  for (const [c, list] of Object.entries(parts)) g.add(new THREE.Mesh(mergeGeometries(list), mat(c)));
  block(x, z, 0.9, 0.9);
}
// The "heart lock zone" sign post: a pole, a blue sign, a lantern-like lock box on top. ~2.3 m.
function lockSign(g, block, Y, [x, z]) {
  const parts = {};
  const put = (c, geo) => (parts[c] ||= []).push(geo.index ? geo.toNonIndexed() : geo);
  put('#8a8f99', new THREE.CylinderGeometry(0.04, 0.04, 2, 8).translate(x, Y + 1, z));
  put('#1f4fa8', new THREE.BoxGeometry(0.06, 0.7, 0.42).translate(x - 0.06, Y + 1.25, z)); // the sign, facing the deck
  put('#e9e6df', new THREE.BoxGeometry(0.34, 0.42, 0.34).translate(x, Y + 2.2, z)); // the lock box
  put('#d8d6d2', new THREE.ConeGeometry(0.3, 0.14, 4).rotateY(Math.PI / 4).translate(x, Y + 2.48, z));
  for (const [c, list] of Object.entries(parts)) g.add(new THREE.Mesh(mergeGeometries(list), mat(c)));
  block(x, z, 0.2, 0.2);
}

// Palgakjeong after Yozi's photo (2026-11-19): a stepped granite base, eight
// red columns, beams painted in dancheong (green and teal with a red line),
// a grey tiled octagonal roof with upturned corners and a dark finial. Open
// between the columns: you walk in. g: the summit group (tower-relative);
// block(x, z, sx, sz): a collider; Y: the plaza's height; [px, pz]: where.
// Returns seats on the floor edge between the columns, facing out.
const PAL_MAT = {};
const palMat = (c) => (PAL_MAT[c] ||= new THREE.MeshLambertMaterial({ color: c, flatShading: true }));
function palgakjeong(g, block, Y, [px, pz]) {
  const P = PALGAK, top = P.steps.at(-1)[1], fy = Y + top;
  const parts = {};
  const put = (c, geo) => (parts[c] ||= []).push(geo.index ? geo.toNonIndexed() : geo);
  const oct = (c, rt, rb, h, y, x = px, z = pz) => put(c, new THREE.CylinderGeometry(rt, rb, h, 8).translate(x, y + h / 2, z));
  // The base: three octagonal steps of granite.
  let y0 = Y;
  for (const [r, t] of P.steps) { oct('#cfcac0', r, r, Y + t - y0, y0); y0 = Y + t; }
  // Eight red columns at the corners (stand at the octagon's corners, θ = kπ/4).
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4, cx = px + Math.sin(a) * P.colR, cz = pz + Math.cos(a) * P.colR;
    put('#b8322c', new THREE.CylinderGeometry(0.1, 0.11, P.colH, 8).translate(cx, fy + P.colH / 2, cz));
    block(cx, cz, 0.26, 0.26);
  }
  // The beams over them, painted: green, a red line, teal.
  const by = fy + P.colH;
  oct('#2f8a6a', P.colR + 0.12, P.colR + 0.12, 0.16, by - 0.16);
  oct('#c0392b', P.colR + 0.14, P.colR + 0.14, 0.05, by);
  oct('#3aa3a0', P.colR + 0.2, P.colR + 0.14, 0.18, by + 0.05);
  // The roof: the eaves' underside, the tiled roof, a ridge at each corner
  // with its end turned up, the finial.
  const ry = by + 0.23;
  oct('#365c52', P.eave, P.colR + 0.2, 0.18, ry); // the painted rafters under the eaves
  oct('#6e7176', P.eave * 0.32, P.eave + 0.05, 0.85, ry + 0.18); // the tiles
  oct('#5d6066', 0.22, P.eave * 0.32, 0.3, ry + 1.03);
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4, s = Math.sin(a), c = Math.cos(a);
    const ridge = new THREE.BoxGeometry(0.12, 0.12, P.eave * 0.75).translate(0, 0, P.eave * 0.62).rotateX(0.42).rotateY(a);
    put('#e6e2da', ridge.translate(px, ry + 1.2, pz)); // the white-mortared ridge down each corner
    const tip = new THREE.BoxGeometry(0.14, 0.14, 0.45).rotateX(-0.55).rotateY(a);
    put('#5d6066', tip.translate(px + s * (P.eave + 0.08), ry + 0.33, pz + c * (P.eave + 0.08))); // its end, turned up
  }
  put('#3b2f2a', new THREE.CylinderGeometry(0.12, 0.16, 0.35, 8).translate(px, ry + 1.48, pz));
  put('#3b2f2a', new THREE.SphereGeometry(0.15, 8, 6).translate(px, ry + 1.75, pz)); // the finial (jeolbyeongtong)
  for (const [c, list] of Object.entries(parts)) g.add(new THREE.Mesh(mergeGeometries(list), palMat(c)));
  // Seats: on the floor's edge between the columns, legs over the top step, facing out.
  const seats = [];
  const er = P.steps.at(-1)[0] * Math.cos(Math.PI / 8) - 0.15;
  for (const k of [1, 3, 5, 7]) {
    const a = Math.PI / 8 + (k * Math.PI) / 4, s = Math.sin(a), c = Math.cos(a);
    seats.push({ x: px + s * er, z: pz + c * er, y: fy, ry: a, stand: [px + s * (er - 0.9), pz + c * (er - 0.9)] });
  }
  return seats;
}
