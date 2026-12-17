// Modu Archery Range (모두 활터): the range itself and a round of 국궁.
// Loaded when you come near (game/archery-near.js); the range's numbers are
// in core/archery-site.js and the arrow's flight in core/archery.js.
//
// A round (1순) is five arrows, ₩2,000, shot the way a real archer does:
//   1. press and pull down to draw the string, all the way to a full draw
//      (만작); let go before that and the arrow is only let down again;
//   2. at full draw the arrow tip follows your finger: put it on the target
//      (aim into the wind: read the flags); hold too long and the arms shake
//      and the draw creeps forward, so the arrow falls short;
//   3. let go to loose (발시). Moving your finger as you let go jerks the
//      arrow to the side, so let go still.
// The arrow flies its real three seconds on a high arc and the camera
// follows it. Anywhere on the target is a hit (관중): a knock, and the drum
// by the pavilion. Five hits out of five is 몰기.
//
// No prizes: your hits, your best round and how many 몰기 you shot, kept on
// the server (supabase/155_archery.sql), and the XP every finished round
// gives (xp_play 'archery').
import * as THREE from 'three';
import { t } from '../core/i18n.js';
import { won } from '../core/money.js';
import { xpPlay } from '../core/xp-play.js';
import { curvedRoof } from '../core/hanok.js';
import { fly, pitchForCentre, shake, releaseKick, roundWind, roundResult, ARROWS, RANGE, SCALE, EYE, HOLD_EASY } from '../core/archery.js';
import { TARGET_Z, FACE, PAVILION, BANK, FLAGS, LANES, SHOOT_R, laneX } from '../core/archery-site.js';

export const ARCHERY_FEE = 2000;
const NOTE = { k: 'ledger.archery' };
const SHOW = 380; // m: drawn within this (it is small; past it the fog hides it anyway)
const EYE_G = 1.5; // game metres: the archer's eye
const FOV_REST = 34, FOV_AIM = 9; // degrees: looking down the range, and focused on the target at full draw
const PULL = 0.17; // of the screen's height: how far to pull for a full draw
const CREEP = 0.014; // draw lost per second once the arms tire
const AIM0 = 0.03; // rad: where the tip starts, below the target (you raise the bow onto it)
const P0 = pitchForCentre(1);

const STYLE = `
.arch-panel { z-index: 7; max-height: min(78vh, 600px); overflow-y: auto; overscroll-behavior: contain; }
.arch-panel h3 { margin: 0 36px 8px 0; }
.arch-panel .big { width: 100%; margin-top: 8px; }
.arch-panel .arch-score { font-size: 28px; font-weight: 900; text-align: center; margin: 6px 0; }
.arch-panel .arch-dots { text-align: center; font-size: 26px; letter-spacing: 6px; }
.in-archery #hud > :not(.arch-hud):not(.toast):not(.arch-panel), .in-archery #labels, .in-archery .credit { visibility: hidden !important; }
.in-archery #toast { visibility: visible !important; }
.arch-hud { position: absolute; inset: 0; z-index: 8; color: #fff; font-weight: 800; user-select: none; -webkit-user-select: none; touch-action: none; }
.arch-hud svg { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; }
.arch-box { position: absolute; padding: 8px 12px; border-radius: 12px; background: rgba(12, 20, 28, 0.62); font-size: 14px; line-height: 1.35; pointer-events: none; }
.arch-info { left: max(10px, env(safe-area-inset-left)); top: max(10px, env(safe-area-inset-top)); }
.arch-info .dots { font-size: 18px; letter-spacing: 3px; }
.arch-wind { right: max(56px, calc(env(safe-area-inset-right) + 56px)); top: max(10px, env(safe-area-inset-top)); text-align: center; }
.arch-wind i { display: inline-block; font-style: normal; font-size: 22px; transition: transform 0.3s; }
.arch-x { position: absolute; right: max(10px, env(safe-area-inset-right)); top: max(10px, env(safe-area-inset-top)); width: 38px; height: 38px; border-radius: 50%; background: rgba(12, 20, 28, 0.62); color: #fff; font-size: 16px; }
.arch-tip:empty { display: none; }
.arch-tip { left: 50%; bottom: max(18px, env(safe-area-inset-bottom)); transform: translateX(-50%); text-align: center; white-space: nowrap; }
.arch-call { position: absolute; left: 50%; top: 30%; transform: translate(-50%, -50%); font-size: 40px; font-weight: 900; text-shadow: 0 2px 8px rgba(0,0,0,0.6); pointer-events: none; white-space: nowrap; }
.arch-call.big { font-size: 60px; color: #ffd84a; }
`;

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
const C = {
  wood: 0x8a4b2a, pillar: 0x9c3b26, floor: 0x7a5a3c, stone: 0xb9b2a4, roof: 0x4a4f57, earth: 0x9b7650, earthDark: 0x7d5d3d,
  line: 0xf3efe4, post: 0x5b4330, flag: 0xd9412b, pole: 0xd8d2c4, arrow: 0xc9a86a, feather: 0xf2f2f2, head: 0x333333,
};
const mat = (c) => new THREE.MeshLambertMaterial({ color: c });

