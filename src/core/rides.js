// Rides from the bike shop, drawn from a spec { type, tier, color, pattern }
// (see bike-garage.js): bikes, skateboards, inline skates and kick scooters.
// Tier 0 is the plain one, tier 1 adds a few sporty touches, tier 2 a little
// glow; each step is easy to tell apart without being loud. Front is +z,
// wheels on the ground (y = 0), sized for our ~1 m tall characters.
import * as THREE from 'three';
import { drawPatternTile } from './ride-patterns.js';

const DARK = '#2b2f36';
const mats = {};
const mat = (c) => (mats[c] ||= new THREE.MeshLambertMaterial({ color: c }));
const glow = (c) => (mats['glow' + c] ||= new THREE.MeshBasicMaterial({ color: c }));

// Patterns drawn on a small tile (the shapes, not emoji, so they look the
// same everywhere). Hangul: a few jamo scattered across the tile.
const JAMO = ['ㄱ', 'ㄴ', 'ㅎ', 'ㅏ', 'ㅗ', 'ㅅ', 'ㅇ', 'ㅣ'];
function drawMotif(g, pattern, x, y, r, ink) {
  g.fillStyle = ink;
  g.strokeStyle = ink;
  if (pattern === 'flower') {
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      g.beginPath(); g.arc(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.45, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = '#ffe066';
    g.beginPath(); g.arc(x, y, r * 0.32, 0, Math.PI * 2); g.fill();
  } else if (pattern === 'bolt') {
    g.beginPath();
    g.moveTo(x + r * 0.2, y - r); g.lineTo(x - r * 0.5, y + r * 0.1); g.lineTo(x, y + r * 0.1);
    g.lineTo(x - r * 0.2, y + r); g.lineTo(x + r * 0.5, y - r * 0.1); g.lineTo(x, y - r * 0.1);
    g.closePath(); g.fill();
  } else if (pattern === 'heart') {
    g.beginPath();
    g.moveTo(x, y + r * 0.8);
    g.bezierCurveTo(x - r * 1.2, y - r * 0.1, x - r * 0.5, y - r, x, y - r * 0.35);
    g.bezierCurveTo(x + r * 0.5, y - r, x + r * 1.2, y - r * 0.1, x, y + r * 0.8);
    g.fill();
  } else if (pattern === 'star') {
    g.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + (k / 10) * Math.PI * 2, rr = k % 2 ? r * 0.42 : r;
      g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    g.closePath(); g.fill();
  } else if (pattern === 'hangul') {
    g.font = `900 ${Math.round(r * 2)}px "Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(JAMO[(Math.abs(Math.round(x * 7 + y * 13))) % JAMO.length], x, y);
  }
}
// Light or dark ink, whichever stands out on the colour.
function inkFor(hex) {
  const c = new THREE.Color(hex);
  return c.r * 0.3 + c.g * 0.59 + c.b * 0.11 > 0.6 ? 'rgba(40,40,60,0.75)' : 'rgba(255,255,255,0.85)';
}
// The 128 px tile a skin repeats: its colour with the pattern drawn on.
// Also used as the pattern's sample in the ride shops (ui/bike-shop-ui.js).
export function skinCanvas(color, pattern) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = color; g.fillRect(0, 0, 128, 128);
  const ink = inkFor(color);
  if (pattern && !drawPatternTile(g, pattern, ink, color)) for (const [x, y, r] of [[32, 34, 20], [96, 30, 15], [64, 80, 17], [20, 104, 13], [104, 104, 19]]) drawMotif(g, pattern, x, y, r, ink);
  return c;
}
const skins = new Map();
export function skinMaterial(color, pattern) {
  if (!pattern || typeof document === 'undefined') return mat(color);
  const key = color + pattern;
  if (skins.has(key)) return skins.get(key);
  const c = skinCanvas(color, pattern);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const m = new THREE.MeshLambertMaterial({ map: tex });
  skins.set(key, m);
  return m;
}

// A darker or lighter shade of a colour, for trims.
const shade = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();

// Box UVs in metres, so a pattern keeps the same size on a thin tube and a
// wide deck (faces: +x -x +y -y +z -z, 4 corners each).
const TILE = 0.26; // metres per pattern tile
function worldUV(geo, sx, sy, sz) {
  const uv = geo.attributes.uv;
  const dims = [[sz, sy], [sz, sy], [sx, sz], [sx, sz], [sx, sy], [sx, sy]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
    const i = f * 4 + k;
    uv.setXY(i, uv.getX(i) * dims[f][0] / TILE, uv.getY(i) * dims[f][1] / TILE);
  }
  return geo;
}
function boxer(g) {
  return (sx, sy, sz, x, y, z, m, rx = 0) => {
    const geo = new THREE.BoxGeometry(sx, sy, sz);
    if (m.map) worldUV(geo, sx, sy, sz);
    const b = new THREE.Mesh(geo, m);
    b.position.set(x, y, z);
    b.rotation.x = rx;
    g.add(b);
    return b;
  };
}
function wheel(g, r, w, x, y, z, m) {
  const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 14).rotateZ(Math.PI / 2), m);
  c.position.set(x, y, z);
  g.add(c);
  return c;
}

// Bike: tier 0 is the familiar shop bike with a basket; tier 1 drops the
// basket for a bottle and coloured rims; tier 2 has deep dark rims with a
// colour stripe, a racing saddle and a small red tail light.
function makeBikeRide({ tier, color, pattern, body }) {
  if (body === 'sleigh') return makeSleigh({ color, pattern });
  const g = new THREE.Group();
  const frame = skinMaterial(color, pattern);
  const box = boxer(g);
  const rimGeo = new THREE.TorusGeometry(0.27, tier === 2 ? 0.06 : 0.045, 6, 18).rotateY(Math.PI / 2);
  for (const z of [-0.48, 0.48]) {
    const w = new THREE.Mesh(rimGeo, mat(DARK));
    w.position.set(0, 0.3, z);
    g.add(w);
    if (tier >= 1) { // a coloured inner rim
      const rim = new THREE.Mesh(new THREE.TorusGeometry(tier === 2 ? 0.2 : 0.22, 0.018, 6, 18).rotateY(Math.PI / 2), mat(tier === 2 ? color : shade(color, 1.2)));
      rim.position.set(0, 0.3, z);
      g.add(rim);
    }
  }
  box(0.06, tier === 2 ? 0.085 : 0.06, 0.8, 0, 0.5, 0, frame); // top tube
  box(0.06, 0.45, 0.06, 0, 0.42, -0.2, frame, 0.25); // seat tube
  box(0.06, 0.55, 0.06, 0, 0.55, 0.45, frame, -0.25); // fork
  box(tier === 2 ? 0.12 : 0.2, 0.06, 0.28, 0, 0.64, -0.24, mat(DARK)); // seat
  box(0.55, 0.05, 0.05, 0, 0.86, 0.5, mat(DARK)); // handlebar
  if (tier === 0) box(0.3, 0.16, 0.22, 0, 0.72, 0.62, mat('#ffffff')); // basket
  if (tier >= 1) box(0.05, 0.14, 0.05, 0, 0.47, 0.12, mat(tier === 2 ? '#e9eef2' : '#5fd0ff')); // water bottle
  if (tier >= 1) for (const s of [-1, 1]) box(0.05, 0.05, 0.09, s * 0.25, 0.86, 0.54, mat(shade(color, 0.7))); // grips
  if (tier === 2) box(0.07, 0.05, 0.03, 0, 0.58, -0.42, glow('#ff4040')); // tail light
  g.userData.pose = 'bike';
  return g;
}

// The Christmas sleigh skin (bike-garage.js BODY_SKINS): a bike drawn as
// Santa's sleigh. The rider sits where a bike's rider sits (pose 'bike',
// hands on a gold rail where the handlebar is), deep in a red tub with a
// scrolled back and front, on two gold runners curling up at the front,
// with a gift sack behind and bells on the front.
const GOLD = '#e2b33c';
export function makeSleigh({ color, pattern }) {
  const g = new THREE.Group();
  const shell = skinMaterial(color, pattern);
  const gold = mat(GOLD);
  // The tub: a side profile (z forward, y up) extruded across.
  const W = 0.56;
  const sh = new THREE.Shape();
  const P = [[-0.5, 0.2], [-0.62, 0.5], [-0.66, 0.84], [-0.56, 0.92], [-0.46, 0.8], [-0.42, 0.56], [0.12, 0.5], [0.34, 0.58], [0.48, 0.76], [0.6, 0.8], [0.64, 0.7], [0.54, 0.42], [0.36, 0.2]];
  sh.moveTo(P[0][0], P[0][1]);
  for (const [z, y] of P.slice(1)) sh.lineTo(z, y);
  sh.closePath();
  const tubGeo = new THREE.ExtrudeGeometry(sh, { depth: W - 0.08, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 2 });
  tubGeo.translate(0, 0, -(W - 0.08) / 2);
  tubGeo.rotateY(-Math.PI / 2);
  if (shell.map) { // pattern tiles in metres, on the sides
    const pos = tubGeo.attributes.position, uv = tubGeo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getZ(i) + pos.getX(i)) / TILE, pos.getY(i) / TILE); // (the back wall runs across x)
  }
  const tub = new THREE.Mesh(tubGeo, shell);
  g.add(tub);
  // Gold trim along the top edge on each side.
  const rim = new THREE.CatmullRomCurve3([[-0.56, 0.92], [-0.46, 0.8], [-0.42, 0.56], [0.12, 0.5], [0.34, 0.58], [0.48, 0.76], [0.6, 0.8]].map(([z, y]) => new THREE.Vector3(0, y, z)));
  const rimGeo = new THREE.TubeGeometry(rim, 24, 0.018, 5, false);
  for (const s of [-1, 1]) {
    const r = new THREE.Mesh(rimGeo, gold);
    r.position.x = s * (W / 2 + 0.015);
    g.add(r);
  }
  // Runners: flat along the ground, curling up and back at the front.
  const run = new THREE.CatmullRomCurve3([[-0.62, 0.06], [-0.2, 0.04], [0.4, 0.04], [0.68, 0.1], [0.82, 0.26], [0.78, 0.42], [0.66, 0.42], [0.66, 0.32]].map(([z, y]) => new THREE.Vector3(0, y, z)));
  const runGeo = new THREE.TubeGeometry(run, 40, 0.025, 6, false);
  for (const s of [-1, 1]) {
    const r = new THREE.Mesh(runGeo, gold);
    r.position.x = s * 0.24;
    g.add(r);
    for (const z of [-0.35, 0.25]) { // struts up to the tub
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.18, 6), gold);
      st.position.set(s * 0.24, 0.13, z);
      g.add(st);
    }
  }
  // A gold rail to hold, where the handlebar is, and a dark seat.
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.55, 8).rotateZ(Math.PI / 2), gold);
  rail.position.set(0, 0.86, 0.5);
  g.add(rail);
  for (const s of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 6), gold);
    post.position.set(s * 0.24, 0.8, 0.5);
    g.add(post);
  }
  const seat = new THREE.Mesh(new THREE.BoxGeometry(W - 0.04, 0.08, 0.34), mat('#1f5c3a'));
  seat.position.set(0, 0.6, -0.24);
  g.add(seat);
  // Bells on the front scroll and presents behind the seat.
  for (const s of [-1, 1]) {
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), gold);
    bell.position.set(s * 0.18, 0.66, 0.66);
    g.add(bell);
  }
  // Two wrapped presents on a shelf at the back (a round sack looked odd: Yozi 2026-12-06).
  const present = (w, h, d, x, z, ry, box, ribbon) => {
    const p = new THREE.Group();
    p.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(box)));
    for (const [rw, rd] of [[w + 0.01, 0.035], [0.035, d + 0.01]]) p.add(new THREE.Mesh(new THREE.BoxGeometry(rw, h + 0.01, rd), mat(ribbon)));
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.012, 6, 10), mat(ribbon));
    bow.position.y = h / 2 + 0.02;
    p.add(bow);
    p.position.set(x, 0.535 + h / 2, z);
    p.rotation.y = ry;
    g.add(p);
  };
  const rack = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.03, 0.3), gold); // (a little shelf behind the tub)
  rack.position.set(0, 0.52, -0.8);
  g.add(rack);
  present(0.24, 0.22, 0.22, -0.11, -0.8, 0.15, '#1f6b3a', '#e2b33c');
  present(0.19, 0.17, 0.19, 0.15, -0.81, -0.25, '#fbfaf6', '#c8102e');
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.userData.pose = 'bike';
  return g;
}

// Roads and walkways are drawn a few cm above the ground the characters
// stand on, so boards, scooters and skates ride this much higher (or their
// small wheels sink into the street).
export const RIDE_CLEAR = 0.05;

// Skateboard: a deck with kicked-up tails. Tier 1: coloured wheels and a
// stripe of grip; tier 2: a longer longboard with a soft underglow.
function makeSkate({ tier, color, pattern }) {
  const g = new THREE.Group();
  const box = boxer(g);
  const R = tier === 2 ? 0.06 : 0.05; // wheel radius
  const len = tier === 2 ? 0.92 : 0.76, wid = tier === 2 ? 0.25 : 0.22, y = RIDE_CLEAR + 2 * R + 0.025;
  const deck = skinMaterial(color, pattern);
  box(wid, 0.03, len, 0, y, 0, deck);
  for (const s of [-1, 1]) box(wid, 0.03, 0.12, 0, y + 0.03, s * (len / 2 + 0.04), deck, s * 0.45); // tails
  box(wid * 0.5, 0.006, len - 0.16, 0, y + 0.018, 0, mat('#2a2a2e')); // grip tape
  if (tier >= 1) box(0.05, 0.007, len - 0.1, 0, y + 0.02, 0, mat(shade(color, 1.25))); // stripe
  const wm = tier >= 1 ? mat(tier === 2 ? '#ffd93d' : '#ff8fc7') : mat('#f0ece2');
  for (const z of [-len * 0.33, len * 0.33]) {
    box(wid * 0.7, 0.025, 0.05, 0, y - 0.03, z, mat('#b8bcc4')); // truck
    for (const s of [-1, 1]) wheel(g, R, 0.045, s * wid * 0.42, RIDE_CLEAR + R, z, wm);
  }
  if (tier === 2) {
    const under = new THREE.Mesh(new THREE.PlaneGeometry(wid * 0.8, len * 0.8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35, depthWrite: false }));
    under.position.y = RIDE_CLEAR + 0.012;
    g.add(under);
  }
  g.userData.pose = 'board';
  g.userData.stand = y + 0.015;
  return g;
}

// Kick scooter: a deck, a stem and a T-bar. Tier 1: a front light and
// coloured grips; tier 2: a wider deck with an LED strip and fat wheels.
function makeKick({ tier, color, pattern }) {
  const g = new THREE.Group();
  const box = boxer(g);
  const body = skinMaterial(color, pattern);
  const r = tier === 2 ? 0.085 : 0.075; // wheel radius
  const wid = tier === 2 ? 0.17 : 0.14, y = RIDE_CLEAR + r + 0.01, bar = y + 0.42;
  box(wid, 0.035, 0.6, 0, y, -0.02, body); // deck
  box(wid * 0.45, 0.006, 0.44, 0, y + 0.02, -0.04, mat('#2a2a2e')); // grip
  wheel(g, r, 0.045, 0, RIDE_CLEAR + r, -0.38, mat(tier >= 1 ? shade(color, 0.6) : DARK));
  wheel(g, r, 0.045, 0, RIDE_CLEAR + r, 0.35, mat(tier >= 1 ? shade(color, 0.6) : DARK));
  box(0.04, bar - y, 0.04, 0, (bar + y) / 2, 0.3, body, -0.12); // stem
  box(0.36, 0.035, 0.035, 0, bar, 0.28, mat(DARK)); // T-bar
  const grip = mat(tier >= 1 ? shade(color, 1.3) : '#3a3d44');
  for (const s of [-1, 1]) box(0.07, 0.04, 0.04, s * 0.16, bar, 0.28, grip);
  if (tier >= 1) box(0.06, 0.04, 0.03, 0, bar - 0.09, 0.33, glow('#fff6c8')); // front light
  if (tier === 2) box(wid * 0.8, 0.01, 0.5, 0, y - 0.022, -0.02, glow(shade(color, 1.4))); // LED strip
  g.userData.pose = 'kick'; // one foot on the deck, the other kicking, hands on the T-bar
  g.userData.stand = y + 0.02;
  return g;
}

// One inline skate, centred on the foot: a boot, the frame and four wheels
// in a line. Tier 1: coloured cuff and wheels; tier 2: a sleek low boot,
// silver frame and glowing wheels.
export function makeSkate1({ tier, color, pattern }) {
  const g = new THREE.Group();
  const box = boxer(g);
  const boot = skinMaterial(color, pattern);
  const R = 0.034, d = 2 * R - 0.048; // bigger wheels: everything above them sits d higher
  if (tier === 3) { // ice skates (Mokdong Ice Rink, game/ice-rink.js): a boot on a steel blade, no wheels
    box(0.1, 0.09, 0.17, 0, 0.085 + d, 0.01, boot);
    box(0.105, 0.04, 0.08, 0, 0.145 + d, -0.04, boot);
    box(0.014, 0.05, 0.26, 0, 0.025, 0.015, mat('#d7dde2'));
    for (const z of [-0.06, 0.08]) box(0.03, 0.03, 0.04, 0, 0.045 + d / 2, z, mat('#d7dde2'));
    return g;
  }
  box(0.1, 0.07, 0.17, 0, 0.075 + d, 0.01, boot); // boot
  box(0.105, 0.03, 0.08, 0, 0.12 + d, -0.04, tier >= 1 ? mat(shade(color, 1.35)) : mat('#e9e4da')); // cuff
  box(0.03, 0.025, 0.24, 0, 0.032 + d, 0.01, mat(tier === 2 ? '#d7dde2' : DARK)); // frame
  const wm = tier === 2 ? glow(shade(color, 1.5)) : mat(tier === 1 ? shade(color, 0.75) : '#3a3d44');
  for (let k = 0; k < 4; k++) wheel(g, R, 0.026, 0, R, -0.095 + k * 0.07, wm);
  return g;
}
export const SKATE_LIFT = 0.05 + (2 * 0.034 - 0.048) * 1.35; // how much the skates (drawn 1.35x) lift your feet

export function makeRide(spec) {
  if (spec.type === 'skate') return makeSkate(spec);
  if (spec.type === 'kick') return makeKick(spec);
  if (spec.type === 'inline') { const g = new THREE.Group(); g.userData.pose = 'skates'; return g; } // the skates go on the feet
  return makeBikeRide(spec);
}
