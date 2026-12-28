// Modumodu Foret's two towers (core/modu-foret-shape.js: where they stand and
// their wings), drawn after a photo of the real towers there (Yozi
// 2026-11-29): a white grid of window bays over dark glass, a dark band part
// of the way up each wing, the third wing shorter and blue below its band, a
// glass lobby at the foot under a white canopy. Our own design and name; no
// sign of the real brand. At night about a fifth of the windows are lit.
//
// Round them, the complex's own grounds (Yozi 2026-11-30: tidy, like an
// apartment complex): paving on the real site's outline, a clipped hedge
// with a row of trees inside it, lawn beds with shrubs, gate posts at the
// ways in (the street side at the office's foot is open: the station's exit comes up there); the office tower east of tower B (a chequered glass face) and the
// low white hall south of it. Loaded when the city is built
// (core/landmarks.js); eight draw calls in all.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FORET_H, FORET_WINGS, FORET_TOWERS, FORET_DOOR, FORET_WALK, FORET_EXIT_WALKS, FORET_SITE, FORET_OFFICE, FORET_HALL, FORET_GATES, FORET_CELL, FORET_FLOOR, FORET_BED, foretHedges, foretBeds, inPoly, distToLine } from './modu-foret-shape.js';
import { glowAtNight, dimAtNight } from './weather.js';
import { LIGHT_GLSL, nightShare, homesLit } from './night-lights.js';

const BAY = 1.05, FLOOR = 1; // a window bay and a floor, at 1/4 (real: about 4.2 m and 4 m)
const TILE = [16, 32]; // bays and floors in the texture (as big as a wing's face, so no patch of windows shows twice side by side: Yozi 2026-11-30)
const LOBBY = 3.6;
const GLASS = ['#2f3f5c', '#3a4d6e', '#4a5f80', '#27344d', '#33466a', '#8d9bb0'];

function gridTexture() {
  const c = document.createElement('canvas');
  c.width = TILE[0] * 32; c.height = TILE[1] * 32;
  const g = c.getContext('2d');
  g.fillStyle = '#f3f1ec'; g.fillRect(0, 0, c.width, c.height);
  let a = 7;
  const rnd = () => ((a = (a * 1103515245 + 12345) >>> 0) / 4294967296);
  for (let i = 0; i < TILE[0]; i++) for (let k = 0; k < TILE[1]; k++) {
    g.fillStyle = GLASS[Math.floor(rnd() * rnd() * rnd() * GLASS.length)]; // (nearly all the dark ones: a light pane here and there, no pattern)
    g.fillRect(i * 32 + 4, k * 32 + 5, 24, 23);
    g.fillStyle = '#f3f1ec'; g.fillRect(i * 32 + 15, k * 32 + 5, 2, 23); // the mullion
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

// Lit windows at night: about one in five, scattered (people live here; Yozi
// 2026-11-29: 10-30%). A bigger tile than the grid's (16 bays x 32 floors),
// so the pattern doesn't show as a repeat.
const GLOW = [16, 32], LIT = 0.2;
function glowTexture(tile = TILE) {
  const c = document.createElement('canvas');
  c.width = GLOW[0] * 16; c.height = GLOW[1] * 16;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  let a = 29;
  const rnd = () => ((a = (a * 1103515245 + 12345) >>> 0) / 4294967296);
  for (let i = 0; i < GLOW[0]; i++) for (let k = 0; k < GLOW[1]; k++) {
    if (rnd() > LIT) continue;
    g.fillStyle = rnd() < 0.7 ? '#ffd98a' : '#fff1cc'; // warm, a few whiter (the same as the street's buildings)
    g.fillRect(i * 16 + 2, k * 16 + 2.5, rnd() < 0.5 ? 12 : 5.5, 11.5); // (a whole bay, or one of its two panes)
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(tile[0] / GLOW[0], tile[1] / GLOW[1]);
  return t;
}

// A box whose side faces repeat the grid a whole number of bays and floors.
// (Each face starts somewhere else in the texture: off = [u, v] in bays and floors.)
function gridBox(w, h, d, tile = TILE, off = [0, 0]) {
  const geo = new THREE.BoxGeometry(w, h, d), uv = geo.attributes.uv;
  const v = Math.round(h / FLOOR) / tile[1];
  const us = [d, d, 0, 0, w, w].map((s) => Math.max(1, Math.round(s / BAY)) / tile[0]); // faces: +x -x +y -y +z -z
  for (let f = 0; f < 6; f++) for (let i = f * 4; i < f * 4 + 4; i++) uv.setXY(i, uv.getX(i) * us[f] + (off[0] + f * 5) / tile[0], uv.getY(i) * (us[f] ? v : 0) + off[1] / tile[1]);
  return geo;
}

// The office tower's face, from Yozi's photo (2026-12-01): a chessboard of
// white panels and dark blue glass with no frame between them, each square
// one bay wide and two floors high; a few of the glass ones catch the sky.
const CHECK = [8, 8];
function checkTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  let a = 5;
  const rnd = () => ((a = (a * 1103515245 + 12345) >>> 0) / 4294967296);
  for (let i = 0; i < 8; i++) for (let k = 0; k < 4; k++) {
    const dark = (i + k) % 2 === 0, r = rnd();
    g.fillStyle = dark ? (r < 0.15 ? '#3f5f8c' : r < 0.5 ? '#22335a' : '#1b2947') : r < 0.3 ? '#e6e9ec' : '#f4f4f1';
    g.fillRect(i * 32, k * 64, 32, 64);
    if (dark) { g.fillStyle = '#2c4270'; g.fillRect(i * 32, k * 64 + 31, 32, 2); } // the floor between its two storeys
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

// A box on a four-cornered outline (world metres): its middle, size and turn.
function boxOf(p, o) {
  const cx = (p[0][0] + p[1][0] + p[2][0] + p[3][0]) / 4 - o.x, cz = (p[0][1] + p[1][1] + p[2][1] + p[3][1]) / 4 - o.z;
  const w = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), d = Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]);
  return { cx, cz, w, d, ry: -Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]) };
}