// The target's face: drawn here, a plain face of our own (a made-up range).
function faceTexture() {
  const c = document.createElement('canvas');
  c.width = 96; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#4a3524'; g.fillRect(0, 0, 96, 128); // the wooden frame
  g.fillStyle = '#2f4a6b'; g.fillRect(5, 5, 86, 118); // a plain painted board of planks
  g.fillStyle = 'rgba(255,255,255,0.08)';
  for (let y = 5; y < 123; y += 16) g.fillRect(5, y, 86, 1.5);
  g.fillStyle = '#e9e2cf'; g.fillRect(5, 40, 86, 10); // a pale band across it, easy to see from the line
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
function boardTexture(text) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#2b2118'; g.fillRect(0, 0, 256, 64);
  g.strokeStyle = '#c9a24a'; g.lineWidth = 4; g.strokeRect(4, 4, 248, 56);
  g.fillStyle = '#e8c766'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 128, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// An arrow (game size, as the first-person bow is): shaft, head, feathers.
function arrowMesh() {
  const a = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.85, 5), mat(C.arrow));
  shaft.rotation.x = Math.PI / 2;
  a.add(shaft);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.05, 5), mat(C.head));
  head.rotation.x = -Math.PI / 2; head.position.z = -0.45;
  a.add(head);
  for (let i = 0; i < 3; i++) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.02, 0.12), new THREE.MeshLambertMaterial({ color: C.feather, side: THREE.DoubleSide }));
    f.rotation.set(Math.PI / 2, (i * Math.PI * 2) / 3, 0);
    f.position.z = 0.36;
    a.add(f);
  }
  return a;
}

