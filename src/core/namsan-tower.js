// The look-out tower on Namsan (N Seoul Tower), redrawn after Yozi's photo
// (2026-11-19) and their photos of the real one (2026-11-29): the low plaza
// building on its OSM outline, a lower pylon ringed
// with bands that glow green at night, a slim shaft lit violet to pink, the
// round deck in tiers with two glass bands and pink rings of light, and the
// tall antenna in red and white bands with a red light on top. White by day;
// the lights come on after dark (weather.js glowAtNight).
//
// Heights follow the real tower's OSM parts (scripts/data/namsan-osm.json
// towerParts: the glass deck 88–100 m up, the top 112 m, the antenna to
// 236.7 m), in units of 3 real metres: the landmark draws it at 0.75
// (core/landmarks.js), a quarter of the real size. The tower itself (the
// pylon up to the antenna's tip) is drawn `body` times that, half the real
// size (Yozi 2026-12-02: like Modu Tower, 278 m at 50%): 118 m to the tip,
// the head 15 m across. The plaza building it rises from, the broadcasting
// mast and the summit round it stay at a quarter (core/namsan-tower.js
// NAMSAN_TOWER.block, game/namsan-walk.js), like the hill.
// One mesh per material (8 draw calls).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { glowAtNight } from './weather.js';

// y (units above the summit) of each part: the deck's glass and the top.
export const NAMSAN_TOWER = {
  unit: 3, // real metres per unit (× the landmark's 0.75 = a quarter)
  body: 2, // the tower from its pylon up: twice a quarter, half the real size (Yozi 2026-12-02); heights below are a quarter's
  foot: 6.2, // the plaza building's roof (units over the tower's base, which is 1 m into the plaza)
  pylon: 15, // the green-lit lower pylon, to here
  // The head, measured on Yozi's photo of the real tower (2026-11-29, 0.23 m
  // a pixel): a nearly flat underside at ~93 m, the wide main drum (~30 m
  // across, to ~116 m), a narrower upper drum (~24 m across, OSM's 23.5 m,
  // to ~127 m), a stepped roof to 135.7 m (the tower's body; the antenna
  // mast is the other 101 m).
  head: 31, // the underside starts (93 m)
  drum: [32, 38.7], // the main drum (96-116 m)
  upper: 42.3, // the upper drum ends (127 m)
  top: 45.2, // the stepped roof ends, the antenna starts (135.7 m)
  drumR: 5, // the main drum's radius (30 m across)
  tip: 79, // the antenna's top (the real 236.7 m is 78.9)
  deckR: 3.95, // the upper drum's radius (the real 23.5 m across / 2 / 3)
  // The plaza building it stands on (Yozi's photos and words 2026-11-29: a
  // plain rectangular box with rows of windows, lit blue at night, two red
  // squares on its roof, the slim pylon rising straight out of it). Turned
  // like the long side of OSM's outline round the tower (way 1214950316, 15.4°
  // off east-west); its size is approx: 48 x 36 m real from the photos (OSM's
  // outline, ~69 x 62 m, takes in the terraces round it). Game metres from
  // the tower: `w` x `d`, turned by `ry`, corners in `block`. The way in (the
  // deck's door, stores.json namsan-deck) is in the middle of its east face.
  w: 12,
  d: 9,
  ry: 0.269,
  block: [[-6.98, -2.75], [4.59, -5.93], [6.98, 2.75], [-4.59, 5.93]],
  h: 3.6,
  door: { at: [5.78, -1.59], ry: 0.269, w: 2.4, h: 2.7 },
  roofRed: [[4.6, -3.1], [4.6, 3.1]], // the two red squares on the roof, [along, across] its sides (m)
};

