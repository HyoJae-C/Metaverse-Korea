// 「눈 떼지 마」 (core/escape-mannequin-rules.js), the mall itself: a picture of
// its own over the game, seen through my own eyes. A mannequin stands still
// while anyone of the team has it on screen, and takes one step when nobody has.
//   createStage({ host, puzzle, at, T, look, sfx, tell, id, mates, onProgress }) → a stage
//     host: where its page goes; puzzle: the clue; at: how many of STEPS are done;
//     tell(what, arg): a step, to the server; mates(): my team in here ([{ id, name, look, mq }])
//   stage.sync(at): what the server knows; stage.mq: what the others need of me; stage.outro(done); stage.dispose()
// Who does what in a team: one player's browser (the smallest id) moves the
// mannequins, and all of them work out the rest from the same facts: where
// everyone stands and looks (each sends their own), and what hands have
// changed (`hands`: the newest wins). Alone it is all me.
// Parts: -floor.js (the plan and the steps), -back.js and -deep.js (steps 4 to 12),
// -decor.js (the rooms' look), -figure.js, -wear.js, -sound.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createCharacter } from '../core/character.js';
import { STEPS } from '../core/escape-mannequin-rules.js';
import { createRules, clear, inHall, at, BOXES, RACKS, PAD, COUNTER, STILL, START, CRANK, HOMES, MARKS } from './escape-mannequin-floor.js';
import { createMannequin, litOutward } from './escape-mannequin-figure.js';
import { sound, wake, sleep } from './escape-mannequin-sound.js';
import { createBack } from './escape-mannequin-back.js';
import { decorate, garment, CUTS, DYES, signs } from './escape-mannequin-decor.js';
import './escape-mannequin.css';

const DIM = 0.68; // (a mall with its lights off: Yozi found it too bright)
const TALL = 2.3, EYE = 1.08, clamp = (a, lo, hi) => Math.max(lo, Math.min(hi, a));
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
// Where I stand when I come (back) into a game with so many steps done: [x, z, the way I look].
const SPAWN = [...Array(5).fill([START.x, START.z, Math.PI / 2]), [3.5, 1.3, Math.PI], [5, -4.6, 0.6], [5, -4.6, 0.6], [12.5, 1.4, Math.PI], [11, -2.5, 2.4], [11, -2.5, 2.4], [12, -3.6, -1.5], [10.5, -8.2, 2.6],
  [14.4, -15.2, -2.4], [14.4, -15.2, -2.4], [7, -18, -1.57], [7, -18, -1.57], [3, -23.1, Math.PI], [12, -31.2, -1.57], [2, -32, -1.57]];
const fovOf = (aspect) => (aspect >= 1 ? 60 : 78);