function buildRange(root) {
  const box = (w, h, d, x, y, z, c, parent = root) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c));
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  // The shooting line (사대): packed earth, a white line, a mark for each lane.
  box(10, 0.04, 1.6, 0, 0.02, 0.5, C.earth);
  box(10, 0.05, 0.06, 0, 0.03, -0.25, C.line);
  for (let i = 0; i < LANES; i++) box(0.5, 0.05, 0.06, laneX(i), 0.03, 0.4, C.line);
  // The pavilion (정자) behind it: a stone base, a wooden floor, red pillars, a tiled hip roof, the name board.
  const P = new THREE.Group();
  P.position.set(PAVILION.x, 0, PAVILION.z);
  root.add(P);
  box(PAVILION.w + 0.4, PAVILION.floor - 0.15, PAVILION.d + 0.4, 0, (PAVILION.floor - 0.15) / 2, 0, C.stone, P);
  box(PAVILION.w, 0.15, PAVILION.d, 0, PAVILION.floor - 0.075, 0, C.floor, P);
  for (const sx of [-1, -1 / 3, 1 / 3, 1]) for (const sz of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.3, 8), mat(C.pillar));
    m.position.set(sx * (PAVILION.w / 2 - 0.25), PAVILION.floor + 1.15, sz * (PAVILION.d / 2 - 0.25));
    P.add(m);
  }
  box(PAVILION.w - 0.3, 0.22, 0.2, 0, PAVILION.floor + 2.25, -(PAVILION.d / 2 - 0.25), C.wood, P); // beams
  box(PAVILION.w - 0.3, 0.22, 0.2, 0, PAVILION.floor + 2.25, PAVILION.d / 2 - 0.25, C.wood, P);
  const roofMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  for (const g of curvedRoof(PAVILION.w + 1.6, PAVILION.d + 1.4, 1.5, { hip: true, lift: 0.45, color: new THREE.Color(C.roof) })) {
    const m = new THREE.Mesh(g, roofMat);
    m.position.y = PAVILION.floor + 2.36;
    P.add(m);
  }
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.35), new THREE.MeshBasicMaterial({ map: boardTexture(t('archery.board')) }));
  board.position.set(0, PAVILION.floor + 2.02, -(PAVILION.d / 2 - 0.12) - 0.02); // under the front eaves
  board.rotation.y = Math.PI; // facing the range (-z), as you walk up the line
  P.add(board);
  // The drum (북) on its stand, by the pavilion: it is struck for a hit.
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.36, 14), mat(0xa8322a));
  drum.rotation.z = Math.PI / 2;
  drum.position.set(PAVILION.x + PAVILION.w / 2 + 0.8, 0.85, PAVILION.z - 1);
  root.add(drum);
  box(0.06, 0.7, 0.06, PAVILION.x + PAVILION.w / 2 + 0.8, 0.35, PAVILION.z - 1, C.post);
  // The targets (과녁), the bank behind them (무겁).
  const faceTex = faceTexture();
  const faces = [];
  for (let i = 0; i < LANES; i++) {
    const F = new THREE.Group();
    F.position.set(laneX(i), 0, TARGET_Z);
    root.add(F);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(FACE.w, FACE.h), new THREE.MeshLambertMaterial({ map: faceTex }));
    const lean = new THREE.Group();
    lean.rotation.x = -FACE.lean;
    lean.add(face);
    face.position.y = FACE.h / 2;
    F.add(lean);
    for (const sx of [-1, 1]) box(0.04, FACE.h * 0.95, 0.04, (sx * FACE.w) / 2.2, FACE.h * 0.45, -0.08, C.post, F);
    faces.push(lean);
  }
  { // a low wedge of earth, steep side to the targets
    const sh = new THREE.Shape();
    sh.moveTo(-1.4, 0); sh.lineTo(1.4, 0); sh.lineTo(0.3, BANK.h); sh.lineTo(-0.5, BANK.h); sh.lineTo(-1.4, 0);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: BANK.w, bevelEnabled: false });
    geo.rotateY(Math.PI / 2); geo.translate(-BANK.w / 2, 0, 0);
    const bank = new THREE.Mesh(geo, mat(C.earthDark));
    bank.position.z = BANK.z;
    root.add(bank);
  }
  // The wind flags.
  const flags = FLAGS.map(([x, z]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3, 6), mat(C.pole));
    pole.position.set(x, 1.5, z);
    root.add(pole);
    const pivot = new THREE.Group();
    pivot.position.set(x, 2.7, z);
    root.add(pivot);
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.45), new THREE.MeshLambertMaterial({ color: C.flag, side: THREE.DoubleSide }));
    cloth.position.x = 0.4;
    pivot.add(cloth);
    return pivot;
  });
  return { faces, flags, drum };
}

