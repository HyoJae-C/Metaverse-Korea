// Screen golf (스크린골프): a round of nine virtual holes at a bay in the
// screen golf room (core/golf-room.js). Pay the green fee at the desk or a
// free mat, then the view goes "into the screen": the hole in 3D, the camera
// behind the ball.
//
// Played like golf games are: ◀ ▶ to aim, pick a club (the caddie has picked
// one), then the swing gauge, three taps: start, power, and the line for
// accuracy (early or late bends the shot). The camera follows the ball. The
// HUD shows the distance to the pin, the wind, the club and a map of the
// hole; greens show which way they tilt.
//
// The ball is played by core/golf-physics.js on core/golf-holes.js; a round
// keeps every shot (so a score could be checked by playing them again). No
// prizes: the score card and your best round only.
//
// Distances are shown at real size (the map's 1/4 times 4), like the pars.
//
// Downloaded when you walk into the room.
import * as THREE from 'three';
import { xpPlay } from '../core/xp-play.js';
import { t } from '../core/i18n.js';
import { won } from '../core/money.js';
import { CLUBS, SURFACES, BALL_R, CUP_R, clubById, surfaceAt, distToPin, pickClub, powerFor, simulateShot, scoreName, maxStrokes, heightAt, slopeAt, pullAt } from '../core/golf-physics.js';
import { screenCourse, coursePar, windFor } from '../core/golf-holes.js';
import { did } from '../core/did.js';

export const GOLF_FEE = 8000;
const NOTE = { k: 'ledger.screenGolf' };
const OFF = { x: 0, z: 600 }; // where the virtual hole stands in the room's scene: far behind the back wall
const SWEET = 0.12; // the accuracy line on the gauge
const AIM_PTS = 17; // the aim line follows the ground in this many points
const GAUGE_SPEED = 0.8; // gauge lengths a second
const REAL = 4; // shown metres per game metre
const COL = { rough: '#3f7d3a', ob: '#2c5a2e', fairway: '#63b356', green: '#8bd672', bunker: '#e6d7a1', water: '#4aa3df', tee: '#7cc46a', sky: '#9fd3f7' };
// Each kind of ground lies a little above the one under it (more than the hills' facets differ by).
const LIFT = { rough: 0, fairway: 0.06, water: 0.08, green: 0.11, bunker: 0.13, tee: 0.15, mark: 0.2 };

