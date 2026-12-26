// Modu Archery Field (모두 양궁장): the field itself and Olympic-style
// archery on it. Loaded when you come near (game/recurve-near.js); the
// field's numbers are in core/recurve-site.js, the arrow's flight, the
// scores and the set system in core/recurve.js.
//
// What you can do at a lane (the 🎯 button on the shooting line):
//   - practice: one end of 6 arrows, ₩2,000;
//   - a ranking round: two ends (12 arrows, out of 120), ₩4,000, kept on the
//     server with the week's best five on the desk;
//   - a match against one of the field's archers (three levels), ₩3,000:
//     the set system, taking turns one arrow at a time;
//   - a match with someone at the field, free (bowling's rule for friends).
// No prizes: your best scores and wins are kept on the server
// (supabase/157_recurve.sql) and a finished session gives XP.
//
// Shooting, one finger (or the mouse):
//   1. press and pull down to draw; let go early and the arrow is let down;
//   2. at the anchor the clicker clicks and the view closes in on your
//      target: the sight's pin follows your finger but never stands still
//      (breath, the heartbeat; more the longer you hold, and the heart races
//      when it matters); read the flags for the wind and hold off into it;
//   3. let go to loose, finger still (a moving finger kicks the arrow).
//
// Everyone at the field sees everyone's arrows (rcvMsg below): a shot is
// sent as where the pin was on the face, so every screen flies the same
// arrow (core/recurve.js is deterministic). The board by the targets shows
// each lane's archer and score. The field's own two archers shoot from free
// lanes so it never looks empty, and step back to the tent when needed.
import * as THREE from 'three';
import { PEOPLE_K } from '../core/world-scale.js';
import { t } from '../core/i18n.js';
import { won } from '../core/money.js';
import { xpPlay } from '../core/xp-play.js';
import { mergeStatic } from '../core/merge-static.js';
import { shoot, score, label, sway, drawAfter, releaseKick, winds, npcAim, newMatch, matchShot, whoShoots, setSum,
  HOLD_EASY, HOLD_TIRED, RANGE, SCALE, FACE_R, RING, SET_ARROWS } from '../core/recurve.js';
import { LANES, laneX, TARGET_Z, BALE, FIELD, WAIT_Z, TENT, BENCHES, BOARD, NET, SOCKS, SHOOT_R, SPOT_Z } from '../core/recurve-site.js';
import { DEFAULT_LOOK } from '../data/appearance.js';

// ── What a session says to the others near (net emotes) ──
//   rcv:b:<lane>:<mode>:<seed>     I started (mode p, r, f, or n + level)
//   rcv:s:<lane>:<ax>:<ay>:<draw>:<wind>   an arrow: the pin on the face (mm), draw (1e-3), wind (0.1 m/s)
//   rcv:m:<lane>                   an arrow not shot in time (M)
//   rcv:p:<lane>:<mine>:<theirs>   set points in a match
//   rcv:e:<lane>                   I'm done
//   rcv:i:<to>:<lane>              a match, please (to someone at the field)
//   rcv:y:<to>:<seed>              yes (they take the lane next to mine)
//   rcv:n:<to>                     no thanks
export const rcvMsg = {
  begin: (lane, mode, seed) => `rcv:b:${lane | 0}:${mode}:${seed >>> 0}`,
  shot: (lane, a) => `rcv:s:${lane | 0}:${Math.round(a.ax * 1000)}:${Math.round(a.ay * 1000)}:${Math.round(a.draw * 1000)}:${Math.round(a.wind * 10)}`,
  miss: (lane) => `rcv:m:${lane | 0}`,
  points: (lane, a, b) => `rcv:p:${lane | 0}:${a | 0}:${b | 0}`,
  end: (lane) => `rcv:e:${lane | 0}`,
  invite: (to, lane) => `rcv:i:${to}:${lane | 0}`,
  yes: (to, seed) => `rcv:y:${to}:${seed >>> 0}`,
  no: (to) => `rcv:n:${to}`,
};
const MODES = /^(p|r|f|n(club|pro|ace))$/;
export function parseRcv(e) {
  if (typeof e !== 'string' || !e.startsWith('rcv:')) return null;
  const [, k, ...v] = e.split(':');
  const lane = Math.max(0, Math.min(LANES - 1, +v[0] | 0));
  const num = (x) => Number.isFinite(+x);
  if (k === 'b' && MODES.test(v[1] || '') && num(v[2])) return { k, lane, mode: v[1], seed: +v[2] >>> 0 };
  if (k === 's' && v.length === 5 && v.every(num)) {
    const lim = (x, a) => Math.max(-a, Math.min(a, x));
    return { k, lane, ax: lim(+v[1] / 1000, 3), ay: lim(+v[2] / 1000, 3), draw: Math.max(0.5, Math.min(1, +v[3] / 1000)), wind: lim(+v[4] / 10, 6) };
  }
  if (k === 'm' || k === 'e') return { k, lane };
  if (k === 'p' && num(v[1]) && num(v[2])) return { k, lane, a: Math.max(0, Math.min(7, +v[1] | 0)), b: Math.max(0, Math.min(7, +v[2] | 0)) };
  if (k === 'i' && v[0] && num(v[1])) return { k, to: v[0], lane: Math.max(0, Math.min(LANES - 1, +v[1] | 0)) };
  if (k === 'y' && v[0] && num(v[1])) return { k, to: v[0], seed: +v[1] >>> 0 };
  if (k === 'n' && v[0]) return { k, to: v[0] };
  return null;
}
// The lane next to yours for a match: lanes go in pairs (1-2, 3-4).
export const partner = (lane) => lane ^ 1;
// An archer at full draw (bone offsets, as core/dance-moves.js): the bow arm
// straight out at the target, the string hand back at the chin. k: 0..1.
export const archerPose = (k) => ({ turn: 0.25, armL: [-1.5, -0.12, 0], foreL: [-0.05, 0, 0], armR: [-1.35, 0.3 + 0.55 * k, 0], foreR: [-0.5 - 1.85 * k, 0, 0], head: [0, 0.25, 0] });

export const FEES = { p: 2000, r: 4000, n: 3000, f: 0 };
const ENDS = { p: 1, r: 2 }; // ends of 6 arrows
const END_ARROWS = 6;
const NOTE = { k: 'ledger.recurve' };
const SHOW = 320; // m: drawn within this
const EYE_G = 1.5; // m: your eye on the line
const FOV_REST = 32, FOV_AIM = 5.5; // degrees
const PULL = 0.17; // of the screen's height: pull this far for the anchor
const GAIN = 0.5; // how far the pin moves for the finger
const AIM0 = -0.42; // m: where the pin comes up, low on the face (you raise it to the gold)
const TURN_S = 20; // s an arrow in a match (as at the Olympics)
const PEER_WAIT = 45; // s before a silent opponent counts as gone
const NPC_LOOKS = [
  { ...DEFAULT_LOOK, shirt: 'sky', pants: 'navy', hair: 'black', shoes: 'white' },
  { ...DEFAULT_LOOK, shirt: 'leaf', pants: 'black', hair: 'espresso', shoes: 'black' },
  { ...DEFAULT_LOOK, shirt: 'cream', pants: 'charcoal', hair: 'ash', shoes: 'white' },
];
const LEVEL_LOOK = { club: 1, pro: 0, ace: 2 };

