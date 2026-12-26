// Yeouido (Yeongdeungpo-gu): models on the island in the Han River
// (scripts/build-yeouido.mjs). Only visual: the map's blockers and buildings
// give the walls you bump into.
//   seogang:  Seogang Bridge from Hongdae's bank to the island, along z: kerbs,
//             railings and lamps on the deck you walk across, piers down into
//             the river and a tied arch over the middle of the crossing.
//             l.len: length over the water, l.w: deck width (the road under it).
//   tower63:  the 63 tower at the island's east tip: a tall gold-glass slab
//             that leans in towards the top, with its entrance on the east
//             end (모두증권 inside). Its long side runs along z.
//   fwbarge:  a fireworks launch barge in the main channel: a dark deck with
//             rows of mortar tubes (the fireworks rise from these, at show
//             time only: fireworks-show.js). Long side along x.
//   mulbit:   Mul-bit Square's fountain: rows of low jets that rise and fall
//             over the shallow pool you can walk through (animated).
//             l.len along z, l.w along x.
import * as THREE from 'three';
import { matCache, addBox, canvasTex } from './three-kit.js';

const mat = matCache();
const box = (g, sx, sy, sz, x, y, z, c) => addBox(g, mat, sx, sy, sz, x, y, z, c);

export function seogang(g, l) {
  const len = l.len || 200, w = l.w || 12, half = w / 2;
  // l.lift: the bridge is up off the water (core/han-bridges.js draws its
  // deck, railings and piers): only the arch, up on the deck.
  const lift = l.lift || 0;
  for (const s of lift ? [] : [-1, 1]) {
    const x = s * (half + 0.3);
    box(g, 0.6, 0.35, len, x, 0.175, 0, '#c9cdd2'); // kerb
    box(g, 0.08, 0.08, len, x, 1.2, 0, '#5a6470'); // hand rail
    const posts = Math.floor(len / 3);
    const post = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.85, 0.08), mat('#5a6470'), posts + 1);
    const m4 = new THREE.Matrix4();
    for (let i = 0; i <= posts; i++) post.setMatrixAt(i, m4.makeTranslation(x, 0.77, -len / 2 + (i * len) / posts));
    g.add(post);
    for (let z = -len / 2 + 12; z < len / 2; z += 26) { // lamps
      box(g, 0.14, 5, 0.14, x, 2.85, z, '#5a6470');
      box(g, 0.9, 0.18, 0.36, s * (half - 0.1), 5.3, z, '#f4f1e6');
    }
  }
  // The deck's edge beams and the piers standing in the water.
  if (!lift) {
    for (const s of [-1, 1]) box(g, 0.5, 1.1, len, s * (half + 0.6), -0.45, 0, '#b8bec6');
    for (let z = -len / 2 + 25; z < len / 2 - 10; z += 40) box(g, w * 0.7, 3, 3, 0, -1.6, z, '#a9afb7');
  }
  // A tied arch over the middle: two red ribs leaning in, with hangers down
  // to the deck and braces across the top.
  const span = l.span || Math.min(110, len * 0.55), rise = l.rise || 22, rib = l.rib || 0.9, n = 14;
  const at = (t) => [(t - 0.5) * span, Math.sin(Math.PI * t) * rise + lift];
  for (const s of [-1, 1]) {
    for (let i = 0; i < n; i++) {
      const [z0, y0] = at(i / n), [z1, y1] = at((i + 1) / n);
      const seg = box(g, rib, rib, Math.hypot(z1 - z0, y1 - y0) + 0.3, s * (half + 0.6) * (1 - 0.18 * Math.sin((Math.PI * (i + 0.5)) / n)), (y0 + y1) / 2 + 1, (z0 + z1) / 2, '#d4553a');
      seg.rotation.x = -Math.atan2(y1 - y0, z1 - z0);
      const [hz, hy] = at((i + 1) / n);
      if (i < n - 1) box(g, 0.1, hy - lift, 0.1, s * (half + 0.4), lift + (hy - lift) / 2 + 1, hz, '#e9e6df'); // hanger
    }
  }
  for (const t of [0.3, 0.5, 0.7]) { const [z, y] = at(t); box(g, w * 0.95, rib * 0.55, rib * 0.55, 0, y + 1, z, '#d4553a'); }
}