// Geometry with one colour all over (for the merged, vertex-coloured meshes).
function tint(geo, hex) {
  const c = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo.index ? geo.toNonIndexed() : geo;
}

const GREENS = ['#5f9a58', '#6fae62', '#558c50', '#7cb86c'];
const hash = (x, z) => { const h = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return h - Math.floor(h); };

// The grounds, in the landmark's frame (o: its place on the map).
function buildGrounds(g, o, mats, doorMs) {
  const flat = [], plants = [];
  for (const M of doorMs) addEntrance(g, M, flat, plants); // (a door in each tower)
  const at = (geo, x, y, z) => geo.translate(x - o.x, y, z - o.z);
  // Paving: the whole site, just over the park's grass.
  const shape = new THREE.Shape(FORET_SITE.map(([x, z]) => new THREE.Vector2(x - o.x, -(z - o.z))));
  const paving = new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, FORET_FLOOR, 0);
  paving.deleteAttribute('uv');
  flat.push(tint(paving, '#d0cbc2'));
  // Lawn beds with a stone kerb, a shrub or a small tree on some.
  const beds = foretBeds();
  const doors = FORET_TOWERS.map((t) => [t.x, t.z]);
  for (const [x, z] of beds) {
    const lawn = new THREE.BoxGeometry(FORET_CELL, FORET_BED, FORET_CELL);
    lawn.deleteAttribute('uv');
    flat.push(tint(at(lawn, x, FORET_BED / 2, z), '#8fc97a'));
  }
  const tree = (x, z, s, pine) => {
    const trunk = new THREE.CylinderGeometry(0.07 * s, 0.1 * s, 0.9 * s, 5);
    trunk.deleteAttribute('uv');
    plants.push(tint(at(trunk, x, 0.45 * s, z), '#7a5a40'));
    const crown = pine ? new THREE.ConeGeometry(0.6 * s, 1.5 * s, 7) : new THREE.IcosahedronGeometry(0.78 * s, 0);
    crown.deleteAttribute('uv');
    plants.push(tint(at(crown, x, (pine ? 1.45 : 1.45) * s, z), GREENS[Math.floor(hash(x, z) * GREENS.length)]));
  };
  const shrub = (x, z, s) => {
    const b = new THREE.IcosahedronGeometry(0.45 * s, 0).scale(1, 0.75, 1);
    b.deleteAttribute('uv');
    plants.push(tint(at(b, x, 0.4 * s, z), GREENS[Math.floor(hash(z, x) * GREENS.length)]));
  };
  for (const [x, z] of beds) {
    const h = hash(x, z);
    const byDoor = doors.some((d) => Math.hypot(x - d[0], z - d[1]) < 7); // (only low shrubs by the home's doors)
    if (h < 0.3 && !byDoor) tree(x, z, 1.1 + h * 1.6, h < 0.12);
    else if (h < 0.75) shrub(x + (h - 0.5), z + (0.5 - h), 0.8 + h * 0.6);
  }
  // The hedge round the edge, clipped square, and a row of trees just inside it.
  for (const [a, b] of foretHedges()) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), box = new THREE.BoxGeometry(len, 0.75, 0.6);
    box.deleteAttribute('uv');
    box.rotateY(-Math.atan2(b[1] - a[1], b[0] - a[0]));
    plants.push(tint(at(box, (a[0] + b[0]) / 2, 0.375, (a[1] + b[1]) / 2), '#4f8a4c'));
  }
  // (Yozi 2026-11-30: the row stood inside the hedge and tall, crowding the
  // ways in. Now outside it, lower, well back from the gates; none on the
  // street side, which is pavement.)
  const walks = [FORET_WALK, ...FORET_EXIT_WALKS, [[-257, 30], [-270, 33], [-282, 30]]]; // (and the Station Path south of the grounds)
  let run = 0;
  FORET_SITE.forEach((a, i) => {
    const b = FORET_SITE[(i + 1) % FORET_SITE.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const nx = -(b[1] - a[1]) / len, nz = (b[0] - a[0]) / len; // (to one side: checked below that it is the outside)
    for (let d = 0; d < len; d += 0.5) {
      if ((run += 0.5) < 5) continue;
      let p = [a[0] + (b[0] - a[0]) * d / len + nx * 1.6, a[1] + (b[1] - a[1]) * d / len + nz * 1.6];
      if (inPoly(p, FORET_SITE)) p = [p[0] - nx * 3.2, p[1] - nz * 3.2];
      if (inPoly(p, FORET_SITE) || distToLine(p, FORET_SITE, true) < 1.4 || p[0] > -252) continue;
      if (FORET_GATES.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < q[2] + 5) || walks.some((w) => distToLine(p, w) < 3.5)) continue;
      run = 0;
      tree(p[0], p[1], 1.2 + hash(p[0], p[1]) * 0.5, i % 3 === 0);
    }
  });
  // Gate posts: a pair of white stone posts at each way in.
  for (const q of FORET_GATES) {
    if (q[2] > 5) continue; // (the open street side at the office's foot: no posts)
    const along = FORET_SITE.map((a, i) => [a, FORET_SITE[(i + 1) % FORET_SITE.length]]).sort((s, t) => distToLine(q, s) - distToLine(q, t))[0];
    const len = Math.hypot(along[1][0] - along[0][0], along[1][1] - along[0][1]), ux = (along[1][0] - along[0][0]) / len, uz = (along[1][1] - along[0][1]) / len;
    for (const s of [-1, 1]) {
      const post = new THREE.BoxGeometry(0.55, 1.5, 0.55);
      post.deleteAttribute('uv');
      flat.push(tint(at(post, q[0] + ux * s * (q[2] - 0.1), 0.75, q[1] + uz * s * (q[2] - 0.1)), '#f3f1ec'));
      const cap = new THREE.BoxGeometry(0.75, 0.12, 0.75);
      cap.deleteAttribute('uv');
      flat.push(tint(at(cap, q[0] + ux * s * (q[2] - 0.1), 1.56, q[1] + uz * s * (q[2] - 0.1)), '#22304d'));
    }
  }
  for (const [list, name] of [[flat, 'foret-ground'], [plants, 'foret-plants']]) {
    const m = new THREE.Mesh(mergeGeometries(list.map((x) => { x.deleteAttribute('normal'); x.computeVertexNormals(); return x; })), mats.tinted);
    for (const x of list) x.dispose();
    m.name = name;
    g.add(m);
  }
}