const STYLE = `
.rcv-panel { z-index: 7; max-height: min(80vh, 640px); overflow-y: auto; overscroll-behavior: contain; }
.rcv-panel h3 { margin: 0 36px 8px 0; }
.rcv-panel .big { width: 100%; margin-top: 8px; }
.rcv-panel .rcv-row { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 6px; }
.rcv-panel .rcv-row button { flex: 1 1 30%; }
.rcv-panel .rcv-score { font-size: 30px; font-weight: 900; text-align: center; margin: 6px 0; }
.rcv-panel .rcv-ends { text-align: center; font-size: 16px; font-weight: 700; letter-spacing: 2px; }
.rcv-panel ol { margin: 4px 0 0 18px; padding: 0; font-size: 14px; }
.rcv-panel .rcv-sub { font-weight: 800; margin-top: 12px; }
.in-recurve #hud > :not(.rcv-hud):not(.toast):not(.rcv-panel), .in-recurve #labels, .in-recurve .credit { visibility: hidden !important; }
.in-recurve #toast { visibility: visible !important; }
.rcv-hud { position: absolute; inset: 0; z-index: 8; color: #fff; font-weight: 800; user-select: none; -webkit-user-select: none; touch-action: none; }
.rcv-hud svg { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; }
.rcv-box { position: absolute; padding: 8px 12px; border-radius: 12px; background: rgba(12, 20, 28, 0.62); font-size: 14px; line-height: 1.35; pointer-events: none; }
.rcv-info { left: max(10px, env(safe-area-inset-left)); top: max(10px, env(safe-area-inset-top)); max-width: 46vw; }
.rcv-info .big { font-size: 18px; }
.rcv-info .ends { font-size: 15px; letter-spacing: 1px; }
.rcv-info .who { font-size: 12px; font-weight: 700; opacity: 0.9; margin-top: 2px; }
.rcv-side { right: max(56px, calc(env(safe-area-inset-right) + 56px)); top: max(10px, env(safe-area-inset-top)); text-align: center; min-width: 76px; }
.rcv-side i { display: inline-block; font-style: normal; font-size: 22px; }
.rcv-side .heart { display: inline-block; transition: transform 0.12s; }
.rcv-side .clock.low { color: #ff6b5b; }
.rcv-x { position: absolute; right: max(10px, env(safe-area-inset-right)); top: max(10px, env(safe-area-inset-top)); width: 38px; height: 38px; border-radius: 50%; background: rgba(12, 20, 28, 0.62); color: #fff; font-size: 16px; }
.rcv-tip:empty { display: none; }
.rcv-tip { left: 50%; bottom: max(18px, env(safe-area-inset-bottom)); transform: translateX(-50%); text-align: center; white-space: nowrap; }
.rcv-call { position: absolute; left: 50%; top: 28%; transform: translate(-50%, -50%); font-size: 44px; font-weight: 900; text-shadow: 0 2px 8px rgba(0,0,0,0.6); pointer-events: none; white-space: nowrap; }
.rcv-call.big { font-size: 64px; color: #ffd84a; }
.rcv-map { position: absolute; left: max(10px, env(safe-area-inset-left)); bottom: max(60px, calc(env(safe-area-inset-bottom) + 60px)); width: 92px; height: 92px; border-radius: 50%; box-shadow: 0 2px 8px rgba(0,0,0,0.4); pointer-events: none; }
`;

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
const C = {
  turf: 0x5f9a45, line: 0xf4f2ea, bale: 0xc7b183, baleSide: 0xa8916a, stand: 0x3b3f46, pole: 0xd9d6cf, flag: 0xffd23a,
  tent: 0xf3f1ec, tentTrim: 0x2a6fb5, bench: 0x8a6646, benchLeg: 0x4a4d52, board: 0x1b1f26, net: 0x1f4a2c, sock: 0xff7a1a,
  shaft: 0x2a2d33, fletch: 0xff4f6a, nock: 0x56c2ff, riser: 0x3b4a66, limb: 0x22262c,
};
const mats = new Map();
const mat = (c) => { if (!mats.has(c)) mats.set(c, new THREE.MeshLambertMaterial({ color: c })); return mats.get(c); };

// The target face: ten rings in five colours, as a canvas (drawn here).
const RING_FILL = ['#f4f4f0', '#f4f4f0', '#1e1e1e', '#1e1e1e', '#2aa7de', '#2aa7de', '#e2393a', '#e2393a', '#f6d52a', '#f6d52a'];
function drawFace(g, R) {
  for (let i = 0; i < 10; i++) {
    const r = R * (10 - i) / 10;
    g.beginPath(); g.arc(R, R, r, 0, Math.PI * 2);
    g.fillStyle = RING_FILL[i]; g.fill();
    g.lineWidth = Math.max(1, R / 160); g.strokeStyle = i === 2 || i === 3 ? '#f4f4f0' : '#1e1e1e'; g.stroke();
  }
  g.beginPath(); g.arc(R, R, R / 20, 0, Math.PI * 2); g.lineWidth = Math.max(1, R / 220); g.strokeStyle = '#1e1e1e'; g.stroke(); // the X
  g.beginPath(); g.moveTo(R - R / 60, R); g.lineTo(R + R / 60, R); g.moveTo(R, R - R / 60); g.lineTo(R, R + R / 60); g.stroke();
}
function faceTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  drawFace(c.getContext('2d'), 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
function numberTexture(n) {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#1b1f26'; g.font = 'bold 46px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(String(n), 32, 35);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// An arrow (real size: ~75 cm, carbon, bright fletching).
let arrowGeo = null;
function arrowMesh() {
  if (!arrowGeo) {
    const shaft = new THREE.CylinderGeometry(0.0045, 0.0045, 0.74, 5); shaft.rotateX(Math.PI / 2);
    const vanes = new THREE.BoxGeometry(0.03, 0.03, 0.06); vanes.translate(0, 0, 0.31);
    arrowGeo = { shaft, vanes };
  }
  const a = new THREE.Group();
  a.add(new THREE.Mesh(arrowGeo.shaft, mat(C.shaft)));
  a.add(new THREE.Mesh(arrowGeo.vanes, mat(C.fletch)));
  return a;
}
// A recurve bow held upright in the left hand: riser, limbs, string, a long
// stabilizer pointing at the target.
function bowMesh() {
  const g = new THREE.Group();
  const riser = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.6, 0.05), mat(C.riser));
  g.add(riser);
  for (const s of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 8; i++) { const v = i / 8; pts.push(new THREE.Vector3(0, s * (0.28 + v * 0.42), 0.05 * v * v - 0.06 * Math.pow(v, 6))); }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.012, 4), mat(C.limb)));
  }
  const str = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 1.36, 3), mat(0xeeeeee));
  str.position.z = 0.1;
  g.add(str);
  const stab = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.7, 4), mat(C.limb));
  stab.rotation.x = Math.PI / 2; stab.position.set(0, -0.08, -0.36);
  g.add(stab);
  return g;
}
// In someone's hand, their size on the street.
function handBow(ch) {
  const bow = bowMesh();
  bow.position.set(-0.3, 1.0, 0.35).multiplyScalar(PEOPLE_K);
  bow.scale.setScalar(PEOPLE_K);
  ch.root.add(bow);
  return bow;
}