// game: { scene, spot (landmark: x, z, ry), camera, me, wallet, sfx, toast,
//   mode(), collision, cloud(), hud }.
export function createArcheryRange(game) {
  if (!document.getElementById('arch-css')) {
    const s = el('style');
    s.id = 'arch-css';
    s.textContent = STYLE;
    document.head.append(s);
  }
  const S = game.spot;
  const root = new THREE.Group();
  root.name = 'archery-range';
  root.position.set(S.x, 0, S.z);
  root.rotation.y = S.ry || 0;
  game.scene.add(root);
  const range = buildRange(root);
  // Local (range) metres → world.
  const cos = Math.cos(S.ry || 0), sin = Math.sin(S.ry || 0);
  const W = (x, z) => [S.x + x * cos + z * sin, S.z - x * sin + z * cos];
  { // the pavilion's base and the bank: not walked through
    const blk = (x0, z0, x1, z1) => ({ p: [W(x0, z0), W(x1, z0), W(x1, z1), W(x0, z1)] });
    game.collision?.add?.([
      blk(PAVILION.x - PAVILION.w / 2 - 0.2, PAVILION.z - PAVILION.d / 2 - 0.2, PAVILION.x + PAVILION.w / 2 + 0.2, PAVILION.z + PAVILION.d / 2 + 0.2),
      blk(-BANK.w / 2, BANK.z - 1.4, BANK.w / 2, BANK.z + 1.4),
    ]);
  }

  // ---- The panel (pay, results) and the HUD ----
  const hudRoot = game.hud || document.getElementById('hud') || document.body;
  const panel = el('div', 'sheet arch-panel');
  panel.hidden = true;
  const hud = el('div', 'arch-hud');
  hud.hidden = true;
  hudRoot.append(panel, hud);
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  const path = (stroke, width, fill = 'none') => { const p = document.createElementNS(svgNS, 'path'); p.setAttribute('stroke', stroke); p.setAttribute('stroke-width', width); p.setAttribute('fill', fill); p.setAttribute('stroke-linecap', 'round'); svg.append(p); return p; };
  const bowBack = path('#3a2414', 13); // the bow (각궁): horn and wood, dark
  const bowFace = path('#b5793d', 6); // its lighter belly
  const string = path('#efe6cf', 1.6);
  const shaftLine = path('#c9a86a', 5);
  const fletch = path('#f4f4f4', 9);
  const headTri = path('#2b2b2b', 1, '#2b2b2b');
  const fist = path('#8a5a3c', 1, '#c58c63'); // the bow hand (줌손)
  hud.append(svg);
  const info = el('div', 'arch-box arch-info');
  const windBox = el('div', 'arch-box arch-wind');
  const tip = el('div', 'arch-box arch-tip');
  const call = el('div', 'arch-call');
  call.hidden = true;
  const xBtn = el('button', 'arch-x', '✕');
  xBtn.setAttribute('aria-label', t('archery.leave'));
  hud.append(info, windBox, tip, call, xBtn);

  let round = null; // { lane, winds, hits: [], i, seed }
  let shot = null; // aiming: { phase: 'rest'|'draw'|'full', pull, aim: {x, y}, held, y0, ax, ay, last: [[t, x, y]…] }
  let flight = null; // { res, t, arrow, lane }
  let stuck = []; // arrows left in the target / on the ground this round
  let fov0 = null, clock = 0, callUntil = 0, camPos = null;
  const sfx = () => game.sfx;
  const stats = { best: null, molgi: null }; // from the server

  function frame(title) {
    const x = el('button', 'sheet-x', '✕');
    x.setAttribute('aria-label', t('archery.close'));
    x.onclick = () => { panel.hidden = true; };
    panel.replaceChildren(x, el('h3', null, title));
    panel.hidden = false;
    panel.scrollTop = 0;
  }
  const button = (cls, text, fn) => { const b = el('button', cls, text); b.onclick = fn; return b; };
  function statsLine() {
    if (stats.best == null) return t('archery.firstTime');
    return t('archery.stats', { best: stats.best, molgi: stats.molgi || 0 });
  }
  function openDesk(lane) {
    frame('🏹 ' + t('archery.title'));
    panel.append(el('p', 'order-hint', t('archery.intro')));
    panel.append(el('p', 'order-hint', t('archery.how')));
    panel.append(el('p', 'order-hint', statsLine()));
    panel.append(button('primary big', '🏹 ' + t('archery.start', { n: won(ARCHERY_FEE) }), () => pay(lane)));
  }
  function pay(lane) {
    const w = game.wallet;
    if (!w) return;
    if (w.coins < ARCHERY_FEE) { game.toast(t('archery.poor', { n: won(ARCHERY_FEE) })); return; }
    w.confirm(ARCHERY_FEE, NOTE, () => {
      if (!w.spend(ARCHERY_FEE, NOTE, { ask: false })) return;
      panel.hidden = true;
      start(lane);
    });
  }

  // ---- A round ----
  function start(lane) {
    const seed = (Date.now() % 2147483647) | 0;
    round = { lane, winds: roundWind(seed), hits: [], i: 0 };
    clearStuck();
    const [x, z] = W(laneX(lane), 0.5);
    const me = game.me?.root;
    if (me) { me.position.x = x; me.position.z = z; me.rotation.y = (S.ry || 0) + Math.PI; me.visible = false; }
    fov0 = game.camera.fov;
    document.body.classList.add('in-archery');
    hud.hidden = false;
    nextArrow();
  }
  function nextArrow() {
    shot = { phase: 'rest', pull: 0, aim: { x: 0, y: -AIM0 }, held: 0, last: [] };
    flight = null;
    showInfo();
  }
  function end(early = false) {
    const r = round;
    round = null; shot = null; flight = null;
    hud.hidden = true;
    document.body.classList.remove('in-archery');
    if (game.me?.root) game.me.root.visible = true;
    if (fov0 != null) { game.camera.fov = fov0; game.camera.updateProjectionMatrix(); }
    fov0 = null;
    if (!r || early) { clearStuck(); return; }
    const res = roundResult(r.hits);
    xpPlay('archery');
    report(res.hits);
    frame('🏹 ' + t('archery.result'));
    panel.append(el('div', 'arch-dots', r.hits.map((h) => (h ? '●' : '○')).join('')));
    panel.append(el('div', 'arch-score', t('archery.score', { n: ARROWS, h: res.hits })));
    if (res.molgi) panel.append(el('p', 'order-hint', '🥁 ' + t('archery.molgiSay')));
    const line = el('p', 'order-hint', statsLine());
    panel.append(line);
    panel.append(button('primary big', t('archery.again', { n: won(ARCHERY_FEE) }), () => pay(r.lane)));
    panel.append(button('chip big', t('archery.close'), () => { panel.hidden = true; clearStuck(); }));
    report.line = line;
  }
  xBtn.onclick = () => end(true);
  // The server keeps the record: my hits this round, back my best and 몰기 count.
  function report(hits) {
    const c = game.cloud?.();
    if (!c?.rpc) { if (stats.best == null || hits > stats.best) stats.best = hits; if (hits === ARROWS) stats.molgi = (stats.molgi || 0) + 1; return; }
    Promise.resolve(c.rpc('archery_round', { p_hits: hits })).then((res) => {
      if (res && !res.error && res.data) { stats.best = res.data.best; stats.molgi = res.data.molgi; if (report.line) report.line.textContent = statsLine(); }
    }).catch(() => {});
  }
  function loadStats() {
    const c = game.cloud?.();
    if (!c?.rpc) return;
    Promise.resolve(c.rpc('archery_stats')).then((res) => { if (res && !res.error && res.data) { stats.best = res.data.best; stats.molgi = res.data.molgi; } }).catch(() => {});
  }
  function clearStuck() {
    for (const a of stuck) a.removeFromParent();
    stuck = [];
  }
  function showInfo() {
    if (!round) return;
    const dots = Array.from({ length: ARROWS }, (_, i) => (i < round.hits.length ? (round.hits[i] ? '●' : '○') : '·')).join('');
    info.replaceChildren(el('div', null, t('archery.arrow', { n: Math.min(round.i + 1, ARROWS), of: ARROWS })), el('div', 'dots', dots));
    const w = round.winds[Math.min(round.i, ARROWS - 1)];
    const strength = Math.abs(w) < 0.6 ? 'calm' : Math.abs(w) < 1.8 ? 'light' : Math.abs(w) < 3 ? 'fair' : 'strong';
    const arrow = el('i', null, Math.abs(w) < 0.6 ? '·' : w > 0 ? '➡' : '⬅');
    windBox.replaceChildren(el('div', null, '🚩 ' + t('archery.wind')), arrow, el('div', null, t('archery.wind.' + strength)));
    tip.textContent = t('archery.tip.' + (shot?.phase === 'full' ? 'full' : shot?.phase === 'draw' ? 'draw' : 'rest'));
  }
  function say(text, big = false, ms = 1400) {
    call.textContent = text;
    call.className = 'arch-call' + (big ? ' big' : '');
    call.hidden = false;
    callUntil = clock + ms / 1000;
  }

  // ---- Drawing, aiming and loosing: one finger (or the mouse) ----
  const H = () => innerHeight;
  const radPerPx = () => (FOV_AIM * Math.PI) / 180 / H();
  hud.addEventListener('pointerdown', (e) => {
    if (e.target === xBtn || !shot || flight || shot.phase !== 'rest') return;
    hud.setPointerCapture?.(e.pointerId);
    shot.phase = 'draw'; shot.y0 = e.clientY; shot.pull = 0; shot.last = [[performance.now(), e.clientX, e.clientY]];
    sfx()?._ctx?.() && sfx()._tone(180, 0, 0.12, 0.03, 'triangle', 140); // the string creaks
    showInfo();
  });
  hud.addEventListener('pointermove', (e) => {
    if (!shot || flight) return;
    shot.last.push([performance.now(), e.clientX, e.clientY]);
    if (shot.last.length > 12) shot.last.shift();
    if (shot.phase === 'draw') {
      shot.pull = Math.max(0, Math.min(1, (e.clientY - shot.y0) / (PULL * H())));
      if (shot.pull >= 1) { // full draw (만작): from here the tip follows the finger
        shot.phase = 'full'; shot.held = 0; shot.ax = e.clientX; shot.ay = e.clientY; shot.aim0 = { ...shot.aim };
        sfx()?.tock?.(0.35, 320);
        showInfo();
      }
    } else if (shot.phase === 'full') {
      const k = radPerPx();
      shot.aim.x = shot.aim0.x + (e.clientX - shot.ax) * k;
      shot.aim.y = shot.aim0.y - (e.clientY - shot.ay) * k;
    }
  });
  const letGo = (e) => {
    if (!shot || flight) return;
    if (shot.phase === 'draw') { shot.phase = 'rest'; shot.pull = 0; game.toast(t('archery.notFull')); showInfo(); return; }
    if (shot.phase !== 'full') return;
    // How jerky the release was: the finger's speed over the last moment.
    const now = performance.now(), L = shot.last.filter((q) => now - q[0] < 120);
    let v = 0;
    if (L.length > 1) { const a = L[0], b = L[L.length - 1]; v = Math.hypot(b[1] - a[1], b[2] - a[2]) / Math.max(16, b[0] - a[0]); } // px/ms
    loose(Math.min(1, v / 1.2), e);
  };
  hud.addEventListener('pointerup', letGo);
  hud.addEventListener('pointercancel', () => { if (shot && !flight) { shot.phase = 'rest'; shot.pull = 0; showInfo(); } });

  function drawNow() { return shot.phase === 'full' ? Math.max(0.9, 1 - Math.max(0, shot.held - HOLD_EASY - 0.6) * CREEP) : shot.pull; }
  function aimNow() {
    const s = shot.phase === 'full' ? shake(shot.held, round.i * 1.7) : { pitch: 0, yaw: 0 };
    const breathe = 0.0005 * Math.sin(clock * 1.6);
    return { x: shot.aim.x + s.yaw, y: shot.aim.y + s.pitch + breathe };
  }
  function loose(jerk) {
    const a = aimNow(), draw = drawNow();
    const wind = round.winds[round.i];
    const res = fly({ pitch: P0 + a.y, yaw: a.x + releaseKick(jerk), draw, wind }, 6);
    const s = sfx();
    if (s?._ctx?.()) { s._tone(140, 0, 0.22, 0.14, 'sawtooth', 70); s._hiss(0.02, 0.5, 0.05, 2600, 900); } // the string's twang and the arrow leaving
    shot.phase = 'flying';
    const arrow = arrowMesh();
    root.add(arrow);
    flight = { res, t: 0, arrow, lane: round.lane, jerk };
    tip.textContent = '';
  }
  // A point of the flight (real metres) on the range (local game metres).
  function toLocal([x, y, z], lane) {
    const f = Math.min(1, z / RANGE);
    return new THREE.Vector3(laneX(lane) + x * SCALE, y * SCALE + (EYE_G - EYE * SCALE) * (1 - f), -z * SCALE);
  }
  function flightAt(T) {
    const P = flight.res.path, n = P.length - 1, end = flight.res.t;
    const u = Math.min(1, T / end) * n, i = Math.min(n - 1, Math.floor(u)), f = u - i;
    const a = toLocal(P[i], flight.lane), b = toLocal(P[i + 1], flight.lane);
    return { p: a.clone().lerp(b, f), d: b.clone().sub(a).normalize() };
  }
  function landed() {
    const r = flight.res, hit = r.hit;
    round.hits.push(hit);
    if (hit) {
      sfx()?.tock?.(0.9, 260);
      const s = sfx();
      if (s?._ctx?.()) { s._tone(70, 0.35, 0.5, 0.35, 'sine', 45); s._tone(70, 0.75, 0.5, 0.3, 'sine', 45); } // the drum, twice
      say('🎯 ' + t('archery.hit'));
    } else {
      sfx()?.tock?.(0.3, 500);
      const at = r.at;
      const why = !at ? 'short' : at.y < 0 ? 'short' : at.y > 2.67 ? 'over' : at.x < 0 ? 'left' : 'right';
      say(t('archery.miss.' + why));
    }
    stuck.push(flight.arrow);
    round.i++;
    flight.doneAt = clock;
  }

  // ---- Every frame ----
  let near = false;
  function update(d, dt) {
    clock += dt;
    near = d < SHOW;
    root.visible = near || !!round;
    if (!root.visible) return;
    // The flags stream with this arrow's wind (or a breeze between rounds).
    const w = round ? round.winds[Math.min(round.i, ARROWS - 1)] : 1.2 * Math.sin(clock * 0.05);
    for (const [i, f] of range.flags.entries()) {
      f.rotation.y = (w >= 0 ? Math.PI : 0) + Math.sin(clock * 3 + i) * 0.15 * Math.min(1, Math.abs(w));
      f.rotation.z = -Math.max(0.15, 1.3 - Math.abs(w) * 0.35); // limp in a calm, out straight in a strong wind
      f.scale.y = 1 + 0.08 * Math.sin(clock * 9 + i);
    }
    if (!call.hidden && clock > callUntil) call.hidden = true;
    if (!round) return;
    if (game.mode?.() !== 'street') { end(true); return; }
    if (shot?.phase === 'full') { shot.held += dt; if (shot.held > HOLD_EASY + 0.6 && Math.floor(shot.held * 2) !== Math.floor((shot.held - dt) * 2)) tip.textContent = t('archery.tip.shake'); }
    if (flight && flight.doneAt == null) {
      flight.t += dt;
      const { p, d: dir } = flightAt(flight.t);
      flight.arrow.position.copy(p);
      flight.arrow.lookAt(root.localToWorld(p.clone().sub(dir))); // (the head is -z; lookAt wants world metres)
      if (flight.t >= flight.res.t) landed();
    } else if (flight && clock - flight.doneAt > 1.8) {
      if (round.i >= ARROWS) { const molgi = round.hits.every(Boolean); if (molgi) { say('🥁 ' + t('archery.molgi'), true, 2200); const s = sfx(); if (s?._ctx?.()) for (let i = 0; i < 6; i++) s._tone(72, i * 0.16, 0.3, 0.3, 'sine', 48); } setTimeout(() => end(false), molgi ? 1800 : 400); flight = null; shot = null; } else nextArrow();
    }
    drawBow();
  }

  // The bow in your hands, over the view: drawn on the screen, its arrow tip
  // where you aim (core/archery.js does the flight).
  function drawBow() {
    const show = !!shot && shot.phase !== 'flying';
    svg.style.display = show ? '' : 'none';
    if (!show) return;
    const w = innerWidth, h = innerHeight, k = 1 / radPerPx();
    const a = aimNow(), draw = drawNow();
    // At rest the bow is held low; it comes up to the eye as it is drawn.
    const lift = shot.phase === 'rest' ? 0.22 : shot.phase === 'draw' ? 0.22 * (1 - shot.pull) : 0;
    const zoomK = fovNow() / FOV_AIM; // (the picture is wider until full draw)
    const tx = w / 2 + (a.x * k) / zoomK, ty = h / 2 - (a.y * k) / zoomK + lift * h;
    const L = Math.min(h * 0.46, 420), bend = 0.1 + 0.16 * draw;
    const gx = tx - 10, gy = ty + 22; // the grip, just under the tip
    const top = [gx + 10 - bend * 40, gy - L], bot = [gx + 10 - bend * 40, gy + L * 1.05];
    const limb = (end, s) => `M${gx},${gy} C${gx - 8},${gy + s * L * 0.35} ${end[0] + bend * 120},${gy + s * L * 0.75} ${end[0]},${end[1]} q${12},${-s * 6} ${18},${-s * 22}`;
    const d = limb(top, -1) + ' ' + limb(bot, 1);
    bowBack.setAttribute('d', d);
    bowFace.setAttribute('d', d);
    // The string from tip to tip, through the nock (pulled back to your cheek: off the bottom right).
    const nx = gx + 6 + draw * (w * 0.42), ny = gy + 10 + draw * (h * 0.5);
    const tTop = [top[0] + 18, top[1] + 22], tBot = [bot[0] + 18, bot[1] - 22];
    string.setAttribute('d', `M${tTop[0]},${tTop[1]} L${nx},${ny} L${tBot[0]},${tBot[1]}`);
    // The arrow: from the nock to its tip, which rests on the bow hand at full draw.
    const len = Math.hypot(nx - tx, ny - ty) || 1, ux = (tx - nx) / len, uy = (ty - ny) / len;
    const hx = shot.phase === 'full' ? tx : nx + ux * Math.max(len, 60), hy = shot.phase === 'full' ? ty : ny + uy * Math.max(len, 60);
    shaftLine.setAttribute('d', `M${nx},${ny} L${hx},${hy}`);
    fletch.setAttribute('d', `M${nx + ux * 8},${ny + uy * 8} L${nx + ux * 70},${ny + uy * 70}`);
    headTri.setAttribute('d', `M${hx + ux * 14},${hy + uy * 14} L${hx - uy * 5},${hy + ux * 5} L${hx + uy * 5},${hy - ux * 5} Z`);
    fist.setAttribute('d', `M${gx - 16},${gy - 6} q-2,-12 14,-12 q18,0 18,16 l0,26 q0,12 -16,12 q-16,0 -16,-14 Z`);
  }
  function fovNow() {
    if (!shot || shot.phase === 'rest') return FOV_REST;
    if (shot.phase === 'draw') return FOV_REST + (FOV_AIM - FOV_REST) * shot.pull;
    return FOV_AIM;
  }

  // The camera while playing: at your eye on the line, looking at your
  // target; while an arrow flies, behind it; then on the target.
  const v = new THREE.Vector3(), look = new THREE.Vector3();
  const world = (p) => root.localToWorld(p);
  function camera(dt) {
    if (!round) return;
    const cam = game.camera;
    let fov = fovNow();
    const eye = world(new THREE.Vector3(laneX(round.lane), EYE_G, 0.5));
    const tgt = world(new THREE.Vector3(laneX(round.lane), FACE.h / 2, TARGET_Z));
    if (flight) {
      const T = flight.doneAt == null ? flight.t : flight.res.t;
      const { p, d } = flightAt(Math.min(T, flight.res.t));
      if (flight.doneAt == null) {
        // just behind the arrow and a little to its side, so you see it fly in profile
        v.copy(p).addScaledVector(d, -1.3); v.y += 0.22; v.x += 0.35;
        look.copy(p).addScaledVector(d, 4);
      } else {
        // on the target: from a few metres in front
        v.set(laneX(round.lane), 1.1, TARGET_Z + 6.5); look.set(laneX(round.lane), FACE.h / 2, TARGET_Z - 0.5);
        world(v); world(look);
        fov = 34;
      }
      if (flight.doneAt == null) { world(v); world(look); fov = 50; }
      camPos = flight.doneAt == null ? v.clone() : camPos.lerp(v, Math.min(1, dt * 6)); // (glued to the arrow; then glides to the target)
      cam.position.copy(camPos);
      cam.lookAt(look);
    } else {
      camPos = eye.clone();
      cam.position.copy(eye);
      cam.lookAt(tgt);
    }
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
  }

  loadStats();
  return {
    update,
    camera,
    get playing() { return !!round; },
    state: () => ({ playing: !!round, phase: flight ? 'flying' : shot?.phase || null, arrow: round?.i ?? null, hits: round?.hits.slice() ?? null }), // (for tests)
    // The 🏹 button at a lane's spot on the line.
    act(p) {
      if (round || !near) return null;
      let best = -1, bd = SHOOT_R;
      for (let i = 0; i < LANES; i++) { const [x, z] = W(laneX(i), 0.5); const dd = Math.hypot(p.x - x, p.z - z); if (dd < bd) { bd = dd; best = i; } }
      if (best < 0) return null;
      return { key: 'archery', label: '🏹 ' + t('archery.shoot'), run: () => openDesk(best) };
    },
    // Anywhere on the range: the sign to read.
    lanes: () => Array.from({ length: LANES }, (_, i) => W(laneX(i), 0.5)),
  };
}