export async function createStage({ host, puzzle, at: at0 = 0, T, look = {}, sfx = null, tell, id = 'me', mates = () => [], onProgress = () => {}, onWalk = () => {} }) {
  const TOUCH = matchMedia('(pointer: coarse)').matches;
  // ---- the page
  const root = el('div', 'mq'), cv = el('canvas', 'mq-view'), edge = el('div', 'mq-edge'), ui = el('div', 'mq-ui');
  const sayEl = el('div', 'mq-say'), itemEl = el('div', 'mq-item'), actEl = el('button', 'mq-act'), bar = el('div', 'mq-bar'), fill = el('i'), colours = el('div', 'mq-colours'), joints = el('div', 'mq-joints'), about = el('button', 'mq-about', T('ui.turn')), keysEl = el('div', 'mq-keys', T(TOUCH ? 'ui.touch' : 'ui.keys')), stickEl = el('div', 'mq-stick'), knob = el('i');
  sayEl.setAttribute('role', 'status'); bar.append(fill); stickEl.append(knob); bar.hidden = joints.hidden = colours.hidden = actEl.hidden = stickEl.hidden = true;
  const TEES = ['#d6453a', '#e8b93a', '#3f9a5a', '#3f73c9'];
  TEES.forEach((c, i) => { const b = el('button'); b.style.setProperty('--c', c); b.setAttribute('aria-label', T('ui.colour.' + i)); colours.append(b); });
  [0, 1, 2].forEach((j) => joints.append(el('button', null, T('ui.joint.' + j))));
  ui.append(itemEl, sayEl, bar, actEl, colours, joints, about, keysEl, stickEl); root.append(cv, edge, ui); host.append(root);
  // The game's own two switches, pressed for me (the settings rest behind the mall).
  const ears = el('div', 'mq-ears'); ui.append(ears);
  for (const [icon, id] of [['🎵', 'music-btn'], ['🔊', 'sfx-btn']]) {
    const sw = document.getElementById(id), b = el('button', null, icon); if (!sw) continue;
    const show = () => b.setAttribute('aria-pressed', sw.getAttribute('aria-pressed'));
    b.setAttribute('aria-label', sw.querySelector('.setting-label')?.textContent || icon); show();
    b.onclick = () => { sw.click(); show(); setTimeout(show, 300); }; ears.append(b); // (the music takes a moment)
  }
  setTimeout(() => { keysEl.classList.add('gone'); }, 25000);

  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: !TOUCH, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, TOUCH ? 1.5 : 1.75)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = DIM;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x07080b); scene.fog = new THREE.Fog(0x07080b, 5, 17);
  const camera = new THREE.PerspectiveCamera(60, 1, 0.03, 40);
  function size() { const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = fovOf(camera.aspect); camera.updateProjectionMatrix(); }
  const watch = new ResizeObserver(size); watch.observe(root); size();

  const rules = createRules(puzzle), S = rules.s;
  const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
  const add = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.receiveShadow = true; scene.add(o); return o; };
  const boxAt = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

  // ---- the front of the mall: racks, hat boxes, the counter, the shutter
  const decor = decorate({ scene, TALL }), paint = signs(add);
  { // clothes racks: a rail on wheels, and real clothes on hangers, turned a little so their shape shows
    const metal = [], cloth = [];
    RACKS.forEach(([x, z], i) => {
      const near = (a, b) => at(x + a, z + b) === 'R', along = near(1, 0) || near(-1, 0) ? 0 : 1;
      metal.push(boxAt(along ? 0.04 : 1, 0.04, along ? 1 : 0.04, x, 1.55, z), boxAt(0.04, 1.55, 0.04, x - (along ? 0 : 0.47), 0.78, z - (along ? 0.47 : 0)), boxAt(along ? 0.06 : 1, 0.05, along ? 1 : 0.06, x, 0.09, z), boxAt(along ? 0.5 : 0.05, 0.05, along ? 0.05 : 0.5, x - (along ? 0 : 0.45), 0.05, z - (along ? 0.45 : 0)));
      for (let k = 0; k < 5; k++) { const a = -0.4 + k * 0.2, n = i * 5 + k, turn = (along ? Math.PI / 2 : 0) + (0.62 + ((n * 7) % 5) * 0.09) * (i % 2 ? 1 : -1); cloth.push(garment(CUTS[(n * 3 + i) % CUTS.length], DYES[(n * 5 + (i >> 1)) % DYES.length]).rotateY(turn).translate(x + (along ? 0 : a), 1.5, z + (along ? a : 0))); }
    });
    add(mergeGeometries(metal), new THREE.MeshPhongMaterial({ color: 0x9aa0a8, shininess: 60 })).castShadow = true; add(mergeGeometries(cloth), new THREE.MeshLambertMaterial({ vertexColors: true })).castShadow = true;
  }
  // hat boxes: round, each with its own colour band; the lid comes off
  const HUES = [0xb8443f, 0xd09a3a, 0x4f9560, 0x4474b4], lids = [];
  { const ped = [], tubs = [];
    for (const [x, z] of BOXES) { ped.push(boxAt(0.62, 0.34, 0.62, x, 0.17, z)); tubs.push(new THREE.CylinderGeometry(0.25, 0.25, 0.24, 18).translate(x, 0.46, z)); }
    add(mergeGeometries(ped), lam(0x6a4a38)).castShadow = true; add(mergeGeometries(tubs), lam(0xe9dfca)).castShadow = true;
    const lg = new THREE.CylinderGeometry(0.28, 0.28, 0.08, 18);
    BOXES.forEach(([x, z], i) => { const m = add(lg, lam(HUES[i % 4]), x, 0.6, z); m.castShadow = true; lids.push(m); });
  }
  add(boxAt(0.9, 0.8, 0.9, COUNTER[0], 0.4, COUNTER[1]), lam(0x8a5f43)).castShadow = true; add(boxAt(0.98, 0.05, 0.98, COUNTER[0], 0.81, COUNTER[1]), lam(0xe9dfca));
  add(new THREE.SphereGeometry(0.1, 14, 8, 0, 7, 0, Math.PI / 2), new THREE.MeshPhongMaterial({ color: 0xc9a24a, shininess: 90 }), COUNTER[0] + 0.24, 0.84, COUNTER[1] - 0.2);
  const torchThing = add(mergeGeometries([new THREE.CylinderGeometry(0.035, 0.035, 0.24, 10), new THREE.CylinderGeometry(0.06, 0.035, 0.08, 10).translate(0, 0.15, 0)]), new THREE.MeshPhongMaterial({ color: 0xd8b13a }), COUNTER[0] - 0.12, 0.88, COUNTER[1]); torchThing.rotation.z = Math.PI / 2;
  const slats = (n, w, x, z) => { const g = []; for (let i = 0; i < n; i++) g.push(boxAt(w, 0.15, 0.08, x, 0.09 + i * 0.17, z), boxAt(w, 0.02, 0.1, x, 0.17 + i * 0.17, z)); const o = new THREE.Group(), m = new THREE.Mesh(mergeGeometries(g), lam(0x9aa3ad)); m.castShadow = true; o.add(m); scene.add(o); return o; };
  const gate = slats(13, 2, 12.5, 17), shutter = slats(12, 3, 4, 3);
  const knobs = [];
  // 1: beside it a picture (four shirts, small to large) and four coloured buttons; the shirts themselves hang along the aisle
  const teeMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  [[5, 17.56, 0], [8.2, 20.44, Math.PI], [9.4, 17.56, 0], [15.44, 18.6, -Math.PI / 2]].forEach(([x, z, ry], i) => { const o = add(garment('tee', TEES[i], [0.75, 1, 1.3, 1.65][S.sizes[i]]), teeMat, x, 1.72, z); o.rotation.y = ry; });
  { const c = document.createElement('canvas'); c.width = 360; c.height = 200; const q = c.getContext('2d'); q.fillStyle = '#efe6cf'; q.fillRect(0, 0, 360, 200); q.fillStyle = '#2a2c31'; [0.42, 0.56, 0.74, 0.96].forEach((k, i) => { const x = [38, 106, 192, 297][i], u = 118 * k; q.beginPath(); [[-0.17, 0], [0.17, 0], [0.5, 0.24], [0.4, 0.42], [0.28, 0.34], [0.28, 1], [-0.28, 1], [-0.28, 0.34], [-0.4, 0.42], [-0.5, 0.24]].forEach(([a, b], n) => q[n ? 'lineTo' : 'moveTo'](x + a * u, 135 - u + b * u)); q.fill(); }); q.lineWidth = 7; q.strokeStyle = '#c33d31'; q.beginPath(); q.moveTo(30, 168); q.lineTo(325, 168); q.moveTo(305, 154); q.lineTo(328, 168); q.lineTo(305, 182); q.stroke();
    const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; add(boxAt(0.8, 0.48, 0.02, 11.05, 1.3, 17.51), lam(0x6a4a38)); add(new THREE.PlaneGeometry(0.72, 0.4), lam(0xffffff, { map: m }), 11.05, 1.3, 17.525); add(boxAt(0.72, 0.16, 0.03, 11.05, 0.97, 17.515), lam(0x2d2f35)); TEES.forEach((k, i) => knobs.push(add(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 14).rotateX(Math.PI / 2), lam(k, { emissive: k, emissiveIntensity: 0.25 }), 10.8 + i * 0.165, 0.97, 17.54))); }
  add(boxAt(3, 0.35, 1, 4, 2.13, 3), lam(0x5b6672));
  // the crank's box on the wall, the pad, and a cable on the floor from one to the other
  add(boxAt(0.4, 0.5, 0.16, CRANK[0] + 0.2, 0.85, 3.58), lam(0x3f6b55));
  const hole = add(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 10).rotateX(Math.PI / 2), lam(0x111111), CRANK[0] + 0.2, 0.85, 3.67);
  const crank = new THREE.Group(); crank.add(new THREE.Mesh(mergeGeometries([new THREE.CylinderGeometry(0.03, 0.03, 0.14, 8).rotateX(Math.PI / 2), boxAt(0.06, 0.26, 0.04, 0, 0.12, 0.07), new THREE.CylinderGeometry(0.035, 0.035, 0.14, 8).rotateX(Math.PI / 2).translate(0, 0.24, 0.15)]), new THREE.MeshPhongMaterial({ color: 0xc33d31, shininess: 60 })));
  crank.position.set(CRANK[0] + 0.2, 0.85, 3.7); crank.visible = false; scene.add(crank);
  const wire = lam(0x1c1d20, { emissive: 0xffb43a, emissiveIntensity: 0 });
  add(mergeGeometries([boxAt(0.06, 0.03, 0.75, CRANK[0] + 0.2, 0.015, 3.9), boxAt(1.26, 0.03, 0.06, 5.6, 0.015, 4.28), boxAt(0.06, 0.03, 2.3, 5, 0.015, 5.4), boxAt(0.7, 0.03, 0.06, 4.68, 0.015, 6.55)]), wire);
  const padMat = lam(0x9a7b28, { emissive: 0xffb43a, emissiveIntensity: 0.12 }), pad = add(new THREE.CylinderGeometry(0.42, 0.46, 0.08, 24), padMat, PAD[0], 0.05, PAD[1]);
  const lamp = add(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: 0x5a1a14 }), CRANK[0] + 0.2, 1.18, 3.66);
  add(mergeGeometries([0, 1, 2, 3].map((i) => new THREE.CylinderGeometry(0.05, 0.065, 1.85, 8).translate(2.95 + (i % 2) * 0.06, 1, 18.42 + i * 0.09))), lam(0x9c2f3f)); // the fitting room's curtain, open
  paint('피팅룸', 'FITTING ROOMS', 5, 1.95, 17.51, 0, 1.3); paint('모자 · 잡화', 'HATS & MORE', 15.49, 1.75, 13, -Math.PI / 2, 2.2); paint('여성복', 'WOMEN', 0.51, 1.8, 11.5, Math.PI / 2, 1.8); paint('창고', '관계자 외 출입 금지 · STAFF ONLY', 9.5, 1.7, 3.51, 0, 1.7, '#e0634c');

  // ---- light: almost none; one lamp over the counter; the torch
  const sky = new THREE.HemisphereLight(0x9fb0d0, 0x2a2c33, 0.5), tube = new THREE.PointLight(0xdfe9ff, 9, 9, 1.6), fit = new THREE.PointLight(0xffd9b0, 3, 5, 1.7); scene.add(sky, tube, fit);
  const torch = new THREE.SpotLight(0xfff0d2, 0, 15, 0.52, 0.55, 1.05); torch.castShadow = true; torch.shadow.mapSize.setScalar(TOUCH ? 512 : 1024); torch.shadow.bias = -0.002; torch.shadow.camera.near = 0.2; scene.add(torch, torch.target);
  const under = new THREE.PointLight(0xcfe0ff, 0, 2.2, 1.4); scene.add(under); // (the face, lit from below)

  // ---- everyone who looks: me first, then my team
  const [sx, sz, sy] = SPAWN[Math.min(at0, SPAWN.length - 1)];
  const p = { me: true, id, x: sx, z: sz, yaw: sy, pitch: 0.08, walk: 0, seat: false, carry: null, pos: camera.position, fr: new THREE.Frustum(), cam: camera };
  let V = [p]; const team = new Map(); // id → their view and their figure
  const pm = new THREE.Matrix4(), pt = new THREE.Vector3();
  const frame1 = (v) => { v.cam.updateMatrixWorld(); v.fr.setFromProjectionMatrix(pm.multiplyMatrices(v.cam.projectionMatrix, v.cam.matrixWorldInverse)); };
  const aimCam = (v) => { const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), c = Math.cos(v.pitch); v.cam.position.set(v.x + fx * 0.12, EYE, v.z + fz * 0.12); v.cam.lookAt(v.cam.position.x + fx * c, EYE - Math.sin(v.pitch), v.cam.position.z + fz * c); };
  // Has v the mannequin m on screen, or in the mirror on their screen?
  function sees(v, m) {
    if (Math.hypot(m.x - v.x, m.z - v.z) > 17) return false;
    for (const y of [0.35, 0.72, 1.0]) for (const o of [0, -0.2, 0.2]) {
      const a = Math.atan2(v.pos.x - m.x, v.pos.z - m.z); pt.set(m.x + Math.cos(a) * o, y, m.z - Math.sin(a) * o);
      if ((v.fr.containsPoint(pt) && clear(v.pos, pt, rules)) || back.mirrorSees(v, pt)) return true;
    }
    return false;
  }
  const seen = (m) => V.some((v) => sees(v, m)), iSee = (m) => sees(p, m);
  // Who a mannequin goes after: whoever is nearest (of those it can reach).
  const prey = (m) => { const d = (v) => Math.hypot(v.x - m.x, v.z - m.z), on = V.filter((v) => S.through || (v.z > 2.5 && inHall(v))); return (on.length ? on : V).reduce((a, b) => (d(b) < d(a) ? b : a)); };
  const touching = (m, v) => rules.near(m, v.x, v.z) && Math.hypot(m.x - v.x, m.z - v.z) < 1.75;

  // ---- people
  const men = S.men.map(() => createMannequin(look)), still = STILL.map(() => createMannequin(look));
  for (const m of [...men, ...still]) scene.add(m.root);
  // It never changes how it stands (Yozi): the same arms from first to last, only the place is another. Number 0 points, so its body
  // turns with the hat box until that is found. Right behind someone it faces them.
  function dress(i) {
    if (S.lamp) { back.stand(i); return; } // (they stand on the marks, or go to their posts)
    const m = S.men[i], b = BOXES[S.target], v = prey(m), d = Math.max(Math.abs(m.x - Math.round(v.x)), Math.abs(m.z - Math.round(v.z)));
    const close = d <= 1 && m.steps > 0, to = Math.atan2(v.x - m.x, v.z - m.z), points = i === 0 && !S.handle;
    if (points) m.ry = Math.atan2(b[0] - m.x, b[1] - m.z) + 0.52; else if (close) m.ry = to; else m.ry ??= -0.8;
    men[i].stand(m.x, m.z, m.ry, i ? 2 : 4, close ? to - m.ry || 1e-6 : 0); men[i].uFace.value = close && !m.calm ? 1 : 0;
  }
  const side = (x, z) => -Math.sin(Math.atan2(x - p.x, z - p.z) - p.yaw), far = (x, z) => Math.hypot(x - p.x, z - p.z);
  // One of them has a new place (moved here, or by the one who moves them).
  function moved(i, loud = true) { const m = S.men[i]; m.t = 0; m.fresh = true; m.calm = false; m.steps += 1; dress(i); if (loud) sound.step(side(m.x, m.z), far(m.x, m.z)); }

  // ---- what hands have changed, the same for the whole team: the newest wins
  // o: boxes opened, d: lockers opened (bits); f: right touches in the storeroom, l: the change last touched; m: the mirror's turns;
  // j: the joints; w: who wears what; r: [number, what was asked of whoever moves the mannequins]
  let hands = { v: 0, o: 0, d: 0, f: 0, l: 0, m: 0, j: [0, 0, 0], w: [null, null, null], r: [0, ''] }, asked = 0;
  const change = (fn) => { fn(hands); hands = { ...hands, v: hands.v + 1 }; showHands(); };
  function showHands() {
    lids.forEach((l, i) => { if ((hands.o >> i) & 1 && !l.off) { l.off = true; l.position.set(l.position.x + 0.3, 0.42, l.position.z + 0.16); l.rotation.z = -1.1; } });
    S.joints = hands.j; back.hands(hands); deep?.hands(hands);
    if (hands.r[0] !== asked) { asked = hands.r[0]; serve(hands.r[1]); }
  }
  const ask = (what) => change((h) => { h.r = [h.r[0] + 1, what]; });
  const lead = () => ![...team.keys()].some((k) => k < id); // (I move the mannequins)
  let sim = 0; // (how often they have moved)
  function serve(what) {
    flash({ step: 0.9, sit: 0.7, cut: 1, marks: 1, bell: 0, kid: 0 }[what] ?? 0);
    if (what === 'bell') sound.bell();
    if (!lead()) return;
    sim += 1;
    if (what === 'bell') { rules.reset(); S.men.forEach((_, i) => dress(i)); }
    if (what === 'step') for (const m of S.men) if (m.on) stepMan(m, true); // (while the light is out, everyone comes one step)
    if ((what === 'sit' || what === 'cut') && !S.lamp) [[2, 2], [5, 2]].forEach(([x, z], i) => { Object.assign(S.men[i], { x, z, t: 0, on: true, fresh: false }); S.men[i].steps ||= 1; dress(i); });
    if (what === 'marks' && !S.lights) { MARKS.forEach(([x, z], i) => Object.assign(S.men[i], { x, z, t: 0 })); S.men.forEach((_, i) => back.stand(i, true)); }
    if (what === 'kid') deep?.home();
  }
  function stepMan(m, inDark) {
    const v = prey(m), n = rules.next(m, v.x, v.z); if (!n) return false;
    const o = [m.x, m.z]; [m.x, m.z] = n; if (!inDark && seen(m)) { [m.x, m.z] = o; return false; }
    sim += 1; moved(S.men.indexOf(m)); return true;
  }

  // ---- the steps, one after another (STEPS): done here, by one of my team, or known to the server
  let done = 0, quiet = true, telling = false, tellAgain = 0, server = at0;
  const APPLY = {
    torch() { torchThing.visible = false; if (!quiet) { sound.torch(); say('torch'); } },
    open() { S.men[0].on = true; if (!quiet) { sound.bell(); later(() => sound.metal(0.9), 300); say('open', 5); } },
    handle() { S.men[1].on = true; if (!quiet) { later(sound.pick, 380); say('handle'); flash(1.2); S.men.forEach((_, k) => dress(k)); } },
    fitted() { crank.visible = true; hole.visible = false; if (!quiet) { sound.metal(); say('fitted'); jolt = 1.1; } },
    through() { S.up = Math.max(S.up, 0.5); if (!quiet) say('through'); },
  };
  function advance(n) {
    while (done < n && done < STEPS.length) { const k = STEPS[done].id; done += 1; S[k] = true; APPLY[k]?.(); back.apply(k, quiet); deep?.apply(k, quiet); if (k === 'dressed' || k === 'lamp') loadDeep(); }
    onProgress(done);
  }
  const win = (k) => { if (STEPS[done]?.id === k) { advance(done + 1); pump(); } };
  // The server hears of each step in order, and again until it knows it.
  async function pump() {
    if (telling || dead || performance.now() < tellAgain || server >= done) return;
    telling = true;
    const { what, arg } = STEPS[server], was = server;
    try { const r = await tell(what, arg?.(puzzle) || {}); if (r?.error || server === was) tellAgain = performance.now() + (r?.error ? 4000 : 600); } finally { telling = false; }
    if (!dead && server > was) pump();
  }

  // ---- the player's hands
  let sayT = 0, dark = 0, jolt = 0, mode = 'play', turn = 0, clock = 0, act = null, dead = false; const timers = new Set();
  const later = (f, ms) => { const t = setTimeout(() => { timers.delete(t); if (!dead) f(); }, ms); timers.add(t); };
  function say(k, len = 3.6) { sayEl.textContent = T('say.' + k); sayEl.classList.add('on'); sayT = len; }
  const flash = (s) => { dark = Math.max(dark, s); };
  const near2 = (x, z, r = 1.25) => Math.hypot(p.x - x, p.z - z) < r;
  function aimed(list, reach) { let b = -1, bd = 9; list.forEach(([x, z], i) => { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), f = (dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw)) / (d || 1); if (d < reach && f > 0.45 && d - f < bd) { bd = d - f; b = i; } }); return b; }
  // What I may do here: [its word (T('do.…')), what happens].
  function action() {
    if (S.through && p.z < 1.9) return p.z < -14 && p.z > -30.4 ? deep?.action() || null : back.action();
    if (!S.torch && near2(...COUNTER, 1.55)) return ['torch', () => win('torch')];
    if (S.open && near2(...COUNTER, 1.55)) return ['bell', () => { ask('bell'); say('bell'); }];
    if (S.torch && !S.handle) {
      let best = -1, bd = 1.15; BOXES.forEach(([x, z], i) => { const d = Math.hypot(x - p.x, z - p.z) - 0.35 * ((x - p.x) * Math.sin(p.yaw) + (z - p.z) * Math.cos(p.yaw)); if (!((hands.o >> i) & 1) && Math.hypot(x - p.x, z - p.z) < 1.2 && d < bd) { bd = d; best = i; } });
      if (best >= 0) return ['box', () => openBox(best), best];
    }
    if (S.handle && !S.fitted && near2(CRANK[0] + 0.2, 3.6, 1.3)) return ['fit', () => win('fitted')];
    if (S.torch && !S.fitted && near2(4.3, 3.6, 2)) return ['shutter', () => say('shutter')];
    if (S.fitted && !S.through && near2(CRANK[0] + 0.2, 3.6, 1.3)) return ['crank', () => { jolt = 1.4; sound.metal(); say('crank'); }];
    return null;
  }
  function openBox(i) {
    sound.lid(); change((h) => { h.o |= 1 << i; });
    if (i === S.target) { win('handle'); return; }
    sound.wrong(); say('empty'); ask('step');
  }
  const pressed = [];
  [...colours.children].forEach((b, i) => { b.onclick = () => { // 1: press the colours, smallest shirt first
    if (S.open || pressed.includes(i)) return; pressed.push(i); b.classList.add('on'); sound.torch(); if (pressed.length < 4) return;
    if (pressed.every((c, k) => S.sizes[c] === k)) { win('open'); return; }
    pressed.length = 0; sound.wrong(); say('colours'); later(() => { for (const c of colours.children) c.classList.remove('on'); }, 350);
  }; });
  const G = { scene, S, rules, p, men, add, lam, boxAt, TALL, TOUCH, look, T, say, win, ask, change, hands: () => hands, views: () => V, seen, iSee, near2, aimed, flash, later, camera, paint, lead, side, far, ui: { bar, fill, joints }, moves: () => { sim += 1; }, moved };
  const back = createBack(G); let deep = null, deepLoad = null;
  // The rooms behind the show window come when the photo booth's lamp is lit.
  function loadDeep() {
    deepLoad ||= import('./escape-mannequin-deep.js').then(async ({ createDeep }) => {
      if (dead) return; const d = createDeep(G); await d.ready; if (dead) return;
      deep = d; figs.push(...d.figs); const q = quiet; quiet = true; STEPS.slice(0, done).forEach((s) => d.apply(s.id, true)); quiet = q; d.hands(hands); S.deep = true;
    }).catch(() => { deepLoad = null; later(loadDeep, 3000); });
    return deepLoad;
  }

  // ---- the face
  let show = null, faceAt = -99, faces = 0;
  const fp = new THREE.Vector3(), fromP = new THREE.Vector3(), fromQ = new THREE.Quaternion(), toP = new THREE.Vector3(), eyeO = new THREE.Object3D();
  function face(i) {
    const m = S.men[i]; mode = 'face'; faceAt = clock; faces++; show = { t: 0, len: 1.15, a: Math.atan2(p.x - m.x, p.z - m.z), i };
    dress(i); men[i].root.updateMatrixWorld(true); men[i].headAt(fp); fp.y += 0.24;
    fromP.copy(camera.position); fromQ.copy(camera.quaternion); ui.style.opacity = 0; sound.hush(); sound.face(true); navigator.vibrate?.([60, 40, 160]);
  }
  function faceTick(dt) {
    show.t += dt; const k = clamp(show.t / 0.16, 0, 1), e = 1 - (1 - k) ** 3, m = men[show.i], shake = Math.max(0, 0.03 - show.t * 0.02), base = fovOf(camera.aspect);
    m.scare(clamp(show.t / 0.25, 0.01, 1));
    const d = 0.8 - show.t * 0.15; toP.set(fp.x + Math.sin(show.a) * d, fp.y - 0.07, fp.z + Math.cos(show.a) * d);
    camera.position.lerpVectors(fromP, toP, e); pm.lookAt(toP, fp, eyeO.up); eyeO.quaternion.setFromRotationMatrix(pm); camera.quaternion.slerpQuaternions(fromQ, eyeO.quaternion, e);
    camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake;
    camera.fov = base + (46 - base) * e; camera.updateProjectionMatrix();
    under.position.set(fp.x + Math.sin(show.a) * 0.55, fp.y - 0.5, fp.z + Math.cos(show.a) * 0.55); under.intensity = (0.9 + Math.random() * 0.5) * e; sky.intensity = 0.12; torch.intensity = 0;
    if (show.t < show.len) return;
    under.intensity = 0; m.scare(0); ui.style.opacity = 1; camera.fov = base; camera.updateProjectionMatrix(); S.men[show.i].t = 0; S.men[show.i].seen = true; S.men[show.i].calm = true; show = null; mode = 'play'; // (its eyes go blank again, until its next step: Yozi)
  }

  // ---- the frame
  function solid(x, z) {
    for (let cz = Math.round(z) - 1; cz <= Math.round(z) + 1; cz++) for (let cx = Math.round(x) - 1; cx <= Math.round(x) + 1; cx++) {
      if (!rules.wall(cx, cz)) continue; const h = { b: 0.36, L: 0.16 }[at(cx, cz)] ?? 0.5; if (Math.hypot(x - clamp(x, cx - h, cx + h), z - clamp(z, cz - h, cz + h)) < 0.24) return true;
    }
    return [...S.men, ...S.still].some((m) => !m.thru && Math.hypot(m.x - x, m.z - z) < 0.5 && Math.hypot(m.x - x, m.z - z) < Math.hypot(m.x - p.x, m.z - p.z));
  }
  const keys = new Set(), stick = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, drag = { id: null, x: 0, y: 0 };
  let walked = false, waited = 0, heard = false, rolling = false, padWas = null, stepSnd = 0, near01 = 0;
  const figs = [...men, ...still, ...back.figs], room = (z) => (z > 2.6 ? 0 : z > -7.2 ? 1 : z > -14.2 ? 2 : z > -22.2 ? 3 : z > -30.2 ? 4 : 5);
  function play(dt) {
    clock += dt;
    let mx = 0, mz = 0; if (keys.has('KeyW') || keys.has('ArrowUp')) mz += 1; if (keys.has('KeyS') || keys.has('ArrowDown')) mz -= 1; if (keys.has('KeyA')) mx -= 1; if (keys.has('KeyD')) mx += 1;
    mx += stick.x; mz -= stick.y; const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
    if (keys.has('ArrowLeft')) p.yaw += dt * 2.2; if (keys.has('ArrowRight')) p.yaw -= dt * 2.2;
    if (turn) { const d = Math.min(Math.abs(turn), dt * 9); p.yaw += Math.sign(turn) * d; turn = Math.abs(turn) - d < 0.001 ? 0 : turn - Math.sign(turn) * d; }
    if (p.seat) { mx = mz = 0; turn = 0; p.yaw = Math.PI; p.pitch = 0.02; }
    if (l > 0.3 && !walked && (walked = clock > 1)) onWalk(); // (the story card hides the walls: 📜 has it again)
    const sp = 2.05 * back.slow() * dt, fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), dx = (fx * mz - fz * mx) * sp, dz = (fz * mz + fx * mx) * sp;
    if (!solid(p.x + dx, p.z)) p.x += dx; if (!solid(p.x, p.z + dz)) p.z += dz;
    // Nobody can wall me in: leaning on a mannequin for a moment, I squeeze past it.
    for (const m of [...S.men, ...S.still]) { const d = Math.hypot(m.x - p.x, m.z - p.z); if (m.thru) { if (d > 0.62) m.thru = false; } else if (l > 0.3 && d < 0.62 && dx * (m.x - p.x) + dz * (m.z - p.z) > 0) { if ((m.push = (m.push || 0) + dt) > 0.5) { m.thru = true; m.push = 0; sound.creak(); } } else m.push = 0; }
    const go = p.seat ? 0 : Math.min(1, l); if (go > 0.15) { stepSnd -= dt * go; if (stepSnd < 0) { stepSnd = 0.36; sound.mine(near01); } }
    aimCam(p); frame1(p); others(dt);

    // the mannequins: everyone works out what is seen, one of us moves them
    let close = 0; back.play(dt); deep?.play(dt);
    if (!heard && S.open && !S.handle && p.z < 15) { heard = true; sound.step(0.2, 3); say('step'); }
    const calm = !S.through && !V.some(inHall); // (nothing comes while we are all in the first room)
    if (!S.lamp) S.men.forEach((m, i) => {
      if (!m.on) return; const was = m.seen, mine = iSee(m), d = far(m.x, m.z), wasMine = m.mine; m.seen = mine || seen(m); m.mine = mine; close = Math.max(close, clamp(1.25 - d / 6.5, 0, 1));
      if (mode !== 'play' || dark > 0) return;
      if (mine && !wasMine) { sound.spot(side(m.x, m.z), clamp(1.25 - d / 6.5, 0, 1)); const f = m.fresh; m.fresh = false; if (f && touching(m, p) && faces < 6 && clock - faceAt > 15) { face(i); return; } }
      if (calm) { m.t = 0; return; }
      if (m.seen) { if (!was) m.breath = false; m.t = 0; return; }
      m.t += dt; if (m.t > 0.7 && !m.breath && touching(m, p)) { m.breath = true; sound.breath(side(m.x, m.z)); }
      if (m.t < (S.fitted && m.x === PAD[0] && m.z === PAD[1] && !S.through ? 4 : back.pace())) return; // (it lingers on the pad, time enough to turn round)
      if (touching(m, prey(m))) { if (m.t > 6) { m.t = 0.7; m.breath = false; } return; } // (nobody is caught, Yozi: it just stands right behind and breathes)
      if (lead()) m.t = stepMan(m) ? 0 : back.pace() * 0.8;
    });
    // the shutter: up while something stands on the pad, and for good once all of us are through
    jolt = Math.max(0, jolt - dt); if (S.fitted && !S.through) { const inside = V.filter((v) => v.z < 1.9).length; waited = inside ? waited + dt : 0; if (inside === V.length || waited > 30) win('through'); } // (somebody who has stopped playing does not hold up the rest)
    const on = S.through ? true : S.fitted ? rules.onPad(V) : false, inWay = V.some((v) => Math.abs(v.z - 3) < 0.75 && v.x > 2.4 && v.x < 5.6);
    if (on !== padWas) { if (padWas !== null) sound.pad(on); padWas = on; }
    const up0 = S.up, want = on ? 1 : jolt > 0 ? 0.28 : inWay && S.up > 0.5 ? 1 : 0; S.up += clamp(want - S.up, -dt * 0.9, dt * 0.75); if ((S.up !== up0) !== rolling) rolling = !rolling; sound.shutter(rolling);
    // light
    dark = Math.max(0, dark - dt); near01 += (close - near01) * Math.min(1, dt * 4); const flick = (Math.random() < near01 * 0.16 ? 0.25 : 1) * (dark > 0.25 && Math.random() < 0.9 ? 0.03 : 1);
    sky.intensity = (S.torch ? 0.95 : 1) * (dark > 0 ? 0.15 : 1);
    const L = S.through && p.z < 2.5 ? back.lamps() || deep?.lamps() : null; if (L) for (const [o, k] of [[tube, L.a], [fit, L.b]]) { o.position.set(k[0], k[1], k[2]); o.intensity = k[3] * flick; o.color.setHex(k[4]); }
    else { const up = p.z < 16.5; tube.position.set(up ? 8 : COUNTER[0] - 0.6, 2.05, up ? 10 : 19); tube.color.setHex(0xdfe9ff); tube.intensity = 9 * flick; fit.position.set(up ? 4 : 1.5, 2, up ? 5 : 19); fit.color.setHex(0xffd9b0); fit.intensity = 3; }
    const here = room(p.z); for (const f of figs) { const o = f.root.position, d = Math.hypot(o.x - p.x, o.z - p.z), cast = d < 5; f.root.visible = !f.hide && d < 15 && Math.abs(room(o.z) - here) < 2; if (cast !== f.cast) { f.cast = cast; f.root.traverse((m) => { if (m.isMesh) m.castShadow = cast; }); } } // (only the near ones throw a shadow)
    decor.near(p.z); if (!S.lamp) S.men.forEach((m, i) => { const u = men[i].uFace; if (m.calm && u.value > 0) u.value = Math.max(0, u.value - dt * 1.5); });
    torch.intensity = S.torch ? 17 * flick : 0; torch.position.set(p.x - fz * 0.2, 0.95, p.z + fx * 0.2); torch.target.position.set(p.x + fx * 4, 1 - Math.sin(p.pitch) * 4, p.z + fz * 4);
    edge.style.opacity = near01; sound.tick(dt, near01);
    act = action(); actEl.hidden = !act; if (act) { const w = T('do.' + act[0]); if (actEl.textContent !== w) actEl.textContent = w; } colours.hidden = S.open || !near2(11.2, 17.6, 1.7);
    lids.forEach((q, i) => q.material.emissive.setHex(act?.[0] === 'box' && act[2] === i ? 0x3a3a30 : 0));
    const it = (S.torch ? '🔦' : '') + (S.handle && !S.fitted ? ' 🔧' : '') + back.items() + (deep?.items() || ''); if (itemEl.textContent !== it) itemEl.textContent = it; itemEl.hidden = !it;
    if (S.out && mode === 'play') mode = 'wait';
  }
  // ---- my team: where they look, what their hands did, and (from the one who moves them) where the mannequins are
  function others(dt) {
    const now = new Set();
    for (const m of mates()) {
      let q; try { q = team.get(m.id)?.raw === m.mq ? null : JSON.parse(m.mq); } catch { continue; }
      now.add(m.id); let v = team.get(m.id);
      if (!v) { const cam = new THREE.PerspectiveCamera(60, 1, 0.03, 40), who = litOutward(createCharacter(m.look)); v = { id: m.id, cam, pos: cam.position, fr: new THREE.Frustum(), who, x: q.p[0], z: q.p[1] }; who.root.position.set(q.p[0], 0, q.p[1]); scene.add(who.root); team.set(m.id, v); }
      if (q) {
        v.raw = m.mq; [v.x, v.z, v.yaw, v.pitch, v.cam.aspect] = q.p; v.seat = !!q.q; v.carry = q.c || null; v.cam.fov = fovOf(v.cam.aspect); v.cam.updateProjectionMatrix(); aimCam(v); frame1(v);
        if (q.a > done) advance(q.a);
        if (q.h && (q.h.v > hands.v || (q.h.v === hands.v && m.id < id && JSON.stringify(q.h) !== JSON.stringify(hands)))) { const first = !hands.v; hands = q.h; if (first) asked = hands.r[0]; showHands(); }
        if (q.s && !lead() && q.s.n !== sim) { sim = q.s.n; q.s.m.forEach(([x, z], i) => { const o = S.men[i]; if (o.x === x && o.z === z) return; o.from = [o.x, o.z]; o.x = x; o.z = z; moved(i, far(x, z) < 14); }); back.taken(q.s); deep?.taken(q.s); }
      }
      const o = v.who.root, dx = v.x - o.position.x, dz = v.z - o.position.z, d = Math.hypot(dx, dz), k = d > 3 ? 1 : Math.min(1, dt * 9); o.position.x += dx * k; o.position.z += dz * k; const a = v.yaw - o.rotation.y; o.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 10); v.walk = (v.walk || 0) + ((d > 0.05 ? 1 : 0) - (v.walk || 0)) * Math.min(1, dt * 8); v.who.animate(dt, v.walk * 0.55);
    }
    for (const [k, v] of team) if (!now.has(k)) { scene.remove(v.who.root); team.delete(k); }
    V = team.size ? [p, ...team.values()] : [p];
  }
  const r2 = (n) => Math.round(n * 100) / 100;
  const mq = () => JSON.stringify({ a: done, p: [r2(p.x), r2(p.z), r2(p.yaw % (Math.PI * 2)), r2(p.pitch), r2(camera.aspect)], ...(p.seat ? { q: 1 } : {}), ...(p.carry ? { c: p.carry } : {}), h: hands, ...(lead() ? { s: { n: sim, m: S.men.map((m) => [m.x, m.z]), ...back.told(), c: [S.child.x, S.child.z] } } : {}) });

  function tick(dt) {
    if (mode === 'play') play(dt); else if (mode === 'face') { clock += dt; faceTick(dt); } else if (mode === 'out') outroTick(dt);
    gate.position.y += ((S.open ? 1.95 : 0) - gate.position.y) * Math.min(1, dt * 1.6); shutter.position.y = S.up * 1.92; if (S.fitted) crank.rotation.z = -S.up * 9;
    const live = S.fitted; wire.emissiveIntensity = live ? 0.7 + S.up * 0.6 : 0; padMat.emissiveIntensity = live ? 0.5 + S.up * 0.5 : 0.08; pad.position.y = padWas ? 0.02 : 0.05; lamp.material.color.setHex(S.up > 0.9 ? 0x6dff8a : live ? 0xff5a3c : 0x3a1512);
    if (sayT > 0 && (sayT -= dt) <= 0) sayEl.classList.remove('on');
  }
  let outDone = null;
  function outroTick(dt) {
    if (back.outro(dt, (k) => { renderer.toneMappingExposure = DIM + k * (1 - DIM); sky.intensity = 1 + k * 1.6; torch.intensity = 0; tube.position.set(2, 1.8, -32); tube.color.setHex(0xffdcb0); tube.intensity = 9 + k * 16; fit.position.set(6, 1.9, -32); fit.intensity = k * 9; edge.style.opacity = 0; scene.fog.far = 17 + k * 20; ui.style.opacity = 0; })) { mode = 'end'; const f = outDone; outDone = null; f?.(); }
  }
  let raf = 0, last = 0, hold = false;
  let sfxOn = sfx?.on !== false; // (the sounds switched on or off in the settings meanwhile)
  function frame(now) { raf = requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; if ((sfx?.on !== false) !== sfxOn) { sfxOn = !sfxOn; if (sfxOn) wake(sfx); else sleep(); } if (hold) return; tick(dt); renderer.render(scene, camera); }

  // ---- keys and fingers
  const turnRound = () => { if (!turn && mode === 'play' && !p.seat) turn = Math.PI; };
  const USED = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'Enter', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight']);
  const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '') || e.target?.isContentEditable;
  const onKey = (e) => {
    if (typing(e) || !USED.has(e.code) || e.ctrlKey || e.metaKey) return;
    if (e.code === 'Enter' && e.target?.tagName === 'BUTTON') return;
    e.stopImmediatePropagation(); e.preventDefault(); // (I do not walk out there meanwhile)
    if (e.repeat || mode !== 'play') return; keys.add(e.code); if (e.code === 'KeyE' || e.code === 'Enter') act?.[1](); if (e.code === 'Space') turnRound();
  };
  const onUp = (e) => { keys.delete(e.code); }, letGo = () => keys.clear();
  addEventListener('keydown', onKey, true); addEventListener('keyup', onUp, true); addEventListener('blur', letGo); document.addEventListener('visibilitychange', letGo);
  actEl.onclick = () => { if (mode === 'play') act?.[1](); }; about.onclick = turnRound;
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  cv.addEventListener('pointerdown', (e) => {
    cv.setPointerCapture?.(e.pointerId); e.preventDefault();
    const b = root.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    if (e.pointerType !== 'mouse' && x < b.width * 0.45 && stick.id === null) { Object.assign(stick, { id: e.pointerId, ox: x, oy: y, x: 0, y: 0 }); stickEl.hidden = false; stickEl.style.transform = `translate(${x - 55}px,${y - 55}px)`; knob.style.transform = ''; } else if (drag.id === null) Object.assign(drag, { id: e.pointerId, x: e.clientX, y: e.clientY });
  });
  cv.addEventListener('pointermove', (e) => {
    if (e.pointerId === stick.id) { const b = root.getBoundingClientRect(); let x = (e.clientX - b.left - stick.ox) / 42, y = (e.clientY - b.top - stick.oy) / 42; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = y; knob.style.transform = `translate(${x * 32}px,${y * 32}px)`; } else if (e.pointerId === drag.id) { const k = e.pointerType === 'mouse' ? 0.0042 : 0.0072; p.yaw -= (e.clientX - drag.x) * k; p.pitch = clamp(p.pitch + (e.clientY - drag.y) * k * 0.7, -0.45, 0.75); drag.x = e.clientX; drag.y = e.clientY; }
  });
  // The buttons on the wall itself can be tapped too (a tap, not a drag).
  const ray = new THREE.Raycaster(), tapAt = new Map(), spot = new THREE.Vector3();
  cv.addEventListener('pointerdown', (e) => tapAt.set(e.pointerId, [e.clientX, e.clientY]));
  cv.addEventListener('pointerup', (e) => {
    const d = tapAt.get(e.pointerId); tapAt.delete(e.pointerId); if (!d || colours.hidden || mode !== 'play' || Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 10) return;
    const b = cv.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), camera);
    let best = -1, bd = 0.1; knobs.forEach((k, i) => { const q = ray.ray.distanceToPoint(k.getWorldPosition(spot)); if (q < bd) { bd = q; best = i; } }); if (best >= 0) colours.children[best].click();
  });
  const lift = (e) => { if (e.pointerId === stick.id) { Object.assign(stick, { id: null, x: 0, y: 0 }); stickEl.hidden = true; } if (e.pointerId === drag.id) drag.id = null; };
  cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);

  function dispose() {
    if (dead) return; dead = true; cancelAnimationFrame(raf); for (const t of timers) clearTimeout(t); watch.disconnect(); sleep();
    removeEventListener('keydown', onKey, true); removeEventListener('keyup', onUp, true); removeEventListener('blur', letGo); document.removeEventListener('visibilitychange', letGo);
    // (the characters share their models with the street: those stay)
    const kept = new Set(); for (const f of [...figs.map((o) => o.root), ...[...team.values()].map((v) => v.who.root), ...back.people()]) f.traverse((o) => kept.add(o));
    scene.traverse((o) => { if (kept.has(o) || !o.geometry) return; o.geometry.dispose(); o.dispose?.(); for (const m of [o.material].flat()) { m?.map?.dispose(); m?.dispose?.(); } });
    renderer.dispose(); renderer.forceContextLoss(); root.remove(); // (a browser keeps only so many 3D pictures alive)
  }
  await Promise.all([...[...men, ...still].map((m) => m.ready), back.ready]);
  if (dead) return null;
  HOMES.forEach((_, i) => dress(i)); still.forEach((f, i) => f.stand(...STILL[i]));
  advance(at0); if (S.lamp) await loadDeep(); quiet = false; S.men.forEach((m, i) => { m.t = 0; dress(i); });
  wake(sfx); if (!at0) { sound.curtain(); say('start', 5); }
  raf = requestAnimationFrame(frame);
  return {
    root, dispose, get mq() { return mq(); }, get done() { return done; },
    sync(n) { server = Math.max(server, n); if (n > done) advance(n); pump(); },
    outro(f) { outDone = f; back.apply('kid', true); mode = 'out'; },
    // (tests)
    test: { p, S, rules, men, camera, scene, renderer, sound, keys, back, get deep() { return deep; }, get hands() { return hands; }, get act() { return act; }, get mode() { return mode; }, get faces() { return faces; }, get V() { return V; }, lead, seen, iSee, tick, advance, win, dress, dark: (s) => { dark = s; }, render: () => renderer.render(scene, camera), hold: (v) => { hold = v; } },
  };
}