let mats = null;
function towerMats() {
  if (mats) return mats;
  const lam = (color, emissive, night, day = 0) => {
    const m = new THREE.MeshLambertMaterial({ color, emissive: emissive || '#000000', flatShading: true });
    if (emissive) glowAtNight(m, night, day);
    return m;
  };
  mats = {
    stone: lam('#cfc7b8'),
    white: lam('#ece9e2'),
    green: lam('#e3e8de', '#2fd27a', 0.9), // the lower pylon's bands
    violet: lam('#e6e2ea', '#9a6bff', 0.8), // the shaft, low
    pink: lam('#eee2ea', '#ff5fb6', 0.85), // the shaft, high
    glass: lam('#3f5470', '#ffb3d9', 0.45, 0.05), // the deck's windows
    band: lam('#4a6488', '#3f8cff', 0.7, 0.04), // the plaza building's windows, lit blue at night
    ring: lam('#f4dbe8', '#ff3fa0', 1.1, 0.1), // the rings of light round the deck
    red: lam('#d0463b', '#ff2a1a', 0.35), // the antenna's red bands
  };
  return mats;
}

export function namsanTower(g, y0 = 0) {
  const M = towerMats(), T = NAMSAN_TOWER;
  const parts = {};
  const put = (k, geo) => (parts[k] ||= []).push(geo);
  const cyl = (k, rt, rb, h, y, seg = 20) => put(k, new THREE.CylinderGeometry(rt, rb, h, seg).translate(0, y0 + y + h / 2, 0));
  // The tower itself is drawn T.body times larger round its base (the heights
  // stay real ones, so the pylon starts lower, at T.foot / body, to come out
  // of the plaza building's roof).
  const B = T.body, inBody = (k, geo) => put(k, geo.translate(0, -y0, 0).scale(B, B, B).translate(0, y0, 0));
  const bcyl = (k, rt, rb, h, y, seg = 20) => inBody(k, new THREE.CylinderGeometry(rt, rb, h, seg).translate(0, y0 + y + h / 2, 0));
  const bfoot = T.foot / B;

  // The plaza building: a box with three rows of windows between white bands, a flat roof, two red squares on it.
  const K = 0.75, sunk = 1 / K, hb = T.h / K, W2 = T.w / K, D2 = T.d / K; // (units: the group is drawn at 0.75, 1 m into the plaza)
  const slab = (k, grow, y1, y2) => put(k, new THREE.BoxGeometry(W2 + grow, y2 - y1, D2 + grow).rotateY(T.ry).translate(0, y0 + y1 + (y2 - y1) / 2, 0));
  const fl = (hb - 0.5) / 3; // (a floor)
  slab('white', 0, 0, sunk + 0.25);
  for (let f = 0; f < 3; f++) {
    const yb = sunk + 0.25 + f * fl;
    slab('band', 0.06, yb + fl * 0.25, yb + fl * 0.85); // the windows
    slab('white', 0, yb, yb + fl);
  }
  slab('white', 0.12, sunk + hb - 0.25, sunk + hb); // the cornice and roof
  for (const [u, v] of T.roofRed) put('red', new THREE.BoxGeometry(1.4 / K, 0.8 / K, 1.4 / K).translate(u / K, 0, v / K).rotateY(T.ry).translate(0, y0 + sunk + hb + 0.4 / K, 0));
  // The doors on its east face, under a canopy.
  const D = T.door, [dx, dz] = D.at.map((v) => v / K);
  const doorBox = (k, sx, sy, sz, out, y) => put(k, new THREE.BoxGeometry(sx, sy, sz).translate(out, 0, 0).rotateY(D.ry).translate(dx, y0 + y, dz));
  doorBox('glass', 0.3, D.h / K, D.w / K, 0.1, sunk + D.h / K / 2);
  doorBox('stone', 0.12, D.h / K, 0.16, 0.3, sunk + D.h / K / 2);
  doorBox('white', 1.6, 0.3, D.w / K + 1, 0.8, sunk + D.h / K + 0.4);
  // A low round base on the roof, then the lower pylon with two wide rings (the photo: ~24 m and ~36 m up, ~20 m across), green at night.
  // (The round base stays a quarter's size, to sit on the roof; the doubled pylon, 6.3 m across, fits in it.)
  cyl('white', 4.8, 5, 0.5, T.foot, 28);
  bcyl('white', 1.9, 2.1, T.pylon - bfoot, bfoot);
  for (const y of [8, 12]) { bcyl('green', 3.25, 3.25, 0.45, y, 28); bcyl('white', 2.6, 2.2, 0.5, y - 0.5, 24); }
  bcyl('green', 1.95, 2.15, T.pylon - bfoot - 0.4, bfoot + 0.2, 16); // (the pylon glows too)
  // The shaft: violet low, pink high.
  const mid = (T.pylon + T.head) / 2;
  bcyl('violet', 1.8, 1.9, mid - T.pylon, T.pylon);
  bcyl('pink', 1.7, 1.8, T.head - mid, mid);
  // The head: the underside, the main drum with its bands of windows divided
  // into panels, the upper drum, the stepped roof.
  const R = T.drumR, U = T.deckR, [d0, d1] = T.drum;
  const band = (r, y1, y2, n) => {
    bcyl('glass', r, r, y2 - y1, y1, 32);
    for (let i = 0; i < n; i++) { // the mullions dividing it into panels
      const a = (i / n) * Math.PI * 2;
      inBody('white', new THREE.BoxGeometry(0.16, y2 - y1, 0.16).translate(Math.cos(a) * (r + 0.02), y0 + (y1 + y2) / 2, Math.sin(a) * (r + 0.02)));
    }
  };
  bcyl('white', R - 0.15, 1.7, d0 - T.head, T.head, 32); // the underside
  bcyl('white', R, R - 0.15, 0.7, d0, 32);
  band(R, d0 + 0.7, d0 + 2.9, 40); // the lower windows
  bcyl('white', R + 0.08, R + 0.08, 0.6, d0 + 2.9, 32);
  band(R, d0 + 3.5, d1 - 0.8, 40); // the upper windows
  bcyl('white', R + 0.08, R - 0.3, 0.8, d1 - 0.8, 32);
  bcyl('white', U, U, 0.5, d1, 32); // the upper drum
  band(U, d1 + 0.5, T.upper - 0.6, 32);
  bcyl('white', U - 0.3, U + 0.05, 0.6, T.upper - 0.6, 32);
  const rh = (T.top - T.upper) / 3; // the roof in three steps
  bcyl('white', 2.9, 3.1, rh, T.upper, 24);
  bcyl('white', 2.1, 2.3, rh, T.upper + rh, 24);
  bcyl('white', 1.3, 1.5, rh, T.upper + 2 * rh, 16);
  // Rings of light round the head.
  bcyl('ring', R + 0.15, R + 0.15, 0.25, d0 + 0.3, 32);
  bcyl('ring', R + 0.15, R + 0.15, 0.25, d0 + 3.1, 32);
  bcyl('ring', U + 0.12, U + 0.12, 0.22, T.upper - 0.45, 32);
  // The antenna: a white foot, then red and white bands narrowing to the tip.
  bcyl('white', 1.05, 1.3, 5, T.top, 12);
  for (const dy of [1.2, 2.6, 4]) bcyl('red', 1.55, 1.55, 0.3, T.top + dy, 12); // the platforms up its thick foot
  bcyl('white', 1.5, 1.5, 0.4, T.top + 5, 12); // a little platform
  const n = 8, from = T.top + 5.4, len = (T.tip - from) / n;
  for (let i = 0; i < n; i++) {
    const rb = 0.95 - i * 0.09, rt = 0.95 - (i + 1) * 0.09;
    bcyl(i % 2 ? 'white' : 'red', rt, rb, len, from + i * len, 10);
  }
  inBody('red', new THREE.SphereGeometry(0.45, 8, 6).translate(0, y0 + T.tip + 0.2, 0)); // the light on top

  namsanMast(put, y0);
  for (const [k, list] of Object.entries(parts)) {
    const mesh = new THREE.Mesh(mergeGeometries(list.map((q) => (q.index ? q.toNonIndexed() : q))), M[k]);
    mesh.name = `namsan-tower-${k}`;
    g.add(mesh);
  }
}

