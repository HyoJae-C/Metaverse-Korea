// The batting hall (야구 연습장): the shop's own cage made roomier, with three
// booths sharing one netted field, and the player's character at the plate.
// A scene of its own, shown while you bat (ui/batting-ui.js).
import * as THREE from 'three';
import { createCharacter } from '../core/character.js';
import { MOUND } from '../core/arcade.js';
import { HALL, BOARD } from '../core/batting3d.js';
const mats = {}, lam = (color, o) => (o ? new THREE.MeshLambertMaterial({ color, ...o }) : (mats[color] ||= new THREE.MeshLambertMaterial({ color })));
const box = (w, h, d, c, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof c === 'string' ? lam(c) : c); b.position.set(x, y, z); return b; };
const cyl = (a, b, h, c, x, y, z, n = 16) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, n), typeof c === 'string' ? lam(c) : c); m.position.set(x, y, z); return m; };
function paint(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.redraw = (f) => { f(c.getContext('2d'), w, h); t.needsUpdate = true; }; return t;
}
const plane = (w, h, m, x, y, z, ry = 0, rx = 0) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); return p; };
const net = (w, h, op = 0.5) => { const t = paint(64, 64, (c) => { c.clearRect(0, 0, 64, 64); c.strokeStyle = '#fff'; c.lineWidth = 3.5; c.strokeRect(0, 0, 64, 64); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w * 2.6, h * 2.6); return new THREE.MeshBasicMaterial({ map: t, color: '#1d3a5c', transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false }); };
export const BOOTH = 4.3, STEP = -5; // (the next booths stand further in, so you see who bats there)

// words: { name, homerun, hit } on the boards; font: their lettering.
export function makeHall(scene, words, font) {
  const signs = [], F = font; // (signs: drawn again once the lettering has loaded)
  const g = new THREE.Group(); scene.add(g); scene.background = new THREE.Color('#cfe0f5');
  g.add(new THREE.HemisphereLight(0xfff6e8, 0xd9c7b0, 1.7), new THREE.AmbientLight(0xfff0e0, 0.6)); // the light of every room in the game
  const key = new THREE.DirectionalLight('#ffffff', 0.9); key.position.set(3, 8, 6); g.add(key);
  const { half, top, back } = HALL, front = 6.2, len = front - back, mid = (front + back) / 2, W = half * 2 + 1.6;
  // turf with stripes, then the wooden floor behind the booths
  const turf = paint(64, 512, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#35a85a' : '#2c9a50'; c.fillRect(0, i * 64, 64, 64); } });
  g.add(plane(W, 1.6 - back + 0.8, lam('#fff', { map: turf }), 0, 0, (1.6 + back - 0.8) / 2, 0, -Math.PI / 2), plane(W, front - 1.6, lam('#d8b98c'), 0, 0, (front + 1.6) / 2, 0, -Math.PI / 2));
  // walls in the shop's own colours
  const wall = lam('#a9dcff', { emissive: '#1b4a6e' }), trim = lam('#1f4e8c');
  for (const s of [-1, 1]) { g.add(plane(len + 1.6, top + 1, wall, s * W / 2, (top + 1) / 2, mid, -s * Math.PI / 2), plane(len + 1.6, 1.1, trim, s * (W / 2 - 0.02), 0.55, mid, -s * Math.PI / 2)); }
  g.add(plane(W, top + 1, wall, 0, (top + 1) / 2, back - 0.8), plane(W, 1.1, trim, 0, 0.55, back - 0.78), plane(W, top + 1, wall, 0, (top + 1) / 2, front, Math.PI), plane(W, 1.1, trim, 0, 0.55, front - 0.02, Math.PI));
  g.add(plane(W, len + 1.6, lam('#dff1ff', { emissive: '#3a4a58' }), 0, top + 1, mid, 0, Math.PI / 2));
  for (let z = -19; z < 5; z += 4.8) { g.add(box(W, 0.18, 0.18, '#9ca9af', 0, top + 0.75, z)); for (const x of [-4.9, 0, 4.9]) g.add(box(2.6, 0.08, 0.34, lam('#fff', { emissive: '#fff' }), x, top + 0.62, z + 0.2)); }
  // the nets: back, sides, roof
  const backNet = plane(half * 2, top, net(half * 2, top, 0.55), 0, top / 2, back); g.add(backNet);
  for (const s of [-1, 1]) g.add(plane(1.4 - back, top, net(1.4 - back, top, 0.35), s * half, top / 2, (1.4 + back) / 2, Math.PI / 2));
  g.add(plane(half * 2, 1.4 - back, net(half * 2, 1.4 - back, 0.22), 0, top, (1.4 + back) / 2, 0, Math.PI / 2));
  for (const x of [-half, -half / 3, half / 3, half]) g.add(cyl(0.07, 0.07, top, '#9ca9af', x, top / 2, back - 0.15));
  // The boards on the back net
  const board = (w, h, x, y, bg, fg, a, b) => { const art = (c, cw, ch) => { c.fillStyle = bg; c.fillRect(0, 0, cw, ch); c.strokeStyle = '#fff'; c.lineWidth = 26; c.strokeRect(24, 24, cw - 48, ch - 48); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = fg; c.font = `${ch * 0.5}px ${F}`; c.fillText(a, cw / 2, ch * (b ? 0.42 : 0.53), cw - 120); if (b) { c.fillStyle = '#fff'; c.font = `${ch * 0.16}px ${F}`; c.fillText(b, cw / 2, ch * 0.78, cw - 120); } }, t = paint(1024, Math.round(1024 * h / w), art); signs.push([t, art]); const m = new THREE.MeshBasicMaterial({ map: t }); g.add(plane(w, h, m, x, y, back + 0.06)); return m; };
  const hr = board(BOARD.w, BOARD.h, BOARD.x, BOARD.y, '#e3262f', '#ffd21f', words.homerun, words.homerun.toUpperCase() === 'HOME RUN' ? '' : 'HOME RUN');
  const hits = [-1, 1].map((s) => board(3.5, 1.9, s * 5.2, 3.3, '#1773ff', '#fff', words.hit));
  // bulbs round the home run board
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshBasicMaterial(), 44), M = new THREE.Matrix4(), C = new THREE.Color();
  for (let i = 0; i < 44; i++) { const e = i / 44 * 2 * (BOARD.w + BOARD.h), w = BOARD.w + 0.25, h = BOARD.h + 0.25; let x, y; if (e < BOARD.w) [x, y] = [e / BOARD.w * w, 0]; else if (e < BOARD.w + BOARD.h) [x, y] = [w, (e - BOARD.w) / BOARD.h * h]; else if (e < 2 * BOARD.w + BOARD.h) [x, y] = [w - (e - BOARD.w - BOARD.h) / BOARD.w * w, h]; else [x, y] = [0, h - (e - 2 * BOARD.w - BOARD.h) / BOARD.h * h]; bulbs.setMatrixAt(i, M.makeTranslation(BOARD.x - w / 2 + x, BOARD.y - h / 2 + y, back + 0.12)); bulbs.setColorAt(i, C.set('#fff')); } g.add(bulbs);
  // scoreboard above the machine
  const st = paint(1024, 200, () => {}); g.add(box(5.6, 1.2, 0.12, '#14213d', 0, 7.2, back + 0.1), plane(5.4, 1.05, new THREE.MeshBasicMaterial({ map: st }), 0, 7.2, back + 0.18));
  // three booths: plates, partitions, a machine each
  const machines = [-BOOTH, 0, BOOTH].map((x) => {
    const z0 = x ? STEP : 0;
    const m = new THREE.Group(); m.position.set(x, 0, -MOUND); g.add(m);
    m.add(box(1.5, 0.95, 1.1, '#3a3f47', 0, 0.48, 0), box(1.5, 0.16, 1.12, '#ffd21f', 0, 0.86, 0), cyl(0.5, 0.2, 0.6, '#e3262f', 0, 2.35, -0.3), box(0.12, 1.4, 0.12, '#9ca9af', -0.6, 1.5, -0.3), box(0.12, 1.4, 0.12, '#9ca9af', 0.6, 1.5, -0.3));
    const wheels = [-1, 1].map((s) => { const w = new THREE.Group(); w.position.set(s * 0.43, 1.5, 0.1); w.add(cyl(0.34, 0.34, 0.2, '#2b2b2e', 0, 0, 0, 20), box(0.5, 0.21, 0.09, '#e3262f', 0, 0.005, 0)); m.add(w); return w; });
    const lamps = [0, 1, 2].map((i) => { const l = cyl(0.13, 0.13, 0.06, new THREE.MeshBasicMaterial({ color: '#333' }), (i - 1) * 0.36, 0.5, 0.57); l.rotation.x = Math.PI / 2; m.add(l); return l; });
    const p = paint(128, 128, (c) => { c.clearRect(0, 0, 128, 128); c.fillStyle = '#fff'; c.beginPath(); for (const [a, b] of [[24, 30], [104, 30], [104, 66], [64, 104], [24, 66]]) c.lineTo(a, b); c.fill(); });
    g.add(plane(0.62, 0.62, new THREE.MeshLambertMaterial({ map: p, transparent: true }), x, 0.012, z0 + 0.02, 0, -Math.PI / 2));
    for (const s of [-1, 1]) for (const [w, d, a, b] of [[0.05, 1.7, s * 0.42, 0], [0.05, 1.7, s * 1.35, 0], [0.98, 0.05, s * 0.885, -0.85], [0.98, 0.05, s * 0.885, 0.85]]) g.add(plane(w, d, lam('#fff'), x + a, 0.01, z0 + b, 0, -Math.PI / 2));
    return { wheels, lamps };
  });
  for (const x of [-BOOTH / 2, BOOTH / 2]) { g.add(plane(8, 3, net(8, 3, 0.4), x, 1.5, -2.4, Math.PI / 2)); for (const z of [-6.4, -2.4, 1.6]) g.add(cyl(0.05, 0.05, 3, '#9ca9af', x, 1.5, z)); g.add(box(0.07, 0.07, 8, '#9ca9af', x, 3, -2.4), box(0.09, 0.5, 8, '#1f4e8c', x, 0.25, -2.4)); }
  // behind the booths: the name, a bench, a rack of bats, a drinks machine
  const sign = (c) => { c.fillStyle = '#1f4e8c'; c.fillRect(0, 0, 1024, 180); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `104px ${F}`; c.fillText(words.name, 512, 96, 960); }, name = paint(1024, 180, sign); signs.push([name, sign]);
  g.add(plane(6.4, 1.125, new THREE.MeshBasicMaterial({ map: name }), 0, 3.4, front - 0.05, Math.PI));
  g.add(box(3.4, 0.1, 0.5, '#c98b4f', -1.2, 0.42, 5.6), box(0.1, 0.4, 0.4, '#3a3f47', -2.6, 0.2, 5.6), box(0.1, 0.4, 0.4, '#3a3f47', 0.2, 0.2, 5.6));
  g.add(box(1.1, 2, 0.7, '#e3262f', 3.4, 1, 5.75), box(0.9, 1.1, 0.04, '#bfe4ff', 3.4, 1.3, 5.38)); ['#ffd21f', '#3ddc6a', '#1773ff', '#ff8a2b', '#fff', '#e3262f'].forEach((c, i) => g.add(cyl(0.08, 0.08, 0.26, c, 3.12 + (i % 3) * 0.28, 1.08 + (i > 2 ? 0.45 : 0), 5.33)));
  g.add(box(1.6, 0.1, 0.4, '#1f4e8c', -4.4, 0.6, 5.8)); for (let i = 0; i < 5; i++) g.add(cyl(0.05, 0.022, 0.95, ['#c99a5b', '#2b2b2e', '#e3262f', '#c99a5b', '#1773ff'][i], -5 + i * 0.3, 0.7, 5.8));
  let glow = 0, hitGlow = 0, bulge = 0;
  return {
    group: g, repaint: () => signs.forEach(([t, f]) => t.redraw(f)),
    hr: () => { glow = 1; }, hit: () => { hitGlow = 1; }, bulge: () => { bulge = 1; },
    screen: (a, b) => st.redraw((c, w, h) => { c.fillStyle = '#08112b'; c.fillRect(0, 0, w, h); c.textBaseline = 'middle'; c.fillStyle = '#ffd21f'; c.font = `104px ${F}`; c.textAlign = 'left'; c.fillText(a, 40, h / 2 + 6, 460); c.fillStyle = '#fff'; c.textAlign = 'right'; c.fillText(b, w - 40, h / 2 + 6, 480); }),
    tick(t, dt, tel) {
      glow = Math.max(0, glow - dt * 0.4); hitGlow = Math.max(0, hitGlow - dt * 0.8); bulge = Math.max(0, bulge - dt * 3); backNet.position.z = back - Math.sin(bulge * Math.PI) * 0.25;
      const on = glow > 0 && Math.sin(t * 22) > 0; hr.color.set(on ? '#ffffff' : glow > 0 ? '#ffb0a0' : '#f2f2f2'); for (const m of hits) m.color.set(hitGlow > 0 && Math.sin(t * 18) > 0 ? '#ffffff' : '#e2e2e2');
      for (let i = 0; i < 44; i++) bulbs.setColorAt(i, C.set((i + Math.floor(t * (glow > 0 ? 14 : 2.5))) % 3 ? '#fff3c4' : '#ffb300')); bulbs.instanceColor.needsUpdate = true;
      machines.forEach((m, i) => { const e = i === 1 ? tel : ((t * 0.9 + i * 1.9) % 4.4) - 1.4; m.wheels.forEach((w, s) => { w.rotation.y += (s ? 1 : -1) * dt * (i === 1 && tel > 1.2 ? 5 : 24); }); m.lamps.forEach((l, k) => l.material.color.set(e > -0.9 + k * 0.3 && e < 0.35 ? (k === 2 ? '#3dff6e' : '#ffc814') : '#23262c')); });
    },
  };
}

function makeBat(color = '#c99a5b') {
  const g = new THREE.Group(), pts = [[0, 0], [0.032, 0], [0.032, 0.02], [0.016, 0.04], [0.018, 0.24], [0.034, 0.45], [0.043, 0.6], [0.043, 0.76], [0.03, 0.795], [0, 0.8]].map(([x, y]) => new THREE.Vector2(x, y));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 18), lam(color)), cyl(0.0205, 0.0205, 0.2, '#2b2b2e', 0, 0.14, 0)); return g;
}
export function makeBall() {
  const t = paint(256, 128, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 128); c.strokeStyle = '#e3262f'; c.lineWidth = 7; for (const s of [0, 1]) { c.beginPath(); for (let x = 0; x <= 256; x += 4) c.lineTo(x, 64 + Math.sin((x / 256) * Math.PI * 4 + s * Math.PI) * 34); c.stroke(); } });
  return new THREE.Mesh(new THREE.SphereGeometry(0.05, 20, 14), new THREE.MeshLambertMaterial({ map: t, emissive: '#777' }));
}