function buildField(root) {
  const box = (w, h, d, x, y, z, c, parent = root) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c));
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  // The turf, a shade darker than the park's lawn, and its white lines.
  const L = FIELD.z1 - FIELD.z0;
  box(FIELD.x1 - FIELD.x0, 0.03, L, (FIELD.x0 + FIELD.x1) / 2, 0.015, (FIELD.z0 + FIELD.z1) / 2, C.turf);
  box(FIELD.x1 - FIELD.x0 - 0.6, 0.04, 0.08, (FIELD.x0 + FIELD.x1) / 2, 0.03, 0, C.line); // the shooting line
  for (let x = FIELD.x0 + 0.5; x < FIELD.x1 - 0.5; x += 0.9) box(0.45, 0.04, 0.05, x + 0.22, 0.03, WAIT_Z, C.line); // the waiting line, dashed
  for (let i = 0; i <= LANES; i++) { const x = laneX(i) - 2.5 / 2; box(0.04, 0.035, -TARGET_Z - 0.6, x, 0.025, TARGET_Z / 2 - 0.3, C.line); } // the lanes
  for (let i = 0; i < LANES; i++) box(0.3, 0.04, 0.3, laneX(i), 0.03, SPOT_Z + 0.35, C.line); // where to stand
  // The targets: a boss on its stand, leaning back, the face, the lane's
  // number on top, a wind flag above.
  const faceTex = faceTexture(), faceGeo = new THREE.CircleGeometry(FACE_R, 48);
  const faceMat = new THREE.MeshLambertMaterial({ map: faceTex });
  const flags = [], faces = [];
  for (let i = 0; i < LANES; i++) {
    const T = new THREE.Group();
    T.position.set(laneX(i), BALE.foot, TARGET_Z);
    T.rotation.x = -BALE.lean;
    root.add(T);
    box(BALE.w, BALE.h, BALE.d, 0, BALE.h / 2, -BALE.d / 2, C.bale, T);
    box(BALE.w + 0.02, 0.04, BALE.d, 0, BALE.h * 0.33, -BALE.d / 2 - 0.012, C.baleSide, T); // its straps, behind the face
    box(BALE.w + 0.02, 0.04, BALE.d, 0, BALE.h * 0.67, -BALE.d / 2 - 0.012, C.baleSide, T);
    const face = new THREE.Mesh(faceGeo, faceMat);
    face.position.set(0, BALE.h / 2, 0.004);
    T.add(face);
    faces.push(T);
    const num = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.28), new THREE.MeshBasicMaterial({ map: numberTexture(i + 1) }));
    num.position.set(0, BALE.h + 0.16, 0.0);
    T.add(num);
    box(0.03, 0.3, 0.03, 0.42, BALE.h + 0.15, -0.05, C.stand, T);
    // the stand: two front legs, one behind
    for (const s of [-1, 1]) box(0.05, BALE.foot + 0.1, 0.05, laneX(i) + s * 0.55, (BALE.foot + 0.1) / 2, TARGET_Z + 0.02, C.stand);
    const back = box(0.05, 1.9, 0.05, laneX(i), 0.9, TARGET_Z - 0.62, C.stand);
    back.rotation.x = 0.36;
    // the flag on a pole above the boss
    const pole = box(0.02, 0.9, 0.02, laneX(i) + 0.62, 2.35, TARGET_Z - 0.45, C.pole);
    pole.userData.keep = true;
    const pivot = new THREE.Group();
    pivot.position.set(laneX(i) + 0.62, 2.74, TARGET_Z - 0.45);
    root.add(pivot);
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.2), new THREE.MeshLambertMaterial({ color: C.flag, side: THREE.DoubleSide }));
    cloth.position.x = 0.16;
    pivot.add(cloth);
    flags.push(pivot);
  }
  // The net behind the targets.
  for (const x of [-NET.w / 2, 0, NET.w / 2]) box(0.08, NET.h, 0.08, x, NET.h / 2, NET.z, C.stand);
  const net = new THREE.Mesh(new THREE.PlaneGeometry(NET.w, NET.h - 0.2), new THREE.MeshLambertMaterial({ color: C.net, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
  net.position.set(0, NET.h / 2 + 0.1, NET.z);
  root.add(net);
  // The archers' tent behind the line: four poles, a white roof, a blue trim.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.06, TENT.h, 0.06, TENT.x + sx * (TENT.w / 2 - 0.1), TENT.h / 2, TENT.z + sz * (TENT.d / 2 - 0.1), C.benchLeg);
  box(TENT.w + 0.3, 0.08, TENT.d + 0.3, TENT.x, TENT.h + 0.04, TENT.z, C.tent);
  box(TENT.w + 0.32, 0.22, 0.04, TENT.x, TENT.h - 0.06, TENT.z - TENT.d / 2 - 0.16, C.tentTrim);
  const roof = new THREE.Mesh(new THREE.ConeGeometry((TENT.w + 0.3) * 0.72, 0.7, 4), mat(C.tent));
  roof.rotation.y = Math.PI / 4; roof.scale.z = (TENT.d + 0.3) / (TENT.w + 0.3);
  roof.position.set(TENT.x, TENT.h + 0.43, TENT.z);
  root.add(roof);
  box(2.2, 0.05, 0.6, TENT.x - 1.2, 0.74, TENT.z + 0.5, C.tent); // a table for bows
  for (const sx of [-1, 1]) box(0.05, 0.72, 0.5, TENT.x - 1.2 + sx * 1, 0.36, TENT.z + 0.5, C.benchLeg);
  // Benches for watching.
  for (const [x, z] of BENCHES) {
    box(1.8, 0.06, 0.4, x, 0.45, z, C.bench);
    box(1.8, 0.35, 0.05, x, 0.68, z + 0.2, C.bench);
    for (const s of [-1, 1]) box(0.06, 0.45, 0.36, x + s * 0.8, 0.22, z, C.benchLeg);
  }
  // Windsocks.
  const socks = SOCKS.map(([x, z]) => {
    box(0.05, 3.2, 0.05, x, 1.6, z, C.pole);
    const pivot = new THREE.Group();
    pivot.position.set(x, 3.1, z);
    root.add(pivot);
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.18, 0.9, 8, 1, true), new THREE.MeshLambertMaterial({ color: C.sock, side: THREE.DoubleSide }));
    cone.rotation.z = Math.PI / 2; cone.position.x = 0.45;
    pivot.add(cone);
    return pivot;
  });
  // The score board on its legs, turned to the line.
  const B = new THREE.Group();
  B.position.set(BOARD.x, 0, BOARD.z);
  B.rotation.y = BOARD.ry;
  root.add(B);
  for (const s of [-1, 1]) box(0.12, BOARD.up, 0.12, s * (BOARD.w / 2 - 0.3), BOARD.up / 2, 0, C.stand, B);
  box(BOARD.w + 0.16, BOARD.h + 0.16, 0.2, 0, BOARD.up + BOARD.h / 2, -0.06, C.board, B);
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 284;
  const boardTex = new THREE.CanvasTexture(canvas);
  boardTex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(BOARD.w, BOARD.h), new THREE.MeshBasicMaterial({ map: boardTex }));
  screen.position.set(0, BOARD.up + BOARD.h / 2, 0.045);
  B.add(screen);
  mergeStatic(root, [...flags, ...socks, B]);
  return { flags, socks, faces, board: { canvas, tex: boardTex } };
}