// The home's entrance in tower A (Yozi 2026-11-30: a shop's green sign and
// striped awning did not suit it): a white stone portal with bronze-framed
// glass doors, a dark name board over them in gold letters, a planter either
// side. In the tower's own frame; the door's ring is the storefront's
// (homes.json front "landmark").
function nameBoard() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#1c2740'; g.fillRect(0, 0, 1024, 256);
  g.strokeStyle = '#c9a45c'; g.lineWidth = 6; g.strokeRect(14, 14, 996, 228);
  g.fillStyle = '#e6c787'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '600 92px Georgia, "Times New Roman", serif';
  g.fillText('MODUMODU FORET', 512, 104, 920);
  g.font = '600 50px "Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif';
  g.fillText('모 두 모 두   포 레', 512, 194);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function addEntrance(g, M, flat, plants) {
  const [dx, dz] = FORET_DOOR; // the middle of the door on the wall; +z is out
  const put = (list, geo, x, y, z, col) => { geo.deleteAttribute('uv'); geo.translate(dx + x, y, dz + z); geo.applyMatrix4(M); list.push(tint(geo, col)); };
  const box = (list, w, h, d, x, y, z, col) => put(list, new THREE.BoxGeometry(w, h, d), x, y, z, col);
  for (const sx of [-1, 1]) box(flat, 0.5, 3.5, 0.7, sx * 2.05, 1.75, 0.35, '#f3f1ec'); // the portal's piers
  box(flat, 4.6, 0.3, 0.9, 0, 3.42, 0.45, '#f3f1ec'); // and its lintel
  box(flat, 3.6, 2.35, 0.08, 0, 1.175, 0.28, '#9fc3d6'); // glass
  for (const x of [-1.8, -0.9, 0, 0.9, 1.8]) box(flat, x === 0 ? 0.1 : 0.07, 2.35, 0.12, x, 1.175, 0.3, '#8a6a3a'); // bronze frames
  for (const y of [0.05, 2.35]) box(flat, 3.7, 0.1, 0.12, 0, y, 0.3, '#8a6a3a');
  for (const sx of [-1, 1]) box(flat, 0.05, 0.7, 0.06, sx * 0.14, 1.15, 0.38, '#d9b56a'); // the handles
  box(flat, 4.4, 0.02, 3.2, 0, 0.056, 1.9, '#b9b2a6'); // a darker stone mat out from the door, wide enough to hold the door's glowing ring (2 m out, 0.75 m wide) and low enough not to cover it: the ring is at y 0.09 (Yozi 2026-11-30)
  for (const sx of [-1, 1]) {
    box(flat, 0.8, 0.6, 0.8, sx * 2.9, 0.3, 0.6, '#3a4763'); // planters
    const b = new THREE.IcosahedronGeometry(0.5, 1);
    put(plants, b, sx * 2.9, 1.0, 0.6, '#4f8a4c');
  }
  const board = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 0.875), new THREE.MeshLambertMaterial({ map: nameBoard(), emissive: 0xffffff }));
  board.material.emissiveMap = board.material.map;
  glowAtNight(board.material, 0.7, 0.15); // (lit after dark, like a real building's name)
  board.geometry.translate(dx, 2.86, dz + 0.31);
  board.geometry.applyMatrix4(M);
  board.name = 'foret-name';
  g.add(board);
}