// The lattice broadcasting mast west of the tower (OSM way 238866254, a
// square foot about 21 x 23 m; Yozi 2026-11-29: "옆에 송전탑 같은 것도"):
// four legs narrowing upwards, cross braces on each face, bands of red and
// white, a platform near the top and a slim pole above it. Same units as
// the tower (3 real m). Its height: 113 m (the KBS mast, rebuilt 1987: Namu
// Wiki; OSM has none, so still marked approx), against the tower's 236.7 m.
// The KBS broadcasting mast beside the tower. Its shape was measured on Yozi's
// night photo (2026-11-29), as shares of its own height: legs splayed like
// the Eiffel Tower's up the lowest third (a deck halfway up them and a wider
// one where they meet), a slim lattice to 59 %, two round antenna columns
// with a deck under each, and a thin pole. 113 m from one source, the foot
// 22 m square from OSM's outline (way 238866254).
export const NAMSAN_MAST = {
  at: [-22.8, 0.5], // units from the tower (OSM: centre 68.5 m west, 1.5 m south)
  approx: true,
  h: 37.7, // units (113 m)
  foot: 7.3, // units across at the ground (22 m)
  // [share of the height, units across]: the lattice's outline
  lattice: [[0, 7.3], [0.158, 3.9], [0.317, 1.3], [0.59, 0.94]],
  decks: [[0.158, 4.6], [0.317, 2.5], [0.59, 1.8], [0.737, 1.3], [0.873, 0.9]], // [share, across]
  columns: [[0.59, 0.737, 0.4], [0.737, 0.873, 0.33], [0.873, 1, 0.13]], // [from, to, radius]: the antennas and the pole
  bands: 7, // red and white bands up the whole mast
};