// game: { scene, spot (landmark: x, z, ry), camera, me, wallet, sfx, toast,
//   mode(), collision, cloud(), send(m), myId(), nameOf(id), peopleNear(x, z, r), makeNpc, hud }.
export function createRecurveField(game) {
  if (!document.getElementById('rcv-css')) {
    const s = el('style');
    s.id = 'rcv-css';
    s.textContent = STYLE;
    document.head.append(s);
  }
  const S = game.spot;
  const root = new THREE.Group();
  root.name = 'archery-field';
  root.position.set(S.x, 0.03 * (1 - PEOPLE_K), S.z); // (its ground stays as high over the lawn)
  root.rotation.y = S.ry || 0;
  root.scale.setScalar(PEOPLE_K); // (laid out for today's person, as the people on it)
  game.scene.add(root);
  const field = buildField(root);
  const cos = Math.cos(S.ry || 0), sin = Math.sin(S.ry || 0);
  const W = (x, z) => [S.x + (x * cos + z * sin) * PEOPLE_K, S.z + (z * cos - x * sin) * PEOPLE_K]; // field metres → world
  { // the targets, the net, the board and the tent's table: not walked through
    const blk = (x0, z0, x1, z1) => ({ p: [W(x0, z0), W(x1, z0), W(x1, z1), W(x0, z1)] });
    game.collision?.add?.([
      blk(laneX(0) - 0.8, TARGET_Z - 0.9, laneX(LANES - 1) + 0.8, TARGET_Z + 0.25),
      blk(-NET.w / 2, NET.z - 0.15, NET.w / 2, NET.z + 0.15),
      blk(BOARD.x - 1.2, BOARD.z - 0.6, BOARD.x + 1.2, BOARD.z + 0.6),
      blk(TENT.x - 2.4, TENT.z + 0.15, TENT.x, TENT.z + 0.85),
    ]);
  }
  const send = (m) => { try { game.send?.(m); } catch { /* offline */ } };
  const sfx = () => game.sfx;
  const myId = () => (typeof game.myId === 'function' ? game.myId() : game.myId);

  // ---- The panel (desk, results, invitations) and the HUD ----
  const hudRoot = game.hud || document.getElementById('hud') || document.body;
  const panel = el('div', 'sheet rcv-panel');
  panel.hidden = true;
  const hud = el('div', 'rcv-hud');
  hud.hidden = true;
  hudRoot.append(panel, hud);
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  const shape = (tag, attrs) => { const p = document.createElementNS(svgNS, tag); for (const [k, v] of Object.entries(attrs)) p.setAttribute(k, v); svg.append(p); return p; };
  const limbs = shape('path', { stroke: '#22262c', 'stroke-width': 10, fill: 'none', 'stroke-linecap': 'round' });
  const riser = shape('path', { stroke: '#2c3950', 'stroke-width': 1, fill: '#3b4a66' });
  const string = shape('path', { stroke: 'rgba(240,240,240,0.55)', 'stroke-width': 2, fill: 'none' });
  const bar = shape('path', { stroke: '#1b1f26', 'stroke-width': 4, fill: 'none', 'stroke-linecap': 'round' });
  const pinRing = shape('circle', { r: 11, stroke: '#7dff7a', 'stroke-width': 2.5, fill: 'none' });
  const pinDot = shape('circle', { r: 2.2, fill: '#7dff7a' });
  hud.append(svg);
  const info = el('div', 'rcv-box rcv-info');
  const side = el('div', 'rcv-box rcv-side');
  const tip = el('div', 'rcv-box rcv-tip');
  const call = el('div', 'rcv-call');
  call.hidden = true;
  const mapC = el('canvas', 'rcv-map');
  mapC.width = mapC.height = 184;
  const xBtn = el('button', 'rcv-x', '✕');
  xBtn.setAttribute('aria-label', t('recurve.leave'));
  hud.append(info, side, tip, call, mapC, xBtn);

  let ses = null; // my session: { mode, lane, seed, winds, k, end, ends: [[sc…]…], match, me, opp, turnT, waitT }
  let shot = null; // { phase: 'rest'|'draw'|'full'|'flying'|'wait', pull, aim: {x,y}, held, y0, ax, ay, last }
  let flight = null; // my arrow: { res, t, arrow, lane, doneAt }
  let stuck = []; // arrows in my target this end
  let fov0 = null, clock = 0, callUntil = 0, camPos = null, bpm = 72, beatAt = 0, near = false;
  const stats = { best6: null, best12: null, wins: 0 };
  let week = null; // the week's best ranking rounds, from the server
  const archers = new Map(); // id → { name, lane, mode, arrows: [sc…], pts, at, ch, bow }
  const flights = []; // arrows in the air that aren't mine: { res, t, arrow, lane, onDone }
  const stray = []; // theirs, left in the targets a while
  const board = new Map(); // lane → { name, arrows: [labels], total, pts }
  let invite = null; // { to, lane, at } my invitation out
  let offer = null; // { from, name, lane, at } someone's invitation to me

  function frame(title) {
    const x = el('button', 'sheet-x', '✕');
    x.setAttribute('aria-label', t('recurve.close'));
    x.onclick = () => { panel.hidden = true; };
    panel.replaceChildren(x, el('h3', null, title));
    panel.hidden = false;
    panel.scrollTop = 0;
  }
  const button = (cls, text, fn) => { const b = el('button', cls, text); b.onclick = fn; return b; };
  function statsLine() {
    if (stats.best6 == null && stats.best12 == null && !stats.wins) return t('recurve.firstTime');
    return t('recurve.stats', { p: stats.best6 ?? '-', r: stats.best12 ?? '-', w: stats.wins || 0 });
  }
  function openDesk(lane) {
    frame('🎯 ' + t('recurve.title'));
    panel.append(el('p', 'order-hint', t('recurve.intro')));
    panel.append(el('p', 'order-hint', t('recurve.how')));
    panel.append(el('p', 'order-hint', statsLine()));
    panel.append(button('primary big', '🎯 ' + t('recurve.practice', { n: won(FEES.p) }), () => pay('p', lane)));
    panel.append(button('chip big', '🏅 ' + t('recurve.ranking', { n: won(FEES.r) }), () => pay('r', lane)));
    panel.append(el('div', 'rcv-sub', '⚔️ ' + t('recurve.vsNpc', { n: won(FEES.n) })));
    const row = el('div', 'rcv-row');
    for (const lv of ['club', 'pro', 'ace']) row.append(button('chip', t('recurve.npc.' + lv), () => pay('n' + lv, lane)));
    panel.append(row);
    // Someone at the field: a match with them, free.
    const people = (game.peopleNear?.(S.x, S.z, 30) || []).filter((q) => !archers.has(q.id));
    panel.append(el('div', 'rcv-sub', '🤝 ' + t('recurve.vsFriend')));
    if (!people.length) panel.append(el('p', 'order-hint', t('recurve.nobody')));
    else {
      const r2 = el('div', 'rcv-row');
      for (const q of people.slice(0, 6)) r2.append(button('chip', '⚔️ ' + q.name, () => askMatch(q, lane)));
      panel.append(r2);
    }
    // The week's best ranking rounds.
    panel.append(el('div', 'rcv-sub', '🏆 ' + t('recurve.week')));
    const ol = el('ol');
    if (week?.length) for (const w of week) ol.append(el('li', null, `${w.name} · ${w.score} (X ${w.xs})`));
    else ol.append(el('li', null, t('recurve.weekNone')));
    panel.append(ol);
    loadWeek(ol);
  }
  function pay(mode, lane, then) {
    const fee = FEES[mode[0]];
    const w = game.wallet;
    const go = () => { panel.hidden = true; (then || start)(mode, lane); };
    if (!fee) { go(); return; }
    if (!w) return;
    if (w.coins < fee) { game.toast(t('recurve.poor', { n: won(fee) })); return; }
    w.confirm(fee, NOTE, () => { if (w.spend(fee, NOTE, { ask: false })) go(); });
  }

  // ---- Matches with people ----
  function askMatch(q, lane) {
    invite = { to: q.id, name: q.name, lane, at: clock };
    send(rcvMsg.invite(q.id, lane));
    panel.hidden = true;
    game.toast(t('recurve.asked', { name: q.name }));
  }
  function showOffer() {
    if (!offer || ses) return;
    frame('⚔️ ' + t('recurve.offerTitle'));
    panel.append(el('p', 'order-hint', t('recurve.offer', { name: offer.name })));
    const o = offer;
    panel.append(button('primary big', t('recurve.accept'), () => {
      if (offer !== o) return;
      offer = null;
      const seed = (Date.now() % 2147483647) | 0;
      send(rcvMsg.yes(o.from, seed));
      start('f', partner(o.lane), { seed, idx: 1, opp: { kind: 'peer', id: o.from, name: o.name, lane: o.lane } });
    }));
    panel.append(button('chip big', t('recurve.decline'), () => { send(rcvMsg.no(o.from)); offer = null; panel.hidden = true; }));
  }

  // ---- A session ----
  function start(mode, lane, opts = {}) {
    const seed = opts.seed ?? ((Date.now() % 2147483647) | 0);
    const kind = mode[0];
    ses = { mode, kind, lane, seed, winds: winds(seed, 60), k: 0, ends: [[]], match: null, me: 0, opp: null, turnT: 0, waitT: 0, queue: [], pressure: 0 };
    if (kind === 'n' || kind === 'f') {
      ses.match = newMatch();
      ses.me = opts.idx ?? 0;
      ses.opp = opts.opp || { kind: 'npc', level: mode.slice(1), name: t('recurve.npc.' + mode.slice(1)), lane: partner(lane) };
      if (ses.opp.kind === 'npc') ses.opp.npc = makeOpponent(ses.opp);
    }
    clearStuck();
    const me = game.me?.root;
    const [x, z] = W(laneX(lane), SPOT_Z);
    if (me) { me.position.x = x; me.position.z = z; me.rotation.y = (S.ry || 0) + Math.PI; me.visible = false; }
    fov0 ??= game.camera.fov;
    document.body.classList.add('in-recurve');
    hud.hidden = false;
    panel.hidden = true;
    send(rcvMsg.begin(lane, mode, seed));
    boardRow(lane, { name: game.myName?.() || t('recurve.me'), arrows: [], total: 0, pts: ses.match ? [0, 0] : null });
    if (ses.opp) boardRow(ses.opp.lane, { name: ses.opp.name, arrows: [], total: 0, pts: [0, 0] });
    nextTurn();
  }
  const myTurn = () => !ses.match || whoShoots(ses.match) === ses.me;
  function nextTurn() {
    flight = null;
    if (!ses) return;
    if (ses.match && ses.match.winner != null) { finish(); return; }
    if (myTurn()) {
      shot = { phase: 'rest', pull: 0, aim: { x: 0, y: AIM0 }, held: 0, last: [] };
      ses.turnT = TURN_S;
    } else {
      shot = { phase: 'wait' };
      ses.waitT = ses.opp.kind === 'npc' ? 3 + Math.random() * 3 : PEER_WAIT;
    }
    pressureNow();
    showInfo();
  }
  const windNow = () => ses.winds[Math.min(ses.k, ses.winds.length - 1)];
  function pressureNow() {
    let p = 0;
    const m = ses.match;
    if (m) {
      const last = m.cur[0].length + m.cur[1].length >= SET_ARROWS * 2 - 2;
      if (m.shootOff) p = 32;
      else if (Math.max(...m.pts) >= 4 && last) p = 20;
      else if (Math.max(...m.pts) >= 4 || last) p = 10;
    } else if (ses.kind === 'r' && ses.ends.length === ENDS.r && ses.ends.at(-1).length >= END_ARROWS - 2) p = 10;
    ses.pressure = p;
  }
  function finish(early = false) {
    const s = ses;
    if (!s) return;
    send(rcvMsg.end(s.lane));
    if (s.opp?.npc) { s.opp.npc.ch.root.removeFromParent(); s.opp.npc.tag.remove(); }
    board.delete(s.lane);
    if (s.opp) board.delete(s.opp.lane);
    drawBoard();
    ses = null; shot = null; flight = null;
    hud.hidden = true;
    document.body.classList.remove('in-recurve');
    if (game.me?.root) game.me.root.visible = true;
    if (fov0 != null) { game.camera.fov = fov0; game.camera.updateProjectionMatrix(); }
    fov0 = null;
    if (early) { clearStuck(); return; }
    const all = s.ends.flat();
    const total = all.reduce((n, q) => n + q.s, 0), xs = all.filter((q) => q.x).length;
    let title, big;
    if (s.match) {
      const iWon = s.match.winner === s.me;
      title = iWon ? t('recurve.won') : t('recurve.lost');
      big = `${s.match.pts[s.me]} : ${s.match.pts[1 - s.me]}`;
      report(s.kind, s.match.pts[s.me], xs, iWon, s.kind === 'n' ? s.opp.level : null);
      xpPlay('recurve_match');
    } else {
      title = t('recurve.done');
      big = t('recurve.total', { n: total, of: all.length * 10 });
      report(s.kind, total, xs, null, null);
      xpPlay('recurve');
    }
    frame('🎯 ' + title);
    panel.append(el('div', 'rcv-score', big));
    if (s.match) {
      for (const [i, st] of s.match.sets.entries()) panel.append(el('div', 'rcv-ends', `${t('recurve.set', { n: i + 1 })}  ${st.arrows[s.me].map(label).join(' ')} (${st.tot[s.me]}) · ${st.arrows[1 - s.me].map(label).join(' ')} (${st.tot[1 - s.me]})`));
    } else {
      for (const [i, e] of s.ends.entries()) panel.append(el('div', 'rcv-ends', `${t('recurve.end', { n: i + 1 })}  ${e.map(label).join(' ')} = ${e.reduce((n, q) => n + q.s, 0)}`));
    }
    panel.append(el('p', 'order-hint', t('recurve.xs', { n: xs })));
    const line = el('p', 'order-hint', statsLine());
    panel.append(line);
    report.line = line;
    if (s.kind !== 'f') panel.append(button('primary big', t('recurve.again', { n: won(FEES[s.kind]) }), () => pay(s.mode, s.lane)));
    panel.append(button('chip big', t('recurve.close'), () => { panel.hidden = true; clearStuck(); }));
  }
  xBtn.onclick = () => finish(true);
  // The server keeps the record (157_recurve.sql): back my bests and wins.
  function report(kind, n, xs, iWon, level) {
    const c = game.cloud?.();
    const apply = (d) => { stats.best6 = d.best6 ?? stats.best6; stats.best12 = d.best12 ?? stats.best12; stats.wins = d.wins ?? stats.wins; if (report.line) report.line.textContent = statsLine(); };
    if (!c?.rpc) {
      if (kind === 'p') stats.best6 = Math.max(stats.best6 ?? 0, n);
      if (kind === 'r') stats.best12 = Math.max(stats.best12 ?? 0, n);
      if (iWon) stats.wins++;
      return;
    }
    Promise.resolve(c.rpc('recurve_score', { p_mode: kind, p_score: n, p_xs: xs, p_won: iWon, p_level: level })).then((res) => {
      if (res && !res.error && res.data) { apply(res.data); week = null; }
    }).catch(() => {});
  }
  function loadStats() {
    const c = game.cloud?.();
    if (!c?.rpc) return;
    Promise.resolve(c.rpc('recurve_stats')).then((res) => { if (res && !res.error && res.data) { stats.best6 = res.data.best6; stats.best12 = res.data.best12; stats.wins = res.data.wins || 0; } }).catch(() => {});
  }
  function loadWeek(ol) {
    const c = game.cloud?.();
    if (!c?.rpc || week) return;
    Promise.resolve(c.rpc('recurve_week')).then((res) => {
      if (!res || res.error || !Array.isArray(res.data)) return;
      week = res.data;
      if (!ol.isConnected) return;
      ol.replaceChildren(...(week.length ? week.map((w) => el('li', null, `${w.name} · ${w.score} (X ${w.xs})`)) : [el('li', null, t('recurve.weekNone'))]));
    }).catch(() => {});
  }
  function clearStuck() {
    for (const a of stuck) a.removeFromParent();
    stuck = [];
  }

  // ---- The board by the targets ----
  function boardRow(lane, row) { board.set(lane, row); drawBoard(); }
  function drawBoard() {
    const { canvas, tex } = field.board;
    const g = canvas.getContext('2d');
    g.fillStyle = '#0d1117'; g.fillRect(0, 0, 512, 284);
    g.fillStyle = '#ffd23a'; g.font = 'bold 30px sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText('MODU ARCHERY · 70 m', 18, 30);
    g.fillStyle = '#2a3140'; g.fillRect(14, 54, 484, 2);
    for (let i = 0; i < LANES; i++) {
      const y = 86 + i * 52, r = board.get(i);
      g.fillStyle = '#7fa6d9'; g.font = 'bold 26px sans-serif'; g.fillText(String(i + 1), 22, y);
      if (!r) { g.fillStyle = '#3c4656'; g.font = '22px sans-serif'; g.fillText('—', 62, y); continue; }
      g.fillStyle = '#fff'; g.font = 'bold 24px sans-serif';
      g.fillText(String(r.name).slice(0, 10), 58, y);
      g.font = 'bold 22px monospace'; g.fillStyle = '#ffd23a';
      g.fillText(r.arrows.slice(-6).join(' '), 214, y);
      g.textAlign = 'right'; g.fillStyle = '#fff'; g.font = 'bold 28px sans-serif';
      g.fillText(r.pts ? `${r.pts[0]}` : String(r.total), 494, y);
      g.textAlign = 'left';
    }
    tex.needsUpdate = true;
  }
  drawBoard();

  // ---- HUD text ----
  function showInfo() {
    if (!ses) return;
    const s = ses, m = s.match;
    const kids = [];
    if (m) {
      kids.push(el('div', 'big', `${t('recurve.me')} ${m.pts[s.me]} : ${m.pts[1 - s.me]} ${s.opp.name}`));
      const setNo = m.sets.length + 1;
      kids.push(el('div', null, m.shootOff ? t('recurve.shootOff') : t('recurve.set', { n: setNo })));
      kids.push(el('div', 'ends', `${t('recurve.me')}: ${m.cur[s.me].map(label).join(' ') || '·'} (${setSum(m.cur[s.me])})`));
      kids.push(el('div', 'ends', `${s.opp.name}: ${m.cur[1 - s.me].map(label).join(' ') || '·'} (${setSum(m.cur[1 - s.me])})`));
    } else {
      const e = s.ends.at(-1), all = s.ends.flat();
      const n = all.length, of = ENDS[s.kind] * END_ARROWS;
      kids.push(el('div', 'big', t('recurve.arrow', { n: Math.min(n + 1, of), of })));
      kids.push(el('div', 'ends', e.map(label).join(' ') || '·'));
      kids.push(el('div', null, t('recurve.total', { n: all.reduce((a, q) => a + q.s, 0), of: of * 10 })));
    }
    for (const a of archers.values()) if (!ses.opp || a.lane !== ses.opp.lane) kids.push(el('div', 'who', `${a.lane + 1}. ${a.name} ${a.arrows.slice(-3).map(label).join(' ')}`));
    info.replaceChildren(...kids);
    drawSide();
    const ph = shot?.phase;
    tip.textContent = ph === 'wait' ? t('recurve.tip.wait', { name: s.opp?.name || '' }) : ph === 'full' || ph === 'draw' || ph === 'rest' ? t('recurve.tip.' + ph) : '';
    drawMap();
  }
  let sideKey = '';
  function drawSide() {
    if (!ses) return;
    const w = windNow();
    const a = Math.abs(w);
    const clockTxt = ses.match && myTurn() && shot && shot.phase !== 'flying' ? Math.ceil(ses.turnT) : null;
    const key = `${w}|${Math.round(bpm)}|${clockTxt}`;
    if (key === sideKey) return;
    sideKey = key;
    const arrow = el('i', null, a < 0.4 ? '·' : w > 0 ? '➡' : '⬅');
    const heart = el('span', 'heart', '❤️');
    side.replaceChildren(el('div', null, '🚩 ' + t('recurve.wind')), arrow, el('div', null, `${a.toFixed(1)} m/s`), el('div', null, ''), el('div', null, ''));
    side.children[3].append(heart, ` ${Math.round(bpm)}`);
    if (clockTxt != null) { const c = el('div', 'clock' + (clockTxt <= 5 ? ' low' : ''), `⏱ ${clockTxt}`); side.children[4].replaceWith(c); }
    side.heart = heart;
  }
  // The little target in the corner: this end's (or set's) arrows.
  function drawMap() {
    const g = mapC.getContext('2d');
    g.clearRect(0, 0, 184, 184);
    drawFace(g, 92);
    if (!ses) return;
    const dots = [];
    if (ses.match) { for (const q of ses.match.cur[ses.me]) dots.push([q, '#16c26b']); for (const q of ses.match.cur[1 - ses.me]) dots.push([q, '#ff4fd8']); } else for (const q of ses.ends.at(-1)) dots.push([q, '#16c26b']);
    for (const [q, c] of dots) {
      if (!q.at) continue;
      const x = 92 + (q.at.x / FACE_R) * 92, y = 92 - (q.at.y / FACE_R) * 92;
      g.beginPath(); g.arc(Math.max(4, Math.min(180, x)), Math.max(4, Math.min(180, y)), 6, 0, Math.PI * 2);
      g.fillStyle = c; g.fill(); g.lineWidth = 2; g.strokeStyle = '#000'; g.stroke();
    }
  }
  function say(text, big = false, ms = 1400) {
    call.textContent = text;
    call.className = 'rcv-call' + (big ? ' big' : '');
    call.hidden = false;
    callUntil = clock + ms / 1000;
  }

  // ---- Drawing, aiming and loosing ----
  const H = () => innerHeight;
  const D = -TARGET_Z; // game metres from your eye to the face
  const mPerPx = (fov) => (2 * Math.tan((fov * Math.PI) / 360) * D) / H(); // face metres per screen pixel
  hud.addEventListener('pointerdown', (e) => {
    if (e.target === xBtn || !shot || flight || shot.phase !== 'rest') return;
    hud.setPointerCapture?.(e.pointerId);
    shot.phase = 'draw'; shot.y0 = e.clientY; shot.pull = 0; shot.last = [[performance.now(), e.clientX, e.clientY]];
    showInfo();
  });
  hud.addEventListener('pointermove', (e) => {
    if (!shot || flight) return;
    shot.last?.push([performance.now(), e.clientX, e.clientY]);
    if (shot.last?.length > 12) shot.last.shift();
    if (shot.phase === 'draw') {
      shot.pull = Math.max(0, Math.min(1, (e.clientY - shot.y0) / (PULL * H())));
      if (shot.pull >= 1) { // the anchor: the clicker clicks
        shot.phase = 'full'; shot.held = 0; shot.ax = e.clientX; shot.ay = e.clientY; shot.aim0 = { ...shot.aim };
        sfx()?.tock?.(0.5, 1400);
        showInfo();
      }
    } else if (shot.phase === 'full') {
      const k = mPerPx(FOV_AIM) * GAIN;
      shot.aim.x = shot.aim0.x + (e.clientX - shot.ax) * k;
      shot.aim.y = shot.aim0.y - (e.clientY - shot.ay) * k;
    }
  });
  const letGo = () => {
    if (!shot || flight) return;
    if (shot.phase === 'draw') { shot.phase = 'rest'; shot.pull = 0; game.toast(t('recurve.notFull')); showInfo(); return; }
    if (shot.phase !== 'full') return;
    const now = performance.now(), L = shot.last.filter((q) => now - q[0] < 120);
    let v = 0;
    if (L.length > 1) { const a = L[0], b = L[L.length - 1]; v = Math.hypot(b[1] - a[1], b[2] - a[2]) / Math.max(16, b[0] - a[0]); }
    loose(Math.min(1, v / 1.2));
  };
  hud.addEventListener('pointerup', letGo);
  hud.addEventListener('pointercancel', () => { if (shot && !flight && shot.phase !== 'wait') { shot.phase = 'rest'; shot.pull = 0; showInfo(); } });

  // Where the pin is on the face right now (m from the gold): your aim plus the wobble.
  function pinNow() {
    const w = shot.phase === 'full' ? sway(shot.held, bpm, ses.k * 1.7 + ses.seed % 7) : { yaw: 0, pitch: 0 };
    return { x: shot.aim.x + w.yaw * RANGE, y: shot.aim.y + w.pitch * RANGE };
  }
  function loose(jerk) {
    const p = pinNow(), kick = releaseKick(jerk);
    const aim = { ax: p.x + kick.yaw * RANGE, ay: p.y + kick.pitch * RANGE, draw: drawAfter(shot.held), wind: windNow() };
    // (rounded as the message is, so every screen flies exactly this)
    const q = parseRcv(rcvMsg.shot(ses.lane, aim));
    send(rcvMsg.shot(ses.lane, aim));
    const s = sfx();
    if (s?._ctx?.()) { s._tone(220, 0, 0.12, 0.12, 'sawtooth', 110); s._hiss(0.01, 0.35, 0.04, 3200, 1200); } // the string, the arrow off
    shot.phase = 'flying';
    const res = shoot(q);
    const arrow = arrowMesh();
    root.add(arrow);
    flight = { res, t: 0, arrow, lane: ses.lane };
    tip.textContent = '';
  }
  function timeUp() { // an arrow not shot in time: M
    send(rcvMsg.miss(ses.lane));
    say(t('recurve.timeUp'));
    scored(ses.me, { s: 0, x: false, r: Infinity, at: null }, ses.lane);
    setTimeout(() => { if (ses) nextTurn(); }, 1200);
    shot = { phase: 'watch' };
  }
  // A point of the flight (real metres) on the field (its own game metres).
  function toLocal([x, y, z], lane) { return new THREE.Vector3(laneX(lane) + x, y + (EYE_G - 1.45) * (1 - Math.min(1, z / RANGE)), -z * SCALE); }
  // Where an arrow ends in the face (the face leans back).
  function onFace(at, lane) {
    const up = BALE.h / 2 + at.y;
    return new THREE.Vector3(laneX(lane) + at.x, BALE.foot + up * Math.cos(BALE.lean), TARGET_Z - up * Math.sin(BALE.lean) + 0.02);
  }
  function pathAt(f, T) {
    const P = f.res.path, n = P.length - 1, u = Math.min(1, T / f.res.t) * n, i = Math.min(n - 1, Math.floor(u));
    const a = toLocal(P[i], f.lane), b = toLocal(P[i + 1], f.lane);
    return { p: a.clone().lerp(b, u - i), d: b.clone().sub(a).normalize() };
  }
  function placeArrow(f) {
    const { p, d } = pathAt(f, f.t);
    if (f.t >= f.res.t && f.res.at && Math.abs(f.res.at.x) < BALE.w / 2 + 0.05 && Math.abs(f.res.at.y) < BALE.h / 2 + 0.05) p.copy(onFace(f.res.at, f.lane)); // (in the boss)
    f.arrow.position.copy(p);
    f.arrow.lookAt(root.localToWorld(p.clone().sub(d)));
    f.arrow.position.addScaledVector(d, f.t >= f.res.t ? -0.3 : 0); // (stuck: most of it shows)
  }
  // Someone's arrow scored (mine, my opponent's): the session moves on.
  function scored(who, sc, lane) {
    const s = ses;
    if (!s) return;
    const row = board.get(lane);
    if (row) { row.arrows.push(label(sc)); row.total += sc.s; }
    s.k++;
    if (s.match) {
      const before = s.match.sets.length;
      matchShot(s.match, who, sc);
      if (s.match.sets.length > before) { // a set is over
        const st = s.match.sets.at(-1);
        const mine = s.match.pts[s.me], theirs = s.match.pts[1 - s.me];
        say(t('recurve.setOver', { a: mine, b: theirs }), true, 2000);
        if (board.get(s.lane)) board.get(s.lane).pts = [mine, theirs];
        if (board.get(s.opp.lane)) board.get(s.opp.lane).pts = [theirs, mine];
        if (s.me === 0) send(rcvMsg.points(s.lane, mine, theirs));
        if (st) for (const a of stuck) a.removeFromParent();
        stuck = [];
      }
    } else {
      s.ends.at(-1).push(sc);
    }
    drawBoard();
    showInfo();
  }
  function myLanded() {
    const sc = flight.res.sc;
    stuck.push(flight.arrow);
    const tag = label(sc);
    if (sc.s >= 10) { say(tag === 'X' ? 'X!' : '10!', true); cheer(); } else say(sc.s ? String(sc.s) : 'M');
    sfx()?.tock?.(sc.s ? 0.9 : 0.3, sc.s ? 300 : 520);
    scored(ses.me, { ...sc, at: flight.res.at }, ses.lane);
    flight.doneAt = clock;
  }
  function cheer() {
    const s = sfx();
    if (!s?._ctx?.()) return;
    for (let i = 0; i < 7; i++) s._hiss(0.15 + i * 0.09, 0.12, 0.05, 2400 + (i % 3) * 600, 800);
  }

  // ---- The others' arrows, the opponent, the field's archers ----
  function flyOther(lane, aim, onDone) {
    const arrow = arrowMesh();
    root.add(arrow);
    const res = shoot(aim);
    flights.push({ res, t: 0, arrow, lane, onDone });
    return res;
  }
  function stepFlights(dt) {
    for (let i = flights.length - 1; i >= 0; i--) {
      const f = flights[i];
      f.t = Math.min(f.res.t, f.t + dt);
      placeArrow(f);
      if (f.t < f.res.t) continue;
      flights.splice(i, 1);
      if (near) sfx()?.tock?.(0.3, 300);
      stray.push({ arrow: f.arrow, at: clock });
      if (stray.length > 24) stray.shift().arrow.removeFromParent();
      f.onDone?.(f.res);
    }
    while (stray.length && clock - stray[0].at > 50) stray.shift().arrow.removeFromParent();
  }
  // The opponent (theirs or an NPC's) shot: fly it, then score it.
  function oppShot(aim) {
    const s = ses;
    flyOther(s.opp.lane, aim, (res) => {
      if (ses !== s) return;
      const sc = { ...res.sc, at: res.at };
      say(`${s.opp.name}: ${label(sc)}`, false, 1300);
      scored(1 - s.me, sc, s.opp.lane);
      setTimeout(() => { if (ses === s) nextTurn(); }, 1500);
    });
    shot = { phase: 'watch' };
  }
  function makeOpponent(opp) {
    if (!game.makeNpc) return null;
    const o = game.makeNpc(opp.name, NPC_LOOKS[LEVEL_LOOK[opp.level] ?? 0]);
    o.tag.style.display = 'none';
    game.scene.add(o.ch.root);
    handBow(o.ch);
    const [x, z] = W(laneX(opp.lane), SPOT_Z);
    o.ch.root.position.set(x, 0, z);
    o.ch.root.rotation.y = (S.ry || 0) + Math.PI;
    return o;
  }
  function heard(id, m, name, ch) {
    const me = myId();
    if (m.k === 'i') { if (m.to === me && !ses && near) { offer = { from: id, name: name || '?', lane: m.lane, at: clock }; showOffer(); } return; }
    if (m.k === 'y') {
      if (m.to !== me || !invite || invite.to !== id || ses) return;
      const inv = invite; invite = null;
      start('f', inv.lane, { seed: m.seed, idx: 0, opp: { kind: 'peer', id, name: name || inv.name, lane: partner(inv.lane) } });
      return;
    }
    if (m.k === 'n') { if (m.to === me && invite?.to === id) { invite = null; game.toast(t('recurve.declined', { name: name || '?' })); } return; }
    // My opponent's own arrows: into the match.
    if (ses?.opp?.kind === 'peer' && ses.opp.id === id) {
      if (m.k === 's') { ses.queue.push({ ...m }); return; }
      if (m.k === 'm') { ses.queue.push({ k: 'm' }); return; }
      if (m.k === 'e') { if (ses.match.winner == null) { game.toast(t('recurve.oppLeft', { name: ses.opp.name })); finish(true); } return; }
      if (m.k === 'b' || m.k === 'p') return;
    }
    let a = archers.get(id);
    if (m.k === 'b') {
      if (a?.bow) a.bow.removeFromParent();
      a = { name: name || '?', lane: m.lane, mode: m.mode, arrows: [], at: clock, ch, bow: null };
      archers.set(id, a);
      if (ch) { ch.setMoves?.(() => archerPose(0.4)); a.bow = handBow(ch); }
      boardRow(m.lane, { name: a.name, arrows: [], total: 0, pts: /^[nf]/.test(m.mode) ? [0, 0] : null });
      if (m.mode[0] === 'n') boardRow(partner(m.lane), { name: t('recurve.npc.' + m.mode.slice(1)), arrows: [], total: 0, pts: [0, 0] });
    } else if (m.k === 's' || m.k === 'm') {
      a ||= { name: name || '?', lane: m.lane, arrows: [], at: clock, ch, bow: null };
      archers.set(id, a);
      a.at = clock;
      const row = board.get(m.lane) || { name: a.lane === m.lane ? a.name : '?', arrows: [], total: 0, pts: null };
      board.set(m.lane, row);
      if (m.k === 'm') { row.arrows.push('M'); drawBoard(); return; }
      if (a.ch && a.lane === m.lane) { a.ch.setMoves?.(() => archerPose(1)); setTimeout(() => a.ch?.setMoves?.(() => archerPose(0.4)), 500); }
      if (near || ses) flyOther(m.lane, m, (res) => { if (m.lane === a.lane) a.arrows.push(res.sc); row.arrows.push(label(res.sc)); row.total += res.sc.s; drawBoard(); if (ses) showInfo(); });
    } else if (m.k === 'p') {
      const row = board.get(m.lane); if (row) row.pts = [m.a, m.b];
      const r2 = board.get(partner(m.lane)); if (r2) r2.pts = [m.b, m.a];
      drawBoard();
    } else if (m.k === 'e') {
      drop(id);
      board.delete(m.lane);
      if (a && a.mode?.[0] === 'n') board.delete(partner(m.lane));
      drawBoard();
    }
    if (ses) showInfo();
  }
  function drop(id) {
    const a = archers.get(id);
    if (!a) return;
    a.ch?.setMoves?.(null);
    a.bow?.removeFromParent();
    archers.delete(id);
  }

  // The field's own two archers: they shoot from free lanes (an arrow every
  // 12 to 20 s), and wait by the tent when they're needed.
  let npcs = null;
  const laneBusy = (lane) => (ses && (ses.lane === lane || ses.opp?.lane === lane)) || [...archers.values()].some((a) => clock - a.at < 60 && (a.lane === lane || (/^[nf]/.test(a.mode || '') && partner(a.lane) === lane)));
  function makeNpcs() {
    if (!game.makeNpc) return [];
    return [[LANES - 1, 'pro'], [LANES - 2, 'club']].map(([lane, lv], i) => {
      const o = game.makeNpc('🎯 ' + t('recurve.npc.' + lv), NPC_LOOKS[i]);
      o.tag.style.display = 'none';
      game.scene.add(o.ch.root);
      const bow = handBow(o.ch);
      return { o, lane, lv, bow, next: clock + 3 + i * 6, draw: -1, away: false, rest: [TENT.x + 0.8 + i * 0.9, TENT.z - 0.2] };
    });
  }
  function placeNpc(n) {
    const [x, z] = n.away ? n.rest : [laneX(n.lane), SPOT_Z];
    const [wx, wz] = W(x, z);
    n.o.ch.root.position.set(wx, 0, wz);
    n.o.ch.root.rotation.y = (S.ry || 0) + Math.PI;
  }
  function stepNpcs(dt, breeze) {
    if (!near) { if (npcs) for (const n of npcs) n.o.ch.root.visible = false; return; }
    npcs ||= makeNpcs();
    for (const n of npcs) {
      n.o.ch.root.visible = true;
      const busy = laneBusy(n.lane);
      if (busy !== n.away || !n.placed) { n.away = busy; n.draw = -1; n.o.ch.setMoves?.(null); n.bow.visible = !busy; placeNpc(n); n.placed = true; n.next = clock + 6 + Math.random() * 6; }
      n.o.ch.animate(dt, 0);
      if (n.away) continue;
      if (n.draw < 0 && clock > n.next) n.draw = 0;
      if (n.draw >= 0) {
        n.draw += dt;
        n.o.ch.setMoves?.(() => archerPose(Math.min(1, n.draw / 1.2)));
        if (n.draw > 3.2) {
          flyOther(n.lane, npcAim(n.lv, breeze));
          n.draw = -1; n.next = clock + 12 + Math.random() * 8;
          setTimeout(() => n.o.ch.setMoves?.(null), 500);
        }
      }
    }
  }
  // My NPC opponent's turn: draw, hold, loose.
  function stepOpponent(dt) {
    const s = ses, o = s.opp;
    if (o.kind === 'npc') {
      s.waitT -= dt;
      const k = Math.max(0, Math.min(1, (3.5 - s.waitT) / 1.2));
      o.npc?.ch.setMoves?.(() => archerPose(k));
      if (s.waitT <= 0) {
        const aim = npcAim(o.level, windNow());
        send(rcvMsg.shot(o.lane, aim));
        o.npc?.ch.setMoves?.(() => archerPose(0.3));
        oppShot(parseRcv(rcvMsg.shot(o.lane, aim)));
      }
      return;
    }
    // A person: their arrow (or their M) when it comes.
    const q = s.queue.shift();
    if (q) {
      if (q.k === 'm') { say(t('recurve.timeUpOther', { name: o.name })); scored(1 - s.me, { s: 0, x: false, r: Infinity, at: null }, o.lane); setTimeout(() => { if (ses === s) nextTurn(); }, 1200); shot = { phase: 'watch' }; return; }
      oppShot(q);
      return;
    }
    s.waitT -= dt;
    if (s.waitT <= 0) { game.toast(t('recurve.oppLeft', { name: o.name })); finish(true); }
  }

  // ---- Every frame ----
  function update(d, dt) {
    clock += dt;
    near = d < SHOW;
    root.visible = near || !!ses;
    if (offer && clock - offer.at > 40) { offer = null; if (!ses) panel.hidden = true; }
    if (invite && clock - invite.at > 40) invite = null;
    if (!root.visible) return;
    const w = ses ? windNow() : 1.4 * Math.sin(clock * 0.04);
    for (const [i, f] of field.flags.entries()) {
      f.rotation.y = (w >= 0 ? 0 : Math.PI) + Math.sin(clock * 4 + i) * 0.15 * Math.min(1, Math.abs(w)); // (the field's x is the wind's: + left to right as you face the targets)
      f.rotation.z = -Math.max(0.12, 1.35 - Math.abs(w) * 0.38);
    }
    for (const [i, s] of field.socks.entries()) {
      s.rotation.y = (w >= 0 ? 0 : Math.PI) + Math.sin(clock * 2 + i) * 0.1;
      s.rotation.z = -Math.max(0.1, 1.2 - Math.abs(w) * 0.32);
    }
    if (!call.hidden && clock > callUntil) call.hidden = true;
    stepFlights(dt);
    stepNpcs(dt, ses ? windNow() : w);
    for (const [id, a] of archers) if (clock - a.at > 120) { drop(id); board.delete(a.lane); drawBoard(); }
    if (!ses) return;
    if (game.mode?.() !== 'street') { finish(true); return; }
    // The heart: up with what's at stake, and the longer you hold.
    const want = 72 + ses.pressure + (shot?.phase === 'full' ? Math.max(0, shot.held - 3) * 3 : 0);
    bpm += (want - bpm) * Math.min(1, dt * 0.8);
    if (clock - beatAt > 60 / bpm) { beatAt = clock; if (side.heart) { side.heart.style.transform = 'scale(1.3)'; setTimeout(() => { if (side.heart) side.heart.style.transform = ''; }, 120); } }
    drawSide();
    if (shot?.phase === 'wait') stepOpponent(dt);
    else if (shot && ['rest', 'draw', 'full'].includes(shot.phase)) {
      if (shot.phase === 'full') { shot.held += dt; if (shot.held > HOLD_EASY && Math.floor(shot.held * 2) !== Math.floor((shot.held - dt) * 2)) tip.textContent = t(shot.held > HOLD_TIRED ? 'recurve.tip.tired' : 'recurve.tip.shake'); }
      if (ses.match) { ses.turnT -= dt; if (ses.turnT <= 0) timeUp(); }
    }
    if (flight && flight.doneAt == null) {
      flight.t = Math.min(flight.res.t, flight.t + dt);
      placeArrow(flight);
      if (flight.t >= flight.res.t) myLanded();
    } else if (flight && clock - flight.doneAt > 1.8) {
      const s = ses;
      flight = null;
      if (!s.match) {
        const e = s.ends.at(-1);
        if (e.length >= END_ARROWS) {
          if (s.ends.length >= ENDS[s.kind]) { setTimeout(() => { if (ses === s) finish(false); }, 300); shot = { phase: 'watch' }; return; }
          say(t('recurve.endOver', { n: e.reduce((a, q) => a + q.s, 0) }), true, 2000);
          s.ends.push([]);
          clearStuck();
        }
      }
      nextTurn();
    }
    drawBow();
  }

  // The bow in your hands over the view: the riser, its sight, the pin.
  function drawBow() {
    const show = !!shot && ['rest', 'draw', 'full'].includes(shot.phase);
    svg.style.display = show ? '' : 'none';
    if (!show) return;
    const w = innerWidth, h = innerHeight;
    const fov = fovNow(), k = 1 / mPerPx(fov);
    const p = pinNow();
    const lift = shot.phase === 'rest' ? 0.3 : shot.phase === 'draw' ? 0.3 * (1 - shot.pull) : 0;
    const px = w / 2 + p.x * k, py = h / 2 - p.y * k + lift * h;
    const rx = px - Math.min(140, w * 0.16), ry = py + 40; // the grip, left of and under the pin
    const L = Math.min(h * 0.5, 460);
    riser.setAttribute('d', `M${rx - 9},${ry - L * 0.42} q-12,${L * 0.42} 0,${L * 0.84} l18,0 q-10,${-L * 0.42} 0,${-L * 0.84} Z`);
    const bend = shot.phase === 'full' ? 1 : shot.pull || 0;
    limbs.setAttribute('d', `M${rx},${ry - L * 0.42} C${rx + 10},${ry - L * 0.7} ${rx + 40 - bend * 20},${ry - L * 0.95} ${rx + 30 - bend * 30},${ry - L * 1.1} M${rx},${ry + L * 0.42} C${rx + 10},${ry + L * 0.7} ${rx + 40 - bend * 20},${ry + L * 0.95} ${rx + 30 - bend * 30},${ry + L * 1.1}`);
    const sx = rx + 30 - bend * 30 + 6 + bend * (px - rx + 20);
    string.setAttribute('d', `M${rx + 36 - bend * 30},${ry - L * 1.1} L${sx},${py} L${rx + 36 - bend * 30},${ry + L * 1.1}`);
    bar.setAttribute('d', `M${rx + 6},${ry - L * 0.2} L${px - 12},${py}`);
    pinRing.setAttribute('cx', px); pinRing.setAttribute('cy', py);
    pinDot.setAttribute('cx', px); pinDot.setAttribute('cy', py);
    pinRing.setAttribute('stroke', shot.phase === 'full' && shot.held > HOLD_EASY ? '#ffb02e' : '#7dff7a');
  }
  function fovNow() {
    if (!shot || shot.phase === 'rest' || shot.phase === 'wait' || shot.phase === 'watch') return FOV_REST;
    if (shot.phase === 'draw') return FOV_REST + (FOV_AIM - FOV_REST) * shot.pull;
    return FOV_AIM;
  }

  // The camera: at your eye on the line; behind your arrow in flight, then on
  // the target; behind the two of you while your opponent shoots.
  const v = new THREE.Vector3(), look = new THREE.Vector3();
  const world = (p) => root.localToWorld(p);
  function camera(dt) {
    if (!ses) return;
    const cam = game.camera;
    let fov = fovNow();
    const lane = ses.lane;
    const tgtLocal = onFace({ x: 0, y: 0 }, lane);
    const oppF = flights.find((f) => ses.opp && f.lane === ses.opp.lane);
    if (flight) {
      if (flight.doneAt == null) {
        const { p, d } = pathAt(flight, flight.t);
        v.copy(p).addScaledVector(d, -1.1); v.y += 0.18; v.x += 0.3;
        look.copy(p).addScaledVector(d, 4);
        world(v); world(look); fov = 48;
        camPos = v.clone();
      } else {
        v.set(laneX(lane), 1.35, TARGET_Z + 3.2); look.copy(tgtLocal);
        world(v); world(look); fov = 30;
        camPos = (camPos || v.clone()).lerp(v, Math.min(1, dt * 6));
      }
      cam.position.copy(camPos);
      cam.lookAt(look);
    } else if (shot?.phase === 'wait' || shot?.phase === 'watch') {
      const oL = ses.opp ? ses.opp.lane : lane;
      if (oppF && oppF.t >= oppF.res.t * 0.8) { v.set(laneX(oL), 1.35, TARGET_Z + 3.2); look.copy(onFace({ x: 0, y: 0 }, oL)); fov = 30; }
      else { v.set((laneX(lane) + laneX(oL)) / 2 + 0.2, 2.3, 4.4); look.set((laneX(lane) + laneX(oL)) / 2, 1.2, TARGET_Z); fov = 40; }
      world(v); world(look);
      camPos = (camPos || v.clone()).lerp(v, Math.min(1, dt * 4));
      cam.position.copy(camPos);
      cam.lookAt(look);
    } else {
      const eye = world(new THREE.Vector3(laneX(lane), EYE_G, SPOT_Z));
      camPos = eye.clone();
      cam.position.copy(eye);
      cam.lookAt(world(tgtLocal.clone()));
    }
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
  }

  loadStats();
  return {
    update,
    camera,
    get playing() { return !!ses; },
    hear(id, e, name, ch) { const m = parseRcv(e); if (!m) return false; heard(id, m, name, ch); return true; },
    gone(id) {
      const a = archers.get(id);
      if (a) { drop(id); board.delete(a.lane); drawBoard(); }
      if (ses?.opp?.kind === 'peer' && ses.opp.id === id && ses.match?.winner == null) { game.toast(t('recurve.oppLeft', { name: ses.opp.name })); finish(true); }
      if (offer?.from === id) { offer = null; if (!ses) panel.hidden = true; }
    },
    state: () => ({ playing: !!ses, mode: ses?.mode ?? null, phase: flight ? 'flying' : shot?.phase || null, k: ses?.k ?? null, ends: ses?.ends.map((e) => e.map(label)) ?? null,
      match: ses?.match ? { pts: ses.match.pts.slice(), turn: ses.match.turn, me: ses.me, winner: ses.match.winner, sets: ses.match.sets.length } : null,
      archers: archers.size, npcs: npcs?.filter((n) => !n.away).length ?? 0, flights: flights.length, board: [...board.entries()].map(([l, r]) => [l, r.name, r.arrows.join(' ')]), offer: !!offer }), // (for tests)
    // The 🎯 button at a lane's spot on the line.
    act(p) {
      if (ses || !near) return null;
      let best = -1, bd = SHOOT_R * PEOPLE_K;
      for (let i = 0; i < LANES; i++) { const [x, z] = W(laneX(i), SPOT_Z); const dd = Math.hypot(p.x - x, p.z - z); if (dd < bd) { bd = dd; best = i; } }
      if (best < 0) return null;
      if (offer) return { key: 'recurve', label: '⚔️ ' + t('recurve.offerTitle'), run: showOffer };
      return { key: 'recurve', label: '🎯 ' + t('recurve.shoot'), run: () => openDesk(best) };
    },
    lanes: () => Array.from({ length: LANES }, (_, i) => W(laneX(i), SPOT_Z)),
    test: { score, RING },
  };
}