// The office tower and the hall: parts for the same merged meshes as the towers.
function addOffice(parts, o) {
  const put = (k, geo, b, y) => { geo.rotateY(b.ry); geo.translate(b.cx, y, b.cz); parts[k].push(geo); };
  const b = boxOf(FORET_OFFICE.p, o), H = FORET_OFFICE.h;
  // Its lower third is a glass base behind close white fins, under a dark
  // set-back band; the chessboard starts above (the photo).
  const POD = 11, BAND = 2.4;
  put('check', gridBox(b.w, H - POD - BAND - 1, b.d, CHECK), b, (POD + BAND + H - 1) / 2);
  put('navy', new THREE.BoxGeometry(b.w - 0.5, BAND, b.d - 0.5), b, POD + BAND / 2);
  put('white', new THREE.BoxGeometry(b.w + 0.3, 0.25, b.d + 0.3), b, POD + BAND);
  put('white', new THREE.BoxGeometry(b.w + 0.3, 0.25, b.d + 0.3), b, POD);
  put('navy', new THREE.BoxGeometry(b.w - 0.3, POD, b.d - 0.3), b, POD / 2); // the glass
  for (const [len, along] of [[b.w, true], [b.d, false]]) {
    const n = Math.round(len / 0.55);
    for (let i = 0; i <= n; i++) for (const s of [-1, 1]) {
      const t = -len / 2 + (len * i) / n, fin = new THREE.BoxGeometry(along ? 0.16 : 0.2, POD, along ? 0.2 : 0.16);
      fin.translate(along ? t : (s * (b.w - 0.2)) / 2, 0, along ? (s * (b.d - 0.2)) / 2 : t);
      put('white', fin, b, POD / 2);
    }
  }
  put('white', new THREE.BoxGeometry(b.w + 0.2, 1, b.d + 0.2), b, H - 0.5); // the plain top
  put('navy', new THREE.BoxGeometry(b.w - 1.2, 0.9, b.d - 1.2), b, H + 0.45);
  const h = boxOf(FORET_HALL.p, o), T = FORET_HALL.h;
  put('white', new THREE.BoxGeometry(h.w, T - 2.2, h.d), h, 2.2 + (T - 2.2) / 2); // a white box
  put('navy', new THREE.BoxGeometry(h.w - 0.25, 2.2, h.d - 0.25), h, 1.1); // over a band of glass
  put('white', new THREE.BoxGeometry(h.w + 0.5, 0.2, h.d + 0.5), h, T + 0.1);
}