function namsanMast(put, y0) {
  const S = NAMSAN_MAST, [mx, mz] = S.at, H = S.h;
  const v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion();
  const bandAt = (y) => (Math.floor((y / H) * S.bands) % 2 ? 'white' : 'red');
  // A strut from a to b ([x, y, z] in units round the mast's foot), t thick.
  const strut = (a, b, t) => {
    v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = v.length();
    q.setFromUnitVectors(up, v.normalize());
    const geo = new THREE.BoxGeometry(t, len, t).applyQuaternion(q).translate(mx + (a[0] + b[0]) / 2, y0 + (a[1] + b[1]) / 2, mz + (a[2] + b[2]) / 2);
    put(bandAt((a[1] + b[1]) / 2), geo);
  };
  const corner = (y, h, i) => { const sx = i === 0 || i === 3 ? -1 : 1, sz = i < 2 ? -1 : 1; return [sx * h, y, sz * h]; };
  // The lattice, a stretch of the outline at a time: n storeys of legs,
  // rings and cross braces (the splayed legs get fewer and thicker ones).
  const L = S.lattice, storeys = [2, 3, 6];
  for (let s = 0; s < L.length - 1; s++) {
    const [f1, w1] = L[s], [f2, w2] = L[s + 1], n = storeys[s], t = 0.24 - 0.07 * s;
    for (let k = 0; k < n; k++) {
      const a = k / n, b = (k + 1) / n;
      const y1 = (f1 + (f2 - f1) * a) * H, y2 = (f1 + (f2 - f1) * b) * H, h1 = (w1 + (w2 - w1) * a) / 2, h2 = (w1 + (w2 - w1) * b) / 2;
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        strut(corner(y1, h1, i), corner(y2, h2, i), t * 1.4); // the leg
        strut(corner(y2, h2, i), corner(y2, h2, j), t * 0.8); // the ring
        strut(corner(y1, h1, i), corner(y2, h2, j), t * 0.6); // the cross brace
        strut(corner(y1, h1, j), corner(y2, h2, i), t * 0.6);
      }
    }
  }
  for (const [f, w] of S.decks) put('white', new THREE.BoxGeometry(w, 0.22, w).translate(mx, y0 + f * H, mz));
  for (const [f1, f2, r] of S.columns) {
    const y1 = f1 * H, y2 = f2 * H;
    put(bandAt((y1 + y2) / 2), new THREE.CylinderGeometry(r, r, y2 - y1, 8).translate(mx, y0 + (y1 + y2) / 2, mz));
    if (r > 0.3) for (let k = 1; k < 5; k++) put('white', new THREE.CylinderGeometry(r + 0.14, r + 0.14, 0.3, 8).translate(mx, y0 + y1 + ((y2 - y1) * k) / 5, mz)); // the antennas stacked round it
  }
  put('red', new THREE.SphereGeometry(0.25, 8, 6).translate(mx, y0 + H + 0.12, mz)); // the light on top
}