// The 63 tower (63 SQUARE), from Yozi's photos (2026-12-02): a gold-glass
// slab whose two broad faces lean in on a curve (wide at the foot, slim at
// the top), each narrow end with a dark groove down its middle between two
// bright strips, short dark bands across the groove at the plant floors, a
// dark crown and a red-and-white mast. Half the real tower, in height
// (249 m) and footprint (about 68 x 44 m): the game's exception for it.
// At its foot a low podium and, on
// the east end (+z, towards Yeouidong-ro), the entrance: a round metal drum
// over a glass revolving door, under a flat canopy. Inside is 모두증권
// (stores.json "modu-securities": the door's ring is drawn by its store).
// No company logo on the crown: real brands need permission.
export const TOWER63 = { h: 124, len: 34, w0: 22, w1: 12.8, podium: 8 };
// The tower's thickness (across the broad faces) at height t (0 foot … 1 top).
export const tower63Width = (t) => TOWER63.w1 + (TOWER63.w0 - TOWER63.w1) * (1 - Math.min(1, Math.max(0, t))) ** 2.4;
export function tower63(g, l) {
  const K = TOWER63, H = K.h, L = K.len, PL = l.len || 38, PW = l.w || 28, E = L / 17; // E: the narrow ends' details grow with the tower
  const glassTex = canvasTex(64, 64, (x, w, hh) => {
    x.fillStyle = '#c9a045'; x.fillRect(0, 0, w, hh);
    const sky = x.createLinearGradient(0, 0, w, 0); // a soft sheen across each bay
    sky.addColorStop(0, 'rgba(255,236,170,0.28)'); sky.addColorStop(0.5, 'rgba(255,236,170,0)'); sky.addColorStop(1, 'rgba(120,80,20,0.18)');
    x.fillStyle = sky; x.fillRect(0, 0, w, hh);
    x.fillStyle = '#9c7526';
    for (let y = 0; y < hh; y += 8) x.fillRect(0, y, w, 1.5); // floors
    x.fillStyle = 'rgba(90,60,15,0.55)';
    for (let c = 0; c < w; c += 16) x.fillRect(c, 0, 1.5, hh); // mullions
  }, { repeat: [1, 1], anisotropy: 4 });
  const glass = new THREE.MeshLambertMaterial({ map: glassTex, emissive: '#3a2a08', emissiveIntensity: 0.35 });
  // The body: rings of four corners up the height (UVs in metres: 4 m a bay, 8 floors a tile).
  const N = 14, pos = [], uv = [], idx = [];
  const quad = (a, b, c, d) => { const i = pos.length / 3; for (const [p, q] of [a, b, c, d]) { pos.push(...p); uv.push(...q); } idx.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  for (let i = 0; i < N; i++) {
    const t0 = i / N, t1 = (i + 1) / N, y0 = t0 * H, y1 = t1 * H, a = tower63Width(t0) / 2, b = tower63Width(t1) / 2, z = L / 2;
    const v0 = y0 / 14, v1 = y1 / 14;
    for (const s of [1, -1]) {
      // a broad face (x = ±), then a narrow end (z = ±): counter-clockwise from outside
      quad([[s * a, y0, s * z], [z / 4 * s, v0]], [[s * a, y0, -s * z], [-z / 4 * s, v0]], [[s * b, y1, -s * z], [-z / 4 * s, v1]], [[s * b, y1, s * z], [z / 4 * s, v1]]);
      quad([[-s * a, y0, s * z], [-a / 4, v0]], [[s * a, y0, s * z], [a / 4, v0]], [[s * b, y1, s * z], [b / 4, v1]], [[-s * b, y1, s * z], [-b / 4, v1]]);
    }
  }
  const body = new THREE.BufferGeometry();
  body.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  body.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  body.setIndex(idx);
  body.computeVertexNormals();
  g.add(new THREE.Mesh(body, glass));
  // Each narrow end: the groove, its two bright strips, and the plant-floor bands.
  for (const s of [-1, 1]) {
    const z = s * (L / 2 + 0.06);
    box(g, 1.5 * E, H - K.podium, 0.12, 0, (H + K.podium) / 2, z, '#3b2c14'); // the groove
    for (const e of [-1, 1]) box(g, 0.34 * E, H - K.podium, 0.16, e * 0.95 * E, (H + K.podium) / 2, z, '#f1d68a'); // bright strips
    for (const t of [0.36, 0.69]) for (const dy of [0, 1.5]) box(g, Math.min(4.6 * E, tower63Width(t) - 0.6), 0.7, 0.2, 0, t * H + dy, z, '#2e2414');
  }
  // The crown: a dark band with a thin blue line under it, the roof and the mast.
  const wt = tower63Width(1);
  box(g, wt + 0.15, 3.2, L + 0.15, 0, H - 1.6, 0, '#2e2618');
  box(g, wt + 0.2, 0.35, L + 0.2, 0, H - 3.5, 0, '#3f8fb5');
  box(g, wt - 0.6, 1.2, L - 1, 0, H + 0.6, 0, '#57534a');
  for (let i = 0; i < 6; i++) box(g, 0.45 - i * 0.04, 2, 0.45 - i * 0.04, 0.6, H + 2.2 + i * 2, -L / 2 + 2.2, i % 2 ? '#f2efe8' : '#c8402f'); // the red-and-white mast
  // The podium: a low base of dark glass in a pale stone frame, on its plinth.
  box(g, PW + 6, 0.3, PL + 6, 0, 0.15, 0, '#cfc8b8');
  box(g, PW, K.podium - 0.5, PL, 0, (K.podium - 0.5) / 2 + 0.3, 0, '#4a4f55');
  box(g, PW + 0.3, 0.5, PL + 0.3, 0, K.podium + 0.05, 0, '#d9d4c7');
  for (let x = -PW / 2 + 1; x < PW / 2; x += 2) for (const s of [-1, 1]) box(g, 0.14, K.podium - 0.5, 0.1, x, (K.podium - 0.5) / 2 + 0.3, s * (PL / 2 + 0.02), '#b9b4a6');
  for (let z = -PL / 2 + 1; z < PL / 2; z += 2) for (const s of [-1, 1]) box(g, 0.1, K.podium - 0.5, 0.14, s * (PW / 2 + 0.02), (K.podium - 0.5) / 2 + 0.3, z, '#b9b4a6');
  // The entrance on the east end: canopy, drum and revolving door.
  const ez = PL / 2, steel = '#aeb2b6', dark = '#3a3d42';
  box(g, 9, 0.35, 3.4, 0, 3.55, ez + 1.7, dark); // the flat canopy
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, 0.85, 28), mat(steel));
  drum.position.set(0, 2.95, ez + 1.5);
  g.add(drum);
  const door = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 2.25, 28, 1, true), new THREE.MeshLambertMaterial({ color: '#cfe6ee', transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide }));
  door.position.set(0, 1.42, ez + 1.5);
  g.add(door);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; box(g, 0.07, 2.25, 0.07, Math.sin(a) * 1.45, 1.42, ez + 1.5 + Math.cos(a) * 1.45, steel); }
  for (const r of [0, Math.PI / 2]) { const wing = box(g, 2.8, 2.2, 0.04, 0, 1.4, ez + 1.5, door.material); wing.rotation.y = r + 0.5; } // the door's wings
  box(g, 3.4, 0.05, 3.4, 0, 0.33, ez + 1.5, '#55585c'); // its mat
  for (const s of [-1, 1]) { // glass side doors
    box(g, 2.2, 2.5, 0.08, s * 3.1, 1.55, ez + 0.06, '#9fc4cf');
    box(g, 0.08, 2.5, 0.12, s * 3.1, 1.55, ez + 0.08, steel);
  }
  const plate = (text, w, h, x, y, z, bg, fg, font = 800) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: canvasTex(512, Math.round(512 * h / w), (c, cw, ch) => {
      c.fillStyle = bg; c.fillRect(0, 0, cw, ch);
      c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = `${font} ${Math.round(ch * 0.56)}px system-ui, sans-serif`;
      c.fillText(text, cw / 2, ch / 2 + 2, cw - 24);
    }, { anisotropy: 4 }) }));
    m.position.set(x, y, z);
    g.add(m);
    return m;
  };
  plate('63 SQUARE', 2.3, 0.4, 0, 2.95, ez + 3.06, steel, '#2b2d30', 600);
  plate('모두증권 · MODU SECURITIES', 4.4, 0.55, 0, 4.3, ez + 0.2, '#17324d', '#ffffff');
  // The price board over the canopy: theme names running by (the live
  // prices are on the big board inside).
  const names = '📈 반도체 Chips  ·  AI  ·  K팝 K-pop  ·  게임 Games  ·  자동차 Cars  ·  배터리 Batteries  ·  뷰티 Beauty  ·  바이오 Bio  ·  은행 Banks  ·  건설 Construction  ·  철강 Steel  ·  에너지 Energy  ·  조선 Ships  ·  ';
  const tickTex = canvasTex(2048, 64, (c, cw, ch) => {
    c.fillStyle = '#0d1117'; c.fillRect(0, 0, cw, ch);
    c.font = '700 40px system-ui, sans-serif'; c.textBaseline = 'middle'; c.fillStyle = '#ffd24a';
    c.fillText(names, 8, ch / 2 + 2, cw - 16);
  }, { repeat: [0.3, 1] });
  const board = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 0.7), new THREE.MeshBasicMaterial({ map: tickTex }));
  board.position.set(0, 5.25, ez + 0.2);
  g.add(board);
  let last = -1;
  return (t) => { if (t - last > 1 / 15) { last = t; tickTex.offset.x = (t * 0.02) % 1; } };
}