export function buildModuForet(g, l) {
  const parts = { grid: [], blue: [], check: [], navy: [], white: [] };
  const o = l.towers[0];
  for (const t of l.towers) {
    const M = new THREE.Matrix4().makeRotationY(t.ry).setPosition(t.x - o.x, 0, t.z - o.z);
    const put = (k, geo, x, y, z) => { geo.translate(x, y, z); geo.applyMatrix4(M); parts[k].push(geo); };
    const box = (k, w, h, d, x, y, z) => put(k, new THREE.BoxGeometry(w, h, d), x, y, z);
    for (const [x0, z0, x1, z1, hf, bandAt] of FORET_WINGS) {
      const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, top = FORET_H * hf;
      const band = Math.round(top * bandAt), low = hf < 1; // (the short wing: blue below its band)
      const off = Math.round((cx * 3 + cz * 7 + t.x) % 16 + 16); // (each wing its own piece of the texture)
      put(low ? 'blue' : 'grid', gridBox(w, band - LOBBY, d, TILE, [off, 0]), cx, (LOBBY + band) / 2, cz);
      put('grid', gridBox(w, top - band - 2, d, TILE, [off + 3, band + 2]), cx, (band + 2 + top) / 2, cz);
      box('navy', w + 0.1, 2, d + 0.1, cx, band + 1, cz); // the dark band (two floors)
      for (const y of [band, band + 2]) box('white', w + 0.7, 0.22, d + 0.7, cx, y, cz); // its white lips
      box('navy', w - 0.3, LOBBY, d - 0.3, cx, LOBBY / 2, cz); // the glass lobby
      box('white', w + 1, 0.28, d + 1, cx, LOBBY, cz); // the canopy over it
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box('white', 0.45, LOBBY, 0.45, cx + sx * (w / 2 - 0.22), LOBBY / 2, cz + sz * (d / 2 - 0.22)); // corner columns
      box('white', w + 0.3, 0.5, d + 0.3, cx, top + 0.25, cz); // the roof's rim
      box('navy', w - 0.8, 0.9, d - 0.8, cx, top + 0.6, cz); // the plant room
    }
    // Between the two wings of the bar.
    const [, z0, x1, z1] = FORET_WINGS[0];
    // (Yozi's photo, 2026-12-01: the middle of the face is a strip of glass the
    // whole height of the tower, a dark line down each side of it.)
    box('navy', 2.5, FORET_H - LOBBY - 0.3, z1 - z0 + 0.12, x1, (FORET_H + LOBBY) / 2, (z0 + z1) / 2);
    put('blue', gridBox(1.7, FORET_H - LOBBY - 1, z1 - z0 + 0.2, TILE, [3, 0]), x1, (FORET_H + LOBBY) / 2, (z0 + z1) / 2);
  }
  addOffice(parts, o);
  const map = gridTexture(), emissiveMap = glowTexture();
  // (its windows go out one by one with the street's: core/night-lights.js)
  const lit = (m) => {
    glowAtNight(m, 0.85);
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uNightShare = nightShare;
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\n' + LIGHT_GLSL)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          vec2 pane = vEmissiveMapUv * vec2(${GLOW[0]}.0, ${GLOW[1]}.0);
          totalEmissiveRadiance *= lightOn(floor(pane), 0.0, min(1.0, uNightShare.x / ${homesLit(18.7).toFixed(3)}), max(fwidth(pane.x), fwidth(pane.y)));`);
    };
    m.customProgramCacheKey = () => 'foret-lights';
    return m;
  };
  const mats = {
    grid: lit(new THREE.MeshLambertMaterial({ map, emissive: 0xffffff, emissiveMap })),
    blue: lit(new THREE.MeshLambertMaterial({ map, color: '#8fa6d6', emissive: 0xffffff, emissiveMap })),
    check: lit(new THREE.MeshLambertMaterial({ map: checkTexture(), emissive: 0xffffff, emissiveMap: glowTexture(CHECK) })),
    navy: new THREE.MeshLambertMaterial({ color: '#22304d' }),
    white: new THREE.MeshLambertMaterial({ color: '#f3f1ec' }),
  };
  dimAtNight(mats.grid, 0.3); // (the white walls go dark with the street's, so the lit windows stand out)
  for (const k in parts) {
    const m = new THREE.Mesh(mergeGeometries(parts[k]), mats[k]);
    for (const p of parts[k]) p.dispose();
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  }
  buildGrounds(g, o, { tinted: new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }) }, l.towers.map((t) => new THREE.Matrix4().makeRotationY(t.ry).setPosition(t.x - o.x, 0, t.z - o.z)));
  g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
  g.name = 'modu-foret';
}