// ── The batter: the game's own character. The bat goes where the swing needs
// it and both arms reach for the grip (two bones each, solved every frame).
const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const a1 = V(), a2 = V(), a3 = V(), a4 = V(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();
const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
export function makeBatter(scene, look, x = -0.72, color, z = 0) {
  const ch = createCharacter(look), bat = makeBat(color); scene.add(ch.root, bat);
  let arms = null;
  ch.ready.then(() => { const found = ['l', 'r'].map((s) => { const U = ch.root.getObjectByName('upperarm' + s), L = ch.root.getObjectByName('lowerarm' + s), H = ch.root.getObjectByName('hand' + s); return U && L && H && { U, L, H, u: U.quaternion.clone(), l: L.quaternion.clone() }; }); if (found.every(Boolean)) arms = found; });
  const aimBone = (bone, child, to) => { // turn bone so that child points at to
    bone.updateWorldMatrix(true, true); bone.getWorldPosition(a1); child.getWorldPosition(a2); q1.setFromUnitVectors(a2.sub(a1).normalize(), a3.copy(to).sub(a1).normalize());
    bone.getWorldQuaternion(q2).premultiply(q1); bone.parent.getWorldQuaternion(q1).invert(); bone.quaternion.copy(q1.multiply(q2)); bone.updateWorldMatrix(false, true);
  };
  const reach = (arm, T, pole) => {
    const { U, L, H } = arm; U.quaternion.copy(arm.u); L.quaternion.copy(arm.l); U.updateWorldMatrix(true, true);
    const S = U.getWorldPosition(V()), E = L.getWorldPosition(V()), W = H.getWorldPosition(V()), l1 = S.distanceTo(E), l2 = E.distanceTo(W), d = a4.copy(T).sub(S), D = Math.min(d.length(), (l1 + l2) * 0.995); d.normalize();
    const c = (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), side = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
    aimBone(U, L, S.clone().addScaledVector(d, l1 * c).addScaledVector(side, l1 * Math.sqrt(Math.max(0, 1 - c * c)))); aimBone(L, H, S.clone().addScaledVector(d, D));
  };
  const dir = V(), grip = V(), REST = V(-0.3, 0.86, 0.42).normalize();
  let turn = 0, legs = 0; ch.setMoves(moves);
  return { ch, bat, root: ch.root,
    // sw: null, or { t since the tap (contact at .045), to: where the barrel goes }; load: 0..1 coiled up for the pitch
    update(now, dt, sw, load = 0, cheer = false) {
      const root = ch.root; bat.visible = !cheer; if (cheer) { ch.setMoves(null); root.rotation.y += (Math.PI * 0.86 - root.rotation.y) * Math.min(1, dt * 8); ch.animate(dt, 0); return; }
      const t = sw?.t ?? -1, k = t < 0 ? 0 : ease(t / 0.045), f = ease((t - 0.045) / 0.2), home = ease((t - 0.85) / 0.4), on = k * (1 - home);
      const wob = Math.sin(now * 5.5) * 0.045 * (1 - on) * (1 - load); dir.copy(REST); dir.x += wob; dir.z += wob * 0.6 + load * 0.25; dir.normalize();
      grip.set(x + 0.2, 0.7 + load * 0.03, z + 0.2 + load * 0.06); let slide = 0;
      if (t >= 0) {
        const goal = a4.set(1, -0.12, -0.03).normalize().clone(), hands = sw.to.clone().addScaledVector(goal, -0.62); hands.y = Math.max(0.42, hands.y); goal.copy(sw.to).sub(hands).normalize();
        slide = (hands.x - 0.3 - x) * on;
        if (t < 0.045) dir.lerp(a1.set(0.45, 0.25, 0.85), ease(t / 0.022)).lerp(goal, ease((t - 0.012) / 0.033)).normalize();
        else { dir.copy(goal).applyAxisAngle(a1.set(-0.1, 1, 0).normalize(), f * 2.4); dir.y += f * 0.55; dir.normalize(); dir.lerp(REST, home).normalize(); }
        grip.lerp(hands, k).lerp(a1.set(x + slide + 0.12, 0.78, z - 0.24), f * (1 - home)).lerp(a1.set(x + 0.2, 0.7, z + 0.2), home);
      }
      turn = (-0.3 * load * (1 - k) + 0.35 * k + 0.85 * f) * (1 - home); legs = Math.max(load * 0.5, on);
      root.position.set(x + slide, 0, z); root.rotation.y = Math.PI / 2 - 0.1 + turn; ch.animate(dt, 0);
      if (!arms) return; root.updateWorldMatrix(true, true);
      // keep the grip where both hands can get to it
      const R = arms[0].U.getWorldPosition(a1).add(arms[1].U.getWorldPosition(a2)).multiplyScalar(0.5).clone(), off = grip.clone().sub(R), far = off.length(); if (far > 0.4) grip.copy(R).addScaledVector(off, 0.4 / far);
      bat.position.copy(grip).addScaledVector(dir, -0.1); bat.quaternion.setFromUnitVectors(UP, dir);
      const pole = V(0, -1, 0).addScaledVector(a1.set(Math.sin(root.rotation.y), 0, Math.cos(root.rotation.y)), -0.3);
      reach(arms[0], grip.clone().addScaledVector(dir, -0.03), pole); reach(arms[1], grip.clone().addScaledVector(dir, 0.07), pole);
    },
    calm() { ch.setMoves(moves); },
  };
  function moves() { return { bob: -0.035 - legs * 0.05, spine: [0.12, 0, 0], head: [0, 1.15 - turn * 0.8, 0], legL: [-0.3 - legs * 0.35, 0, 0.22], legR: [-0.18, 0, -0.26 - legs * 0.15], kneeL: [0.4 - legs * 0.2, 0, 0], kneeR: [0.45 + legs * 0.2, 0, 0], armL: [0, 0, 0], armR: [0, 0, 0] }; }
}