// Mul-bit Square: low jets in rows over the pool, rising and falling in waves.
export function mulbit(g, l) {
  const len = l.len || 34, w = l.w || 17;
  const cols = Math.max(2, Math.floor(len / 3)), rows = Math.max(2, Math.floor(w / 3));
  const jet = new THREE.CylinderGeometry(0.06, 0.16, 1, 6).translate(0, 0.5, 0);
  const water = new THREE.MeshBasicMaterial({ color: '#e8f7ff', transparent: true, opacity: 0.75 });
  const mesh = new THREE.InstancedMesh(jet, water, cols * rows);
  mesh.userData.noShadow = true;
  const spots = [];
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) spots.push([(j - (rows - 1) / 2) * 3, (i - (cols - 1) / 2) * 3, i, j]);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
  const set = (t) => {
    spots.forEach(([x, z, i, j], k) => {
      const h = 0.25 + 1.4 * Math.max(0, Math.sin(t * 1.6 - i * 0.55 + j * 0.3)) ** 2;
      mesh.setMatrixAt(k, m4.compose(p.set(x, 0.03, z), q, s.set(1, h, 1)));
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  set(0);
  g.add(mesh);
  // Little round nozzles in the paving.
  const noz = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 8), mat('#9aa3ab'), spots.length);
  spots.forEach(([x, z], k) => noz.setMatrixAt(k, m4.makeTranslation(x, 0.03, z)));
  g.add(noz);
  let last = -1;
  return (t) => { if (t - last > 1 / 20) { last = t; set(t); } };
}

// A launch barge: deck, low rails and racks of mortar tubes.
export function fwbarge(g) {
  box(g, 16, 1.2, 6, 0, -0.1, 0, '#3a4250'); // hull
  box(g, 15.4, 0.12, 5.4, 0, 0.56, 0, '#59616e'); // deck
  for (const s of [-1, 1]) box(g, 15.4, 0.5, 0.08, 0, 0.85, s * 2.7, '#f0b43c'); // yellow rails
  const tube = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.16, 0.9, 8), mat('#2b2f36'), 36);
  const m4 = new THREE.Matrix4();
  let k = 0;
  for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) tube.setMatrixAt(k++, m4.makeTranslation(-5.5 + i, 1.05, -0.8 + j * 0.8));
  g.add(tube);
  box(g, 2.2, 1.6, 2, 6.2, 1.4, 0, '#e9e6df'); // the crew's hut
}

export const YEOUIDO_BUILD = { seogang, tower63, mulbit, fwbarge };