const STYLE = `
.golf-panel { z-index: 7; max-height: min(78vh, 620px); overflow-y: auto; overscroll-behavior: contain; }
.golf-panel h3 { margin: 0 36px 8px 0; }
.golf-panel .big { width: 100%; margin-top: 8px; }
.golf-card { width: 100%; border-collapse: collapse; margin: 8px 0; font-size: 14px; text-align: center; }
.golf-card th, .golf-card td { padding: 4px 2px; border-bottom: 1px solid rgba(0, 0, 0, 0.08); }
.golf-card .under { color: #c0392b; font-weight: 800; }
.golf-card .over { color: #2c5fa8; }
.in-golf #hud > :not(.golf-hud):not(.toast), .in-golf #labels, .in-golf .credit { visibility: hidden !important; }
.in-golf #toast { visibility: visible !important; }
.golf-hud { position: absolute; inset: 0; z-index: 8; pointer-events: none; color: #fff; font-weight: 800; user-select: none; -webkit-user-select: none; }
.golf-hud > * { pointer-events: auto; }
.golf-drag { position: absolute; inset: 0; touch-action: none; }
.golf-box { position: absolute; padding: 8px 12px; border-radius: 12px; background: rgba(12, 20, 28, 0.62); font-size: 14px; line-height: 1.35; }
.golf-info { left: max(10px, env(safe-area-inset-left)); top: max(10px, env(safe-area-inset-top)); }
.golf-info b { font-size: 17px; }
.golf-pin { left: 50%; top: max(10px, env(safe-area-inset-top)); transform: translateX(-50%); font-size: 20px; text-align: center; }
.golf-pin small { display: block; font-size: 12px; opacity: 0.85; }
.golf-side { right: max(10px, env(safe-area-inset-right)); top: max(10px, env(safe-area-inset-top)); display: grid; gap: 6px; justify-items: end; padding: 0; background: none; }
.golf-side .row { display: flex; gap: 6px; align-items: center; }
.golf-wind { display: flex; align-items: center; gap: 6px; padding: 6px 10px; border-radius: 12px; background: rgba(12, 20, 28, 0.62); font-size: 14px; }
.golf-wind i { display: inline-block; font-style: normal; font-size: 18px; transition: transform 0.2s; }
.golf-x { width: 36px; height: 36px; border-radius: 50%; background: rgba(12, 20, 28, 0.62); color: #fff; font-size: 16px; }
.golf-map { border-radius: 12px; background: rgba(12, 20, 28, 0.5); }
.golf-msg { position: absolute; left: 50%; top: 30%; transform: translate(-50%, -50%); padding: 10px 22px; border-radius: 16px; background: rgba(12, 20, 28, 0.7); font-size: 26px; text-align: center; white-space: nowrap; pointer-events: none; }
.golf-msg small { display: block; font-size: 14px; opacity: 0.9; }
.golf-bottom { position: absolute; left: 50%; transform: translateX(-50%); bottom: max(14px, calc(env(safe-area-inset-bottom) + 10px)); width: min(520px, calc(100vw - 20px)); display: grid; gap: 8px; }
.golf-hint { text-align: center; font-size: 14px; text-shadow: 0 1px 3px rgba(0, 0, 0, 0.7); pointer-events: none; }
.golf-gauge { position: relative; height: 26px; border-radius: 13px; background: rgba(12, 20, 28, 0.7); overflow: hidden; border: 2px solid rgba(255, 255, 255, 0.5); pointer-events: none; }
.golf-gauge .fill { position: absolute; left: 0; top: 0; bottom: 0; background: linear-gradient(90deg, #ffe066, #ff8a3d, #ff4d5e); }
.golf-gauge .sweet { position: absolute; top: 0; bottom: 0; width: 6%; margin-left: -3%; background: rgba(255, 255, 255, 0.85); }
.golf-gauge .want { position: absolute; top: 0; bottom: 0; width: 3px; margin-left: -1px; background: #7fe3a0; }
.golf-gauge .needle { position: absolute; top: -2px; bottom: -2px; width: 4px; margin-left: -2px; background: #fff; box-shadow: 0 0 4px #000; }
.golf-ctl { display: grid; grid-template-columns: auto 1fr auto; gap: 8px; align-items: center; }
.golf-ctl .grp { display: flex; gap: 4px; align-items: center; padding: 4px; border-radius: 14px; background: rgba(12, 20, 28, 0.62); }
.golf-ctl button { min-width: 44px; height: 44px; border-radius: 12px; background: rgba(255, 255, 255, 0.16); color: #fff; font: inherit; font-size: 18px; touch-action: manipulation; }
.golf-ctl .club { min-width: 86px; text-align: center; font-size: 14px; line-height: 1.2; }
.golf-ctl .club small { display: block; font-size: 12px; opacity: 0.85; }
.golf-ctl .swing { height: 56px; padding: 0 18px; border-radius: 16px; background: #2fae5f; box-shadow: 0 4px 0 #1d7a40; font-size: 18px; justify-self: stretch; }
.golf-ctl .swing.live { background: #ff8a3d; box-shadow: 0 4px 0 #b65a1e; }
.golf-ctl button:disabled { opacity: 0.4; }
`;

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
const circle = (c, r, n = 24) => Array.from({ length: n }, (_, i) => [c[0] + Math.cos((i / n) * Math.PI * 2) * r, c[1] + Math.sin((i / n) * Math.PI * 2) * r]);
const outline = (s) => (s.r != null ? circle(s.c, s.r) : s.p);
// A flat piece of ground from [x, z] points, facing up.
function flat(points, y) {
  const g = new THREE.ShapeGeometry(new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, -z))));
  g.rotateX(-Math.PI / 2);
  g.translate(0, y, 0);
  return g;
}
// The same piece laid over the hills: cut into triangles no longer than
// `edge` metres, each corner at the ground's height there (plus `lift`).
function drape(geo, hole, lift, edge = 2) {
  const src = geo.index ? geo.toNonIndexed() : geo;
  let p = Array.from(src.attributes.position.array);
  if (src !== geo) src.dispose();
  geo.dispose();
  const longest = (a) => { let m = 0; for (let i = 0; i < a.length; i += 9) for (const [u, v] of [[0, 3], [3, 6], [6, 0]]) m = Math.max(m, Math.hypot(a[i + u] - a[i + v], a[i + u + 2] - a[i + v + 2])); return m; };
  for (let n = 0; n < 8 && longest(p) > edge; n++) {
    const q = [];
    for (let i = 0; i < p.length; i += 9) {
      const A = [p[i], 0, p[i + 2]], B = [p[i + 3], 0, p[i + 5]], C = [p[i + 6], 0, p[i + 8]];
      const mid = (a, b) => [(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2];
      const ab = mid(A, B), bc = mid(B, C), ca = mid(C, A);
      q.push(...A, ...ab, ...ca, ...ab, ...B, ...bc, ...ca, ...bc, ...C, ...ab, ...bc, ...ca);
    }
    p = q;
  }
  // Shaded by which way the ground faces (the sun low in the east), so the hills read.
  const shade = new Float32Array(p.length);
  for (let i = 0; i < p.length; i += 3) {
    p[i + 1] = heightAt(hole, p[i], p[i + 2]) + lift;
    const [gx, gz] = slopeAt(hole, p[i], p[i + 2]);
    shade[i] = shade[i + 1] = shade[i + 2] = Math.max(0.68, Math.min(1.2, 1 + gx * 1.5 + gz * 0.8));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(shade, 3));
  return g;
}
const realM = (d) => Math.round(d * REAL);

// game: { interior, wallet, sfx, clerk, camera, toast(msg), storage? }.
export function createScreenGolf(game) {
  if (!document.getElementById('golf-css')) {
    const s = el('style');
    s.id = 'golf-css';
    s.textContent = STYLE;
    document.head.append(s);
  }
  const storage = game.storage || globalThis.localStorage;
  const panel = el('div', 'sheet golf-panel');
  panel.hidden = true;
  const hud = el('div', 'golf-hud');
  hud.hidden = true;
  const root = document.getElementById('hud') || document.body;
  root.append(panel, hud);

  const holes = screenCourse();
  const PAR = coursePar(holes);
  let round = null; // { seed, i (hole index), scores: [], shots: [[…]…], at, strokes }
  let playing = false;
  let view = null; // the hole built in 3D
  let s = null; // this shot: { mode, aim, club, power, p (gauge), anim… }
  let aimHold = 0, msgUntil = 0, clock = 0;

  const best = () => { const n = +(storage?.getItem('mk.golfBest') || 0); return n > 0 ? n : null; };
  const inside = () => game.interior?.store?.workshop === 'golf';
  const hole = () => holes[round.i];
  const wind = () => windFor(round.seed, hole().no);
  const vsPar = (n, par) => (n === par ? 'E' : n > par ? '+' + (n - par) : '' + (n - par));

  // ---- The desk panel ----
  function frame(title) {
    const x = el('button', 'sheet-x', '✕');
    x.setAttribute('aria-label', t('golf.close'));
    x.onclick = close;
    panel.replaceChildren(x, el('h3', null, title));
    panel.hidden = false;
    panel.scrollTop = 0;
  }
  function close() { panel.hidden = true; }
  function button(cls, text, fn) {
    const b = el('button', cls, text);
    b.onclick = fn;
    return b;
  }
  function openDesk() {
    if (playing) return;
    frame('⛳ ' + t('golf.title'));
    panel.append(el('p', 'order-hint', t('golf.intro')));
    const b = best();
    panel.append(el('p', 'order-hint', b ? t('golf.best', { n: b, d: vsPar(b, PAR) }) : t('golf.bestNone')));
    if (round) {
      panel.append(el('p', 'order-hint', t('golf.onHole', { n: hole().no })));
      panel.append(button('primary big', '▶ ' + t('golf.resume'), () => { close(); play(); }));
      panel.append(button('chip big', t('golf.newRound', { n: won(GOLF_FEE) }), () => pay()));
    } else panel.append(button('primary big', '⛳ ' + t('golf.start', { n: won(GOLF_FEE) }), () => pay()));
  }
  function pay() {
    if (game.wallet.coins < GOLF_FEE) { game.toast(t('golf.poor', { n: won(GOLF_FEE) })); return; }
    game.wallet.confirm(GOLF_FEE, NOTE, () => {
      if (!game.wallet.spend(GOLF_FEE, NOTE, { ask: false })) return;
      game.sfx?.tock?.(0.6, 1200);
      did('golf');
      round = { seed: (Date.now() % 2147483647) | 0, op: game.wallet.lastOp || null, i: 0, scores: [], shots: [[]], at: null, strokes: 0 };
      close();
      play();
    });
  }
  function showCard() {
    xpPlay('golf');
    frame('⛳ ' + t('golf.card'));
    const table = el('table', 'golf-card');
    const row = (cells, tag = 'td') => { const tr = el('tr'); for (const c of cells) { const td = el(tag, c.cls, c.text ?? c); tr.append(td); } return tr; };
    table.append(row([t('golf.holeHead'), ...holes.map((h) => h.no), t('golf.total')], 'th'));
    table.append(row([t('golf.parHead'), ...holes.map((h) => h.par), PAR]));
    const total = round.scores.reduce((a, b) => a + b, 0);
    table.append(row([t('golf.me'), ...round.scores.map((n, i) => ({ text: n, cls: n < holes[i].par ? 'under' : n > holes[i].par ? 'over' : '' })), total]));
    panel.append(table);
    panel.append(el('p', 'order-hint', t('golf.result', { n: total, d: vsPar(total, PAR) })));
    const b = best();
    if (!b || total < b) {
      try { storage?.setItem('mk.golfBest', String(total)); } catch { /* storage blocked */ }
      panel.append(el('p', 'order-hint', '🏆 ' + t('golf.newBest')));
      game.sfx?.reveal?.(true);
    }
    round = null;
    panel.append(button('primary big', t('golf.again', { n: won(GOLF_FEE) }), () => pay()));
    panel.append(button('chip big', t('golf.close'), close));
  }

  // ---- The hole in 3D ----
  function buildView(h) {
    dropView();
    const scene = game.interior?.scene;
    if (!scene) return;
    const g = new THREE.Group();
    g.position.set(OFF.x, 0, OFF.z);
    const mats = [], geos = [];
    const mesh = (geo, color, o = {}) => {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, ...o }));
      mats.push(m.material); geos.push(geo);
      g.add(m);
      return m;
    };
    const xs = h.bounds.map((p) => p[0]), zs = h.bounds.map((p) => p[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
    const far = new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2).translate(cx, -0.06, cz);
    mesh(far, COL.ob);
    // The ground past the ropes rolls on a little way, so the hills don't end in a step.
    const x0 = Math.min(...xs) - 30, x1 = Math.max(...xs) + 30, z0 = Math.min(...zs) - 30, z1 = Math.max(...zs) + 30;
    const lit = { vertexColors: true };
    mesh(drape(flat([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], 0), h, -0.03, 4), COL.ob, lit);
    mesh(drape(flat(h.bounds, 0), h, LIFT.rough, 3), COL.rough, lit);
    for (const sh of h.shapes) mesh(drape(flat(outline(sh), 0), h, LIFT[sh.k] ?? 0.06), COL[sh.k], lit);
    // Which way a putt will break: small arrows pointing downhill on the green.
    const green = h.shapes.find((q) => q.k === 'green');
    {
      const pos = [];
      for (let x = -green.r + 1; x < green.r; x += 1.6) for (let z = -green.r + 1; z < green.r; z += 1.6) {
        if (Math.hypot(x, z) > green.r - 0.6) continue;
        const ax = green.c[0] + x, az = green.c[1] + z;
        const [px, pz] = pullAt(h, ax, az, 'green'), len = Math.hypot(px, pz);
        if (len < 0.07) continue; // (flat here)
        const dx = px / len, dz = pz / len, a = Math.min(0.42, 0.2 + len * 0.5), w = 0.11, y = heightAt(h, ax, az) + LIFT.mark - 0.05;
        pos.push(ax + dx * a, y, az + dz * a, ax - dx * a * 0.5 - dz * w, y, az - dz * a * 0.5 + dx * w, ax - dx * a * 0.5 + dz * w, y, az - dz * a * 0.5 - dx * w);
      }
      if (pos.length) {
        const ag = new THREE.BufferGeometry();
        ag.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        mesh(ag, '#ffffff', { transparent: true, opacity: 0.45, side: THREE.DoubleSide });
      }
    }
    // Trees: one instanced cone and trunk each.
    const cone = new THREE.ConeGeometry(1, 1, 7), trunk = new THREE.CylinderGeometry(0.5, 0.6, 1, 6);
    const leafMat = new THREE.MeshLambertMaterial({ color: '#ffffff' }), trunkMat = new THREE.MeshLambertMaterial({ color: '#6b4a2f' });
    const leaves = new THREE.InstancedMesh(cone, leafMat, h.trees.length), trunks = new THREE.InstancedMesh(trunk, trunkMat, h.trees.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c3 = new THREE.Color();
    h.trees.forEach(([x, z, th], i) => {
      const ty = heightAt(h, x, z);
      leaves.setMatrixAt(i, m4.compose(new THREE.Vector3(x, ty + 0.5 + th * 0.5, z), q, new THREE.Vector3(th * 0.34, th, th * 0.34)));
      leaves.setColorAt(i, c3.set(i % 3 === 0 ? '#2f6e3a' : i % 3 === 1 ? '#3b8246' : '#275c33'));
      trunks.setMatrixAt(i, m4.compose(new THREE.Vector3(x, ty + 0.3, z), q, new THREE.Vector3(0.24, 0.6, 0.24)));
    });
    g.add(leaves, trunks);
    mats.push(leafMat, trunkMat); geos.push(cone, trunk);
    // The pin: a cup, a pole and a flag (drawn thicker from far away).
    const pinY = heightAt(h, h.pin[0], h.pin[1]);
    mesh(new THREE.CircleGeometry(CUP_R, 16).rotateX(-Math.PI / 2).translate(h.pin[0], pinY + LIFT.mark - 0.06, h.pin[1]), '#1a2a1c');
    const pole = mesh(new THREE.CylinderGeometry(0.025, 0.025, 2, 6).translate(0, 1, 0), '#f4f4f4');
    pole.position.set(h.pin[0], pinY, h.pin[1]);
    const flag = mesh(new THREE.PlaneGeometry(0.6, 0.36).translate(0.3, 1.8, 0), '#ff4d5e', { side: THREE.DoubleSide });
    flag.position.copy(pole.position);
    // The ball, its trail, the aim line and where the shot should land.
    const ball = mesh(new THREE.SphereGeometry(BALL_R, 12, 10), '#ffffff');
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(3 * 1400), 3));
    const trail = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.7 }));
    trail.frustumCulled = false;
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(3 * AIM_PTS), 3));
    const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: '#fff07a' }));
    line.frustumCulled = false;
    g.add(trail, line);
    mats.push(trail.material, line.material); geos.push(trailGeo, lineGeo);
    const ring = mesh(new THREE.RingGeometry(0.55, 0.8, 28).rotateX(-Math.PI / 2), '#fff07a', { transparent: true, opacity: 0.85, side: THREE.DoubleSide });
    g.traverse((o) => { o.frustumCulled = false; });
    scene.add(g);
    const sky = scene.background;
    scene.background = new THREE.Color(COL.sky);
    view = { g, scene, sky, ball, pole, flag, trail, trailGeo, line, lineGeo, ring, mats, geos, leaves, trunks, cam: new THREE.Vector3(), look: new THREE.Vector3(), fresh: true };
  }
  function dropView() {
    if (!view) return;
    view.scene.remove(view.g);
    view.scene.background = view.sky;
    for (const m of view.mats) m.dispose();
    for (const g of view.geos) g.dispose();
    view.leaves.dispose(); view.trunks.dispose();
    view = null;
  }

  // ---- The HUD ----
  const ui = {};
  function buildHud() {
    const drag = el('div', 'golf-drag');
    let dragX = null;
    drag.onpointerdown = (e) => { if (s?.mode === 'aim') { dragX = e.clientX; drag.setPointerCapture?.(e.pointerId); } };
    drag.onpointermove = (e) => { if (dragX != null && s?.mode === 'aim') { s.aim += (e.clientX - dragX) * -0.0035 * (s.club === 'putter' ? 0.4 : 1); dragX = e.clientX; } };
    drag.onpointerup = drag.onpointercancel = () => { dragX = null; };
    ui.info = el('div', 'golf-box golf-info');
    ui.pin = el('div', 'golf-box golf-pin');
    const side = el('div', 'golf-box golf-side');
    const row = el('div', 'row');
    ui.wind = el('div', 'golf-wind');
    ui.windArrow = el('i', null, '↑');
    ui.windText = el('span');
    ui.wind.append('🚩', ui.windArrow, ui.windText);
    const x = el('button', 'golf-x', '✕');
    x.setAttribute('aria-label', t('golf.pause'));
    x.onclick = pause;
    row.append(ui.wind, x);
    ui.map = el('canvas', 'golf-map');
    ui.map.width = 110; ui.map.height = 170;
    side.append(row, ui.map);
    ui.msg = el('div', 'golf-msg');
    ui.msg.hidden = true;
    const bottom = el('div', 'golf-bottom');
    ui.hint = el('div', 'golf-hint');
    const gauge = el('div', 'golf-gauge');
    ui.fill = el('div', 'fill'); ui.sweet = el('div', 'sweet'); ui.want = el('div', 'want'); ui.needle = el('div', 'needle');
    ui.sweet.style.left = SWEET * 100 + '%';
    gauge.append(ui.fill, ui.sweet, ui.want, ui.needle);
    const ctl = el('div', 'golf-ctl');
    const aimGrp = el('div', 'grp'), clubGrp = el('div', 'grp');
    const hold = (b, dir) => {
      b.onpointerdown = (e) => { e.preventDefault(); aimHold = dir; if (s?.mode === 'aim') s.aim -= dir * 0.006; };
      b.onpointerup = b.onpointerleave = b.onpointercancel = () => { aimHold = 0; };
    };
    ui.left = el('button', null, '◀'); ui.right = el('button', null, '▶');
    ui.left.setAttribute('aria-label', t('golf.aimLeft')); ui.right.setAttribute('aria-label', t('golf.aimRight'));
    hold(ui.left, -1); hold(ui.right, 1);
    aimGrp.append(ui.left, ui.right);
    ui.clubPrev = button(null, '‹', () => stepClub(-1));
    ui.clubNext = button(null, '›', () => stepClub(1));
    ui.club = el('div', 'club');
    clubGrp.append(ui.clubPrev, ui.club, ui.clubNext);
    ui.swing = el('button', 'swing', t('golf.swing'));
    ui.swing.onpointerdown = (e) => { e.preventDefault(); tap(); };
    ctl.append(aimGrp, ui.swing, clubGrp);
    bottom.append(ui.hint, gauge, ctl);
    hud.replaceChildren(drag, ui.info, ui.pin, side, ui.msg, bottom);
  }
  function onKey(e) {
    if (!playing || e.repeat && (e.code === 'Space' || e.code === 'Enter')) return;
    if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); e.stopPropagation(); if (e.type === 'keydown') tap(); }
    else if (e.code === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); aimHold = e.type === 'keydown' ? -1 : 0; }
    else if (e.code === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); aimHold = e.type === 'keydown' ? 1 : 0; }
    else if (e.type === 'keydown' && e.code === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); stepClub(-1); }
    else if (e.type === 'keydown' && e.code === 'ArrowDown') { e.preventDefault(); e.stopPropagation(); stepClub(1); }
    else if (e.type === 'keydown' && e.code === 'Escape') pause();
  }
  function say(text, small, secs = 1.6) {
    ui.msg.replaceChildren(text, ...(small ? [el('small', null, small)] : []));
    ui.msg.hidden = false;
    msgUntil = clock + secs;
  }

  // ---- A shot ----
  const lieOf = (kind) => (SURFACES[kind] || SURFACES.rough).lie;
  // The clubs you may take here: the driver from the tee only, the putter on (or right by) the green.
  function clubsHere() {
    const onTee = round.strokes === 0, kind = surfaceAt(hole(), round.at.x, round.at.z);
    return CLUBS.filter((c) => (c.teeOnly ? onTee : true) && (c.id !== 'putter' || kind === 'green' || distToPin(hole(), round.at.x, round.at.z) < 9)).map((c) => c.id);
  }
  // Where the caddie points you: at the pin when it is in reach, else down the fairway.
  function caddieAim(reach) {
    const h = hole(), { x, z } = round.at;
    let target = h.pin;
    if (distToPin(h, x, z) > reach * 1.12) {
      // The furthest point of the fairway's middle line that this club reaches.
      let bestD = -1;
      for (let i = 1; i < h.line.length; i++) {
        const a = h.line[i - 1], b = h.line[i];
        for (let k = 0; k <= 10; k++) {
          const p = [a[0] + ((b[0] - a[0]) * k) / 10, a[1] + ((b[1] - a[1]) * k) / 10];
          const d = Math.hypot(p[0] - x, p[1] - z), left = Math.hypot(h.pin[0] - p[0], h.pin[1] - p[1]);
          if (d <= reach && left < distToPin(h, x, z) && d > bestD) { bestD = d; target = p; }
        }
      }
    }
    return Math.atan2(target[0] - x, target[1] - z);
  }
  function setShot() {
    const h = hole();
    const kind = surfaceAt(h, round.at.x, round.at.z);
    const club = pickClub(h, round.at.x, round.at.z, { onTee: round.strokes === 0 });
    s = { mode: 'aim', club, kind, aim: 0, power: 0, p: SWEET, dir: 1 };
    s.aim = caddieAim(reachOf(club, kind));
    if (view) view.fresh = true;
    paintHud();
  }
  const reachOf = (club, kind) => { const c = clubById(club); return c.id === 'putter' ? c.roll : c.carry * lieOf(kind) * 1.08; };
  function stepClub(d) {
    if (s?.mode !== 'aim') return;
    const list = clubsHere(), i = list.indexOf(s.club);
    s.club = list[Math.max(0, Math.min(list.length - 1, (i < 0 ? 0 : i) + d))];
    game.sfx?.tock?.(0.3, 700);
    paintHud();
  }
  // The gauge spot that would send this club to the pin (the caddie's mark), or null when out of reach.
  function wantSpot() {
    const d = distToPin(hole(), round.at.x, round.at.z);
    const c = clubById(s.club);
    const full = c.id === 'putter' ? c.roll : c.carry * lieOf(s.kind) / 0.92;
    if (d > full * 1.02) return null;
    return SWEET + powerFor(s.club, c.id === 'putter' ? d + 0.5 : d, s.kind) * (1 - SWEET);
  }
  function tap() {
    if (!playing || !s) return;
    if (s.mode === 'aim') { s.mode = 'power'; s.p = SWEET; game.sfx?.tock?.(0.5, 800); paintHud(); }
    else if (s.mode === 'power') {
      const power = (s.p - SWEET) / (1 - SWEET);
      if (power < 0.04) { s.mode = 'aim'; s.p = SWEET; paintHud(); return; } // (a slip: back to aiming)
      s.power = power; s.mode = 'accuracy'; game.sfx?.tock?.(0.5, 1000); paintHud();
    } else if (s.mode === 'accuracy') hit((s.p - SWEET) / 0.1);
  }
  function hit(off) {
    let miss = Math.max(-1, Math.min(1, off));
    if (Math.abs(miss) < 0.18) miss = 0; // on the line
    const shot = { club: s.club, aim: +s.aim.toFixed(4), power: +s.power.toFixed(3), miss: +miss.toFixed(3) };
    const from = { ...round.at };
    const r = simulateShot(hole(), from, shot, s.club === 'putter' ? undefined : wind());
    round.shots[round.i].push(shot);
    round.strokes += r.penalty ? 2 : 1;
    s = { ...s, mode: 'fly', r, from, t: 0, miss, heard: false };
    if (s.club === 'putter') game.sfx?.tock?.(0.7, 500); else { game.sfx?.castWhoosh?.(); game.sfx?.bump?.(0.6, 0.8); }
    if (miss === 0 && s.club !== 'putter') say(t('golf.r.nice'), null, 1.1);
    paintHud();
  }
  function landed() {
    const r = s.r, h = hole();
    if (r.holed) {
      const n = round.strokes;
      game.sfx?.plip?.();
      if (n <= h.par) game.sfx?.reveal?.(n < h.par);
      say(t('golf.s.' + scoreName(n, h.par)), t('golf.holeIn', { n }), 2.6);
      s.mode = 'done'; s.wait = 2.6;
      return;
    }
    if (r.kind === 'water') { game.sfx?.splash?.(0.7); say('💦 ' + t('golf.r.water'), t('golf.r.penalty')); }
    else if (r.kind === 'ob') say('🚫 ' + t('golf.r.ob'), t('golf.r.penalty'));
    else if (r.kind === 'green' && s.kind !== 'green') say('⛳ ' + t('golf.r.green'), t('golf.left', { n: leftText(distToPin(h, r.end.x, r.end.z)) }));
    else if (r.kind === 'bunker') say('🏖️ ' + t('golf.r.bunker'));
    else if (r.kind === 'rough' && s.club !== 'putter') say(t('golf.r.rough'));
    if (round.strokes >= maxStrokes(h.par)) {
      round.strokes = maxStrokes(h.par);
      say(t('golf.r.pickup'), t('golf.holeIn', { n: round.strokes }), 2.4);
      s.mode = 'done'; s.wait = 2.4;
      return;
    }
    round.at = { ...r.end };
    s.mode = 'rest'; s.wait = 1.3;
  }
  function nextHole() {
    round.scores.push(round.strokes);
    if (round.i >= holes.length - 1) { stop(); showCard(); return; }
    round.i++; round.strokes = 0; round.at = null; round.shots.push([]);
    startHole();
  }
  function startHole() {
    const h = hole();
    round.at ||= { x: h.tee[0], z: h.tee[1] };
    buildView(h);
    setShot();
    if (round.strokes === 0) say(t('golf.hole', { n: h.no }), t('golf.parLen', { p: h.par, m: realM(h.length) }), 2);
  }
  // A putt's distance reads better to the decimal.
  const leftText = (d) => (d < 2.5 ? (d * REAL).toFixed(1) : String(realM(d)));

  function paintHud() {
    if (!playing || !s) return;
    const h = hole(), total = round.scores.reduce((a, b) => a + b, 0), parSoFar = holes.slice(0, round.i).reduce((a, q) => a + q.par, 0);
    ui.info.replaceChildren(el('b', null, t('golf.hole', { n: h.no }) + ' · ' + t('golf.par', { n: h.par })), el('div', null, t('golf.stroke', { n: round.strokes + 1 }) + (round.i ? ' · ' + vsPar(total, parSoFar) : '')));
    const d = distToPin(h, round.at.x, round.at.z);
    ui.pin.replaceChildren('⛳ ' + leftText(d) + ' m', el('small', null, t('golf.lie.' + (s.kind === 'ob' ? 'rough' : s.kind))));
    const c = clubById(s.club);
    ui.club.replaceChildren(t('golf.club.' + c.id), el('small', null, c.id === 'putter' ? '⛳' : realM(c.carry * lieOf(s.kind)) + ' m'));
    const aiming = s.mode === 'aim';
    for (const b of [ui.left, ui.right, ui.clubPrev, ui.clubNext]) b.disabled = !aiming;
    ui.swing.disabled = !(aiming || s.mode === 'power' || s.mode === 'accuracy');
    ui.swing.classList.toggle('live', s.mode === 'power' || s.mode === 'accuracy');
    ui.hint.textContent = aiming ? t('golf.hint.aim') : s.mode === 'power' ? t('golf.hint.power') : s.mode === 'accuracy' ? t('golf.hint.acc') : '';
    const want = aiming || s.mode === 'power' ? wantSpot() : null;
    ui.want.hidden = want == null;
    if (want != null) ui.want.style.left = want * 100 + '%';
    const w = s.club === 'putter' ? { x: 0, z: 0 } : wind();
    ui.windText.textContent = (Math.hypot(w.x, w.z) * REAL).toFixed(1) + ' m/s';
    paintGauge();
  }
  function paintGauge() {
    ui.needle.style.left = s.p * 100 + '%';
    ui.fill.style.width = (s.mode === 'power' ? s.p : s.mode === 'accuracy' || s.mode === 'fly' ? SWEET + s.power * (1 - SWEET) : 0) * 100 + '%';
  }
  function paintMap(ballAt) {
    const h = hole(), c = ui.map, g = c.getContext('2d');
    const xs = h.bounds.map((p) => p[0]), zs = h.bounds.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    const k = Math.min((c.width - 8) / (x1 - x0), (c.height - 8) / (z1 - z0));
    const ox = (c.width - (x1 - x0) * k) / 2, oz = (c.height - (z1 - z0) * k) / 2;
    // The pin at the top; east on the left, as you see it facing down the hole.
    const P = (x, z) => [ox + (x1 - x) * k, oz + (z1 - z) * k];
    g.clearRect(0, 0, c.width, c.height);
    const fill = (pts, color) => { g.fillStyle = color; g.beginPath(); pts.forEach(([x, z], i) => { const [px, py] = P(x, z); if (i) g.lineTo(px, py); else g.moveTo(px, py); }); g.fill(); };
    fill(h.bounds, COL.rough);
    for (const sh of h.shapes) fill(outline(sh), COL[sh.k]);
    if (s?.mode === 'aim' || s?.mode === 'power' || s?.mode === 'accuracy') {
      const reach = s.club === 'putter' ? Math.min(distToPin(h, round.at.x, round.at.z) + 1, 14) : clubById(s.club).carry * lieOf(s.kind);
      const [ax, ay] = P(round.at.x, round.at.z), [bx, by] = P(round.at.x + Math.sin(s.aim) * reach, round.at.z + Math.cos(s.aim) * reach);
      g.strokeStyle = '#fff07a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
    }
    const [fx, fy] = P(h.pin[0], h.pin[1]);
    g.fillStyle = '#ff4d5e'; g.fillRect(fx - 1, fy - 7, 2, 7); g.fillRect(fx, fy - 7, 5, 3);
    const [px, py] = P(ballAt.x, ballAt.z);
    g.fillStyle = '#fff'; g.beginPath(); g.arc(px, py, 2.6, 0, Math.PI * 2); g.fill();
  }

  // ---- Each frame (main.js calls camera(dt) after its own camera) ----
  let mapClock = 0;
  function camera(dt) {
    if (!playing || !view || !s) return;
    dt = Math.min(dt, 0.1);
    clock += dt;
    if (!ui.msg.hidden && clock > msgUntil) ui.msg.hidden = true;
    const h = hole();
    let bx = round.at.x, bz = round.at.z, by = heightAt(h, bx, bz);
    if (s.mode === 'aim') {
      if (aimHold) s.aim -= aimHold * dt * (s.club === 'putter' ? 0.25 : 0.7);
    } else if (s.mode === 'power') {
      s.p += GAUGE_SPEED * dt;
      if (s.p >= 1) { s.p = 1; s.power = 1; s.mode = 'accuracy'; paintHud(); }
      paintGauge();
    } else if (s.mode === 'accuracy') {
      s.p -= GAUGE_SPEED * dt;
      if (s.p <= 0) { s.p = 0; hit(-1); }
      paintGauge();
    } else if (s.mode === 'fly') {
      s.t += dt;
      const path = s.r.path, f = Math.min(path.length - 1, s.t * 30), i = Math.floor(f), j = Math.min(path.length - 1, i + 1), u = f - i;
      bx = path[i][0] + (path[j][0] - path[i][0]) * u; by = path[i][1] + (path[j][1] - path[i][1]) * u; bz = path[i][2] + (path[j][2] - path[i][2]) * u;
      if (!s.heard && i > 4 && by <= heightAt(h, bx, bz) + 0.001) { s.heard = true; if (s.club !== 'putter') game.sfx?.bump?.(0.3, 0.5); }
      const arr = view.trailGeo.attributes.position.array, n = Math.min(i + 1, 1399);
      for (let k = 0; k < n; k++) { arr[k * 3] = path[k][0]; arr[k * 3 + 1] = path[k][1] + BALL_R + 0.1; arr[k * 3 + 2] = path[k][2]; }
      arr[n * 3] = bx; arr[n * 3 + 1] = by + BALL_R + 0.1; arr[n * 3 + 2] = bz;
      view.trailGeo.setDrawRange(0, n + 1);
      view.trailGeo.attributes.position.needsUpdate = true;
      if (f >= path.length - 1) { s.ball = { x: bx, z: bz }; landed(); }
    } else if (s.mode === 'rest' || s.mode === 'done') {
      const e = s.r.holed || !s.r.penalty ? (s.r.holed ? { x: h.pin[0], z: h.pin[1] } : s.ball || s.r.end) : s.ball;
      bx = e.x; bz = e.z; by = heightAt(h, bx, bz);
      s.wait -= dt;
      if (s.wait <= 0) { if (s.mode === 'done') { nextHole(); return; } setShot(); return; }
    }
    // The ball, the pin and the marks.
    const flying = s.mode === 'fly' || s.mode === 'rest' || s.mode === 'done';
    view.trail.visible = flying;
    view.ball.visible = !(s.mode === 'done' && s.r?.holed);
    view.ball.position.set(bx, by + BALL_R + 0.1, bz); // (on top of the grass's lift)
    const aimed = !flying;
    view.line.visible = view.ring.visible = aimed;
    const dirX = Math.sin(s.aim), dirZ = Math.cos(s.aim);
    if (aimed) {
      const c = clubById(s.club), putt = c.id === 'putter';
      const power = s.mode === 'accuracy' ? s.power : s.mode === 'power' ? Math.max(0.05, (s.p - SWEET) / (1 - SWEET)) : 1;
      const d = putt ? Math.min(c.roll * power * power, s.mode === 'aim' ? distToPin(h, bx, bz) + 1 : 99) : c.carry * lieOf(s.kind) * power;
      const arr = view.lineGeo.attributes.position.array;
      for (let k = 0; k < AIM_PTS; k++) {
        const x = bx + (dirX * d * k) / (AIM_PTS - 1), z = bz + (dirZ * d * k) / (AIM_PTS - 1);
        arr[k * 3] = x; arr[k * 3 + 1] = heightAt(h, x, z) + LIFT.mark; arr[k * 3 + 2] = z;
      }
      view.lineGeo.attributes.position.needsUpdate = true;
      view.ring.position.set(bx + dirX * d, heightAt(h, bx + dirX * d, bz + dirZ * d) + LIFT.mark, bz + dirZ * d);
      view.ring.scale.setScalar(putt ? 0.3 : 1 + d / 40);
    }
    // The camera: behind the ball on the aim line; following the ball in the air.
    const putt = s.club === 'putter';
    const back = putt ? 3.2 : 5.5, up = putt ? 1.7 : 2.4;
    const want = new THREE.Vector3(), look = new THREE.Vector3();
    if (!flying) {
      const ahead = putt ? 4 : 14;
      want.set(round.at.x - dirX * back, by + up, round.at.z - dirZ * back);
      look.set(round.at.x + dirX * ahead, (by + heightAt(h, round.at.x + dirX * ahead, round.at.z + dirZ * ahead)) / 2 + 0.4, round.at.z + dirZ * ahead);
    } else {
      const fromD = Math.hypot(bx - s.from.x, bz - s.from.z);
      const lag = putt ? Math.min(fromD, 2) : Math.min(fromD * 0.85, 9);
      const startY = heightAt(h, s.from.x, s.from.z);
      want.set(bx - dirX * (lag + (putt ? 3 : 2)), startY + up + Math.max(0, by - startY) * 0.55 + (putt ? 0 : Math.min(fromD * 0.05, 2)), bz - dirZ * (lag + (putt ? 3 : 2)));
      look.set(bx, by + 0.2, bz);
    }
    want.y = Math.max(want.y, heightAt(h, want.x, want.z) + 1.1); // (never inside a hill)
    const ease = view.fresh ? 1 : 1 - Math.exp(-dt * (flying ? 5 : 8));
    view.fresh = false;
    view.cam.lerp(want, ease); view.look.lerp(look, ease);
    view.cam.y = Math.max(view.cam.y, heightAt(h, view.cam.x, view.cam.z) + 0.7);
    const cam = game.camera;
    cam.position.set(OFF.x + view.cam.x, view.cam.y, OFF.z + view.cam.z);
    cam.lookAt(OFF.x + view.look.x, view.look.y, OFF.z + view.look.z);
    // Small things stay visible from far away.
    const dBall = Math.hypot(view.cam.x - bx, view.cam.y - by, view.cam.z - bz), dPin = Math.hypot(view.cam.x - h.pin[0], view.cam.z - h.pin[1]);
    view.ball.scale.setScalar(Math.max(1, dBall / 9));
    const ps = Math.max(1, dPin / 18);
    view.pole.scale.set(ps, Math.max(1, Math.min(2.2, dPin / 30)), ps);
    view.flag.scale.setScalar(Math.max(1, Math.min(2.2, dPin / 30)));
    view.flag.rotation.y = Math.atan2(view.cam.x - h.pin[0], view.cam.z - h.pin[1]) + Math.PI / 2;
    // The wind arrow, turned to how you face; the map, a few times a second.
    const w = wind();
    ui.windArrow.style.transform = `rotate(${Math.atan2(-(w.x * dirZ - w.z * dirX), w.x * dirX + w.z * dirZ)}rad)`;
    ui.wind.style.visibility = putt ? 'hidden' : '';
    mapClock -= dt;
    if (mapClock <= 0) { mapClock = 0.15; paintMap({ x: bx, z: bz }); }
  }

  // ---- In and out ----
  function play() {
    if (playing || !round || !inside()) return;
    playing = true;
    if (!ui.info) buildHud();
    hud.hidden = false;
    document.body.classList.add('in-golf');
    addEventListener('keydown', onKey, true);
    addEventListener('keyup', onKey, true);
    startHole();
  }
  function stop() {
    if (!playing) return;
    playing = false;
    aimHold = 0;
    hud.hidden = true;
    document.body.classList.remove('in-golf');
    removeEventListener('keydown', onKey, true);
    removeEventListener('keyup', onKey, true);
    dropView();
    s = null;
  }
  // ✕: back to the room; the round waits at the desk (a shot in the air counts where it landed).
  function pause() {
    if (!playing) return;
    if (s?.mode === 'fly' || s?.mode === 'rest') { if (!s.r.penalty && !s.r.holed) round.at = { ...s.r.end }; }
    if (s?.mode === 'done' || (s?.mode === 'fly' && s.r.holed)) {
      round.scores.push(round.strokes);
      if (round.i >= holes.length - 1) { stop(); showCard(); return; }
      round.i++; round.strokes = 0; round.at = null; round.shots.push([]);
    }
    stop();
    game.toast(t('golf.paused'));
  }

  // What the button does where I stand ({ key, label, run }), or null.
  function action(p) {
    if (playing || !inside()) return null;
    const c = game.clerk?.ch?.root?.position;
    const bays = game.interior?.stations?.golfBays || [];
    const atDesk = c && Math.hypot(p.x - c.x, p.z - c.z) < 3;
    const atBay = bays.some((b) => Math.hypot(p.x - b.x, p.z - b.z) < 1.7);
    if (!atDesk && !atBay) return null;
    if (atBay && round) return { key: 'golf-play', label: '⛳ ' + t('golf.resume'), run: play };
    return { key: 'golf-desk', label: '⛳ ' + t('golf.open'), run: () => { if (atDesk) game.clerk?.ch?.wave?.(); openDesk(); } };
  }

  return {
    get open() { return !panel.hidden || playing; },
    get playing() { return playing; },
    close() { if (playing) pause(); close(); },
    enter() {}, // (the room is built by core/golf-room.js)
    leave() { stop(); close(); },
    action, camera, openDesk, play, tap,
    // For tests: where the round is, and a shot played without the gauge.
    state: () => (round ? { hole: hole().no, par: hole().par, strokes: round.strokes, scores: [...round.scores], at: round.at && { ...round.at }, mode: s?.mode || null, club: s?.club || null, aim: s?.aim ?? null, playing, pin: [...hole().pin], want: s && playing ? wantSpot() : null } : { playing, best: best() }),
    shoot(power, miss = 0, aim = null, club = null) { if (!playing || s?.mode !== 'aim') return false; if (club) s.club = club; if (aim != null) s.aim = aim; s.power = power; s.mode = 'accuracy'; hit(miss); return true; },
    skip(secs = 30) { for (let i = 0; i < secs * 30 && playing && s?.mode !== 'aim'; i++) camera(1 / 30); },
  };
}
