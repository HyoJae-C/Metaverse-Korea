// Steel Prison (강철교도소, the Itaewon escape room): its things drawn alone
// and large for the frame's close-up view (game/escape-closeup.js). As with
// the secret study, the things come before the puzzles: every one has the
// parts a real one has (screws, hinges, a clip, a valve), the parts that move
// do move when tapped, and steel, concrete, cloth, wood, soap and paper read
// apart. Nothing here decides an answer: what a run shows (which tile, whose
// uniform, the key's cuts) comes in s.data, with a stand-in when it is absent.
// Made-up place: no real prison's name, mark or plan.
import * as THREE from 'three';
import { box, cyl, group, geo, mat, sign } from './escape-closeup.js';
import { searchlight } from '../core/escape-prison-rules.js';

const P = {
  steel: '#7d858c', steelDark: '#4c5359', steelLight: '#a9b1b7', rust: '#8a4b2a', rustDark: '#5c2f1a',
  concrete: '#a49f95', concreteDark: '#7c776d', paint: '#c9cbb8', paintLow: '#5d7a6a', grime: '#3a3833',
  tile: '#b9b4a6', tileDark: '#8f8a7c', grout: '#5d5a52', soil: '#6b4a2e', soilDark: '#4a321e', soilLight: '#8a6a45', stone: '#8c8576',
  timber: '#7a5a38', timberDark: '#553d24', oak: '#a77d4c', pine: '#d2b07a', cloth: '#e7e2d4', clothShade: '#c9c2b0',
  inmate: '#8a9a7a', inmateDark: '#66755a', guard: '#8aa6c8', guardDark: '#2a3550', blanket: '#5a5f6e', pillow: '#efece2',
  paper: '#f4efe0', paperOld: '#e2d6b8', ink: '#22232a', pencil: '#55565c', red: '#b5302a', yellow: '#e8b21f', green: '#3f7d4a',
  soap: '#e9dcb0', soapDark: '#c9b98a', brass: '#c9a23f', brassDark: '#8f6f24', rubber: '#26272a', glow: '#ffe6a3',
  water: '#5c7c80', brick: '#7f5b49', brickDark: '#5e4236', wire: '#9aa1a6', night: '#141a26',
};

// The same "random" every time.
const seeded = (n) => () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 4294967296; };
const ball = (g, r, color, x, y, z, s = [1, 1, 1]) => {
  const m = new THREE.Mesh(geo(`s${r}`, () => new THREE.SphereGeometry(r, 16, 12)), mat(color));
  m.position.set(x, y, z);
  m.scale.set(...s);
  g.add(m);
  return m;
};
const ring = (g, r, t, color, x, y, z, o = {}) => {
  const m = new THREE.Mesh(geo(`t${r},${t},${o.arc || 0}`, () => new THREE.TorusGeometry(r, t, 8, 36, o.arc || Math.PI * 2)), mat(color));
  m.position.set(x, y, z);
  if (o.rx) m.rotation.x = o.rx;
  if (o.ry) m.rotation.y = o.ry;
  if (o.rz) m.rotation.z = o.rz;
  g.add(m);
  return m;
};
const glassMat = new THREE.MeshLambertMaterial({ color: '#cfe3ea', transparent: true, opacity: 0.28, depthWrite: false });
const steamMat = new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: 0.22, depthWrite: false });
const waterMat = new THREE.MeshLambertMaterial({ color: P.water, transparent: true, opacity: 0.7, depthWrite: false });
const beamMat = new THREE.MeshBasicMaterial({ color: '#fff3c4', transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide });
const patchMat = new THREE.MeshBasicMaterial({ color: '#fff3c4', transparent: true, opacity: 0.6, depthWrite: false });
const clear = (g, m, w, h, d, x, y, z) => {
  const b = new THREE.Mesh(geo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), m);
  b.position.set(x, y, z);
  g.add(b);
  return b;
};
const tapAll = (obj, fn) => obj.traverse((m) => { m.userData.tap = fn; });
// A screw head: a disc with a slot.
function screw(g, x, y, z, r = 0.012) {
  cyl(g, r, 0.006, P.steelLight, x, y, z, 'z', 10);
  box(g, r * 1.6, r * 0.3, 0.002, P.steelDark, x, y, z + 0.004, { rz: 0.6 });
}
// Hand-written words and marks on paper (the close-up's canvas paint).
const hand = (c, size, color = P.pencil) => { c.fillStyle = color; c.font = `${size}px "Segoe Print", "Comic Sans MS", cursive`; c.textAlign = 'center'; c.textBaseline = 'middle'; };
const print = (c, size, color = P.ink, bold = false) => { c.fillStyle = color; c.font = `${bold ? '700 ' : ''}${size}px Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; };
// A shoe print, drawn on a canvas (the tally's last drawing).
function footprint(c, x, y, s, a) {
  c.save(); c.translate(x, y); c.rotate(a);
  c.beginPath(); c.ellipse(0, -s * 0.35, s * 0.32, s * 0.5, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(0, s * 0.45, s * 0.25, s * 0.3, 0, 0, Math.PI * 2); c.fill();
  c.restore();
}
// A shirt on a hanger: body, two sleeves, a collar, two tags (name on the breast, size at the neck).
function shirt(g, color, dark, name, size, fx, tagged) {
  box(g, 0.34, 0.46, 0.05, color, 0, -0.27, 0);
  for (const sx of [-1, 1]) box(g, 0.1, 0.3, 0.045, color, sx * 0.21, -0.2, 0, { rz: sx * 0.32 });
  box(g, 0.14, 0.05, 0.055, dark, 0, -0.05, 0.002);
  for (let i = 0; i < 4; i++) cyl(g, 0.007, 0.004, P.steelLight, 0, -0.12 - i * 0.1, 0.028, 'z', 8); // buttons
  box(g, 0.006, 0.42, 0.002, dark, 0, -0.29, 0.026); // the placket
  box(g, 0.08, 0.06, 0.004, dark, -0.09, -0.15, 0.027); // breast pocket
  // the hanger: hook and shoulders
  ring(g, 0.03, 0.005, P.steelLight, 0, 0.05, 0, { arc: Math.PI * 1.4, rz: -0.2 });
  box(g, 0.36, 0.012, 0.012, P.steelLight, 0, -0.02, 0, {});
  if (!tagged) return;
  sign(fx, g, 0.11, 0.035, (c, w, h) => { c.fillStyle = '#e9edf2'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b2533'; c.fillRect(0, 0, w, 3); print(c, h * 0.55, '#1b2533', true); c.fillText(name, w / 2, h * 0.58); }, 0.09, -0.12, 0.03);
  const tag = group(g, 0, -0.04, -0.03);
  sign(fx, tag, 0.05, 0.035, (c, w, h) => { c.fillStyle = '#f4f1e8'; c.fillRect(0, 0, w, h); print(c, h * 0.6, P.ink, true); c.fillText(size, w / 2, h / 2); }, 0, -0.03, -0.003, { ry: Math.PI });
}

export const PRISON_MODELS = {
  // The tally on the wall under the bed: the last inmate's days in pencil,
  // grouped in fives, the month written over each, and on the last day a
  // drawing: the toilet, then shoe prints walking away from it, and an X.
  // (s.data.steps: how many prints; a run picks it. Stand-in 3.)
  'prison-tally'(root, s, fx) {
    const steps = s.data?.steps || 3;
    box(root, 1.6, 0.9, 0.04, P.paint, 0, 0, -0.02).userData.backdrop = true;
    box(root, 1.6, 0.1, 0.03, P.paintLow, 0, -0.42, -0.025);
    // the bed above it: its steel edge and a leg's shadow
    box(root, 1.7, 0.06, 0.3, P.steelDark, 0, 0.47, 0.13);
    box(root, 0.05, 0.9, 0.05, P.steelDark, 0.76, 0, 0.26);
    sign(fx, root, 1.4, 0.7, (c, w, h) => {
      c.fillStyle = P.paint; c.fillRect(0, 0, w, h);
      c.scale(w / 400, h / 200); w = 400; h = 200; // (draw on a 400 x 200 page whatever the canvas is)
      c.strokeStyle = P.pencil; c.lineWidth = 2;
      const rnd = seeded(304);
      let x = 14;
      const months = ['3', '4', '5', '6', '7'];
      for (let m = 0; m < months.length; m++) {
        hand(c, 12); c.fillText(months[m] + '월', x + 26, 10);
        for (let grp = 0; grp < 2; grp++) {
          const gx = x + grp * 28;
          for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(gx + i * 5 + rnd() * 2, 22 + rnd() * 3); c.lineTo(gx + i * 5 + rnd() * 2, 44 + rnd() * 3); c.stroke(); }
          c.beginPath(); c.moveTo(gx - 3, 41); c.lineTo(gx + 22, 25); c.stroke();
        }
        x += 60;
      }
      // the last day: a box for the toilet, then the row's five tiles: a print on each from the toilet, and an X on the next
      c.strokeStyle = P.ink; c.lineWidth = 2.5;
      c.strokeRect(20, 74, 28, 34); c.beginPath(); c.ellipse(34, 84, 9, 6, 0, 0, Math.PI * 2); c.stroke();
      c.fillStyle = P.ink;
      const span = 62;
      c.strokeStyle = P.pencil; c.lineWidth = 2;
      for (let i = 0; i < 5; i++) c.strokeRect(56 + span * i, 66, span, 52);
      for (let i = 0; i < steps; i++) footprint(c, 87 + span * i, 92 + (i % 2 ? -8 : 8), 14, Math.PI / 2);
      const xx = 87 + span * steps;
      c.strokeStyle = P.red; c.lineWidth = 4;
      c.beginPath(); c.moveTo(xx - 10, 80); c.lineTo(xx + 10, 104); c.moveTo(xx + 10, 80); c.lineTo(xx - 10, 104); c.stroke();
    }, 0, 0.02, 0.003);
    return { fit: 1.05, y: 0 };
  },

  // The floor: square tiles, one with broken grout round it. Tap it with the
  // flattened spoon (s.open) and it lifts: below, a dark hole and old dirt.
  'prison-tile'(root, s, fx) {
    const n = 5, T = 0.3;
    box(root, n * T + 0.1, 0.04, n * T + 0.1, P.grout, 0, -0.03, 0);
    // (one row's grout is cracked all along it, from the toilet's foot at its east end: which tile is loose,
    // the close-up does not say; s.data.at: the one lifted, once it is)
    const loose = s.open ? s.data?.at ?? 12 : -1, row = 2, rnd = seeded(77);
    box(root, 0.36, 0.3, 0.3, '#a9b1b7', (n / 2) * T + 0.2, 0.14, 0); // the toilet's steel foot
    for (let i = 0; i < n * n; i++) {
      const x = (i % n - (n - 1) / 2) * T, z = (Math.floor(i / n) - (n - 1) / 2) * T;
      const shade = rnd() < 0.3 ? P.tileDark : P.tile;
      if (Math.floor(i / n) === row) for (const [dx, dz, w, d] of [[0, -T / 2, T, 0.012], [0, T / 2, T, 0.012], [-T / 2, 0, 0.012, T]]) box(root, w, 0.005, d, P.grime, x + dx, 0.008, z + dz);
      if (i !== loose) { const t = box(root, T - 0.012, 0.02, T - 0.012, shade, x, 0, z); if (Math.floor(i / n) === row) tapAll(t, () => fx.sound('tap')); continue; }
      // the loose one, lifted: the hole below
      cyl(root, T * 0.48, 0.3, P.soilDark, x, -0.17, z, 'y', 4).rotation.y = Math.PI / 4; // the hole below
      box(root, T * 0.66, 0.02, T * 0.66, P.soil, x, -0.31, z);
      const t = group(root, x, 0.003, z);
      t.userData.part = 'lid';
      box(t, T - 0.014, 0.02, T - 0.014, shade, 0, 0, 0);
      box(t, 0.04, 0.021, 0.04, P.tileDark, T / 2 - 0.03, 0.001, T / 2 - 0.03);
      if (s.open) { t.position.set(x + T * 0.55, 0.06, z); t.rotation.z = -0.5; }
      tapAll(t, () => { fx.sound('tap'); if (!s.open) fx.tween(t.position, 'y', 0.012, 70, true); });
    }
    return { fit: 1.2, y: -0.05 };
  },

  // The concrete bed's corner, worn smooth on top, and a steel spoon on it.
  // Drag the spoon along the edge to grind it (fx.pull): bright filings
  // gather, and its bowl goes flat at the tip (s.open: ground).
  'prison-grind'(root, s, fx) {
    box(root, 1.4, 0.45, 0.8, P.concrete, 0, -0.22, 0);
    box(root, 1.4, 0.02, 0.02, P.concreteDark, 0, 0.0, 0.4); // the edge
    const rnd = seeded(9);
    for (let i = 0; i < 18; i++) box(root, 0.02 + rnd() * 0.04, 0.003, 0.01, P.concreteDark, -0.6 + rnd() * 1.2, -0.05 - rnd() * 0.35, 0.401);
    // the mattress laid back from the corner
    box(root, 1.1, 0.1, 0.62, P.blanket, -0.15, 0.05, -0.08);
    const spoon = group(root, 0.2, 0.012, 0.36);
    spoon.scale.setScalar(1.6);
    spoon.userData.part = 'spoon';
    box(spoon, 0.2, 0.008, 0.024, P.steelLight, -0.08, 0, 0);
    if (s.open) box(spoon, 0.06, 0.004, 0.05, P.steelLight, 0.06, 0, 0); // flat
    else ball(spoon, 0.03, P.steelLight, 0.06, 0.004, 0, [1.2, 0.3, 0.9]);
    const dust = group(root, 0, 0.002, 0.42);
    for (let i = 0; i < 12; i++) box(dust, 0.006, 0.003, 0.006, P.steelLight, -0.1 + rnd() * 0.5, 0, rnd() * 0.04);
    dust.visible = !!s.open;
    let strokes = 0;
    if (s.act && fx.pull) fx.pull(spoon, () => { strokes++; fx.sound('scrape'); if (strokes > 3) dust.visible = true; }, false);
    tapAll(spoon, () => { fx.sound('scrape'); fx.tween(spoon.position, 'x', 0.05, 120, true); });
    return { fit: 1.0, y: -0.1 };
  },

  // The bunk: a steel frame bolted to the wall, a thin mattress, the pillow,
  // the grey blanket, and a place under it for shoes. The rules board says a
  // sleeper lies head to the door; s.open shows the made-up sleeper.
  'prison-bunk'(root, s, fx) {
    const L = 1.9, W = 0.8;
    for (const y of [0, 0.9]) {
      box(root, L, 0.05, W, P.steel, 0, y, 0);
      box(root, L - 0.06, 0.1, W - 0.06, P.inmateDark, 0, y + 0.075, 0); // mattress
      for (let i = 0; i < 5; i++) box(root, L - 0.08, 0.004, 0.01, P.inmate, 0, y + 0.126, -W / 2 + 0.1 + i * 0.15);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(root, 0.05, 1.5, 0.05, P.steelDark, sx * (L / 2 - 0.03), 0.3, sz * (W / 2 - 0.03));
    for (let i = 0; i < 4; i++) box(root, 0.025, 0.025, W, P.steelDark, L / 2 - 0.03, 0.2 + i * 0.22, 0); // the ladder end
    for (const sx of [-1, 1]) for (const y of [0.02, 0.92]) screw(root, sx * (L / 2 - 0.2), y, -W / 2 - 0.005, 0.015);
    // the door end: a painted arrow on the frame, worn
    sign(fx, root, 0.3, 0.06, (c, w, h) => { c.fillStyle = P.paint; c.fillRect(0, 0, w, h); print(c, h * 0.7, P.red, true); c.fillText('◀ DOOR', w / 2, h / 2); }, -L / 2 + 0.25, -0.05, W / 2 + 0.003);
    const made = !!s.open, y0 = 0.13;
    // pillow and blanket, where they are now
    const pillow = group(root, made ? -L / 2 + 0.25 : L / 2 - 0.3, y0 + 0.05, 0);
    ball(pillow, 0.2, P.pillow, 0, 0, 0, [1.1, 0.35, 1.6]);
    const blanket = group(root, made ? 0.15 : 0.55, y0 + 0.02, 0);
    box(blanket, made ? 1.3 : 0.5, made ? 0.12 : 0.18, W - 0.1, P.blanket, 0, made ? 0.04 : 0.06, 0);
    if (made) { ball(blanket, 0.2, P.blanket, -0.35, 0.1, 0, [1.4, 0.5, 1.3]); ball(blanket, 0.18, P.blanket, 0.25, 0.08, 0.05, [1.8, 0.45, 1.1]); } // (the rolled clothes under it: a shoulder, a hip)
    if (!made) for (let i = 0; i < 3; i++) box(blanket, 0.5, 0.012, W - 0.12, '#4a4e5b', 0, 0.02 + i * 0.05, 0.002);
    // shoes under, side by side (made) or kicked about
    const shoes = group(root, made ? -L / 2 + 0.3 : 0.4, -0.72, made ? W / 2 - 0.1 : 0.6);
    for (const sx of [-1, 1]) {
      const sh = group(shoes, sx * 0.07, 0, 0);
      if (!made) sh.rotation.y = sx * 0.8;
      box(sh, 0.09, 0.06, 0.24, '#2b2b2e', 0, 0.03, 0);
      box(sh, 0.09, 0.02, 0.26, '#f2f0ea', 0, 0.0, 0);
    }
    tapAll(pillow, () => { fx.sound('tap'); fx.tween(pillow.scale, 'y', 0.85, 90, true); });
    return { fit: 1.6, y: 0.2 };
  },

  // The rules board: a steel plate on four screws, six numbered rules as
  // pictures (head to the door, shoes under the bed, the blanket to the
  // shoulders, no talking, lights out, stand at roll call).
  'prison-rules'(root, s, fx) {
    box(root, 1.3, 1.1, 0.03, P.paint, 0, 0, -0.03).userData.backdrop = true;
    box(root, 0.9, 0.8, 0.012, P.steelLight, 0, 0, 0);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) screw(root, sx * 0.41, sy * 0.36, 0.008);
    sign(fx, root, 0.82, 0.72, (c, w, h) => {
      c.fillStyle = '#eef0ea'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#20324a'; c.fillRect(0, 0, w, h * 0.13);
      print(c, h * 0.075, '#fff', true); c.fillText('7동  BLOCK 7', w / 2, h * 0.066);
      // six rules as pictures, big enough to read on a phone
      const ink = '#20324a';
      const bed = (x, y, L) => { c.fillStyle = '#7b8794'; c.fillRect(x - L / 2, y, L, 6); c.fillRect(x - L / 2, y, 4, 16); c.fillRect(x + L / 2 - 4, y, 4, 16); };
      const door = (x, y) => { c.strokeStyle = ink; c.lineWidth = 3; c.strokeRect(x - 9, y - 26, 18, 32); c.fillStyle = ink; c.fillRect(x + 3, y - 10, 3, 3); };
      // (how a sleeper lies is a run's: s.data { head: door | wall, shoes: under | foot, blanket: shoulder | chest })
      const R = { head: 'door', shoes: 'under', blanket: 'shoulder', ...(s.data || {}) };
      const rows = [
        (x, y) => { door(x - 62, y + 2); bed(x + 5, y, 80); c.fillStyle = ink; const hx = R.head === 'door' ? x - 27 : x + 37, bx = R.head === 'door' ? x - 20 : x - 26; c.beginPath(); c.arc(hx, y - 7, 7, 0, 7); c.fill(); c.fillRect(bx, y - 11, 56, 10); },
        (x, y) => { bed(x, y - 12, 90); c.fillStyle = ink; const sx = R.shoes === 'under' ? x - 22 : x + 50, sy = R.shoes === 'under' ? y + 6 : y - 4; c.fillRect(sx, sy, 18, 8); c.fillRect(sx + 24 * (R.shoes === 'under' ? 1 : 0), sy + (R.shoes === 'under' ? 0 : 10), 18, 8); },
        (x, y) => { bed(x, y, 90); c.fillStyle = ink; c.beginPath(); c.arc(x - 34, y - 7, 7, 0, 7); c.fill(); const top = R.blanket === 'shoulder' ? x - 26 : x - 8; c.fillStyle = '#5a5f6e'; c.fillRect(top, y - 14, x + 44 - top, 14); c.strokeStyle = P.red; c.lineWidth = 2; c.beginPath(); c.moveTo(top - 1, y - 20); c.lineTo(top - 1, y + 2); c.stroke(); },
        (x, y) => { c.fillStyle = ink; c.beginPath(); c.arc(x, y - 4, 14, 0, 7); c.fill(); c.fillStyle = '#eef0ea'; c.fillRect(x - 6, y + 1, 12, 3); c.strokeStyle = P.red; c.lineWidth = 4; c.beginPath(); c.arc(x, y - 4, 20, 0, 7); c.moveTo(x - 14, y - 18); c.lineTo(x + 14, y + 10); c.stroke(); },
        (x, y) => { c.fillStyle = ink; c.beginPath(); c.arc(x - 16, y - 8, 10, 0, 7); c.fill(); c.fillRect(x - 21, y + 1, 10, 7); c.beginPath(); c.arc(x + 22, y - 4, 12, 0, 7); c.fill(); c.fillStyle = '#eef0ea'; c.beginPath(); c.arc(x + 28, y - 8, 11, 0, 7); c.fill(); },
        (x, y) => { c.fillStyle = ink; for (const dx of [-16, 16]) { c.beginPath(); c.arc(x + dx, y - 16, 6, 0, 7); c.fill(); c.fillRect(x + dx - 5, y - 9, 10, 22); } },
      ];
      for (let i = 0; i < 6; i++) {
        const col = i % 2, row = Math.floor(i / 2), x = w * (0.3 + col * 0.46), y = h * (0.32 + row * 0.26);
        c.fillStyle = '#ffffff'; c.fillRect(x - w * 0.21, y - h * 0.11, w * 0.42, h * 0.22);
        c.strokeStyle = '#c9ccc4'; c.lineWidth = 1; c.strokeRect(x - w * 0.21, y - h * 0.11, w * 0.42, h * 0.22);
        print(c, h * 0.06, ink, true); c.fillText(String(i + 1), x - w * 0.18, y - h * 0.07);
        rows[i](x + w * 0.02, y);
      }
    }, 0, 0, 0.008);
    return { fit: 0.9, y: 0 };
  },

  // The tunnel's end: a face of packed earth with stones in it, the last
  // inmate's timber props, his scrape marks, and a dirt heap with a
  // pillowcase. Rub the face with the spoon in hand and it falls back.
  'prison-dig'(root, s, fx) {
    const rnd = seeded(41);
    // the tunnel's walls and roof
    box(root, 1.2, 0.04, 1.6, P.soilDark, 0, -0.42, -0.2);
    for (const sx of [-1, 1]) box(root, 0.04, 0.84, 1.6, P.soil, sx * 0.6, 0, -0.2);
    box(root, 1.2, 0.04, 1.6, P.soilDark, 0, 0.42, -0.2);
    // timber props: two posts and a cap
    for (const sx of [-1, 1]) box(root, 0.07, 0.8, 0.07, P.timber, sx * 0.52, 0, 0.35);
    box(root, 1.12, 0.07, 0.08, P.timberDark, 0, 0.37, 0.35);
    // the face, a part pushed back as I dig
    const face = group(root, 0, 0, -0.5);
    face.userData.part = 'face';
    box(face, 1.12, 0.8, 0.06, P.soil, 0, 0, 0);
    for (let i = 0; i < 26; i++) ball(face, 0.04 + rnd() * 0.06, rnd() < 0.5 ? P.soilLight : P.soilDark, -0.5 + rnd(), -0.35 + rnd() * 0.7, 0.03, [1, 0.8, 0.4]);
    for (let i = 0; i < 6; i++) ball(face, 0.03 + rnd() * 0.04, P.stone, -0.45 + rnd() * 0.9, -0.3 + rnd() * 0.6, 0.05, [1.2, 0.9, 0.6]);
    for (let i = 0; i < 7; i++) box(face, 0.012, 0.18, 0.01, P.soilDark, -0.4 + i * 0.13, 0.05 + rnd() * 0.1, 0.06, { rz: 0.3 }); // spoon scrapes
    if (s.open) face.position.z = -1.0;
    // the heap and the pillowcase sack
    const heap = group(root, -0.28, -0.4, 0.15);
    for (let i = 0; i < 9; i++) ball(heap, 0.08 + rnd() * 0.06, rnd() < 0.5 ? P.soil : P.soilLight, rnd() * 0.25 - 0.12, 0, rnd() * 0.25 - 0.12, [1, 0.45, 1]);
    const sack = group(root, 0.3, -0.33, 0.2);
    ball(sack, 0.14, P.pillow, 0, 0, 0, [1, 0.6, 1.3]);
    box(sack, 0.04, 0.02, 0.06, P.clothShade, 0, 0.07, -0.18);
    tapAll(face, () => { fx.sound('dig'); fx.tween(face.position, 'z', face.position.z - 0.02, 90, true); });
    return { fit: 1.0, y: 0 };
  },

  // Where the tunnel splits in three, each way with a pipe over it: one
  // beaded with water and breathing steam, one red with rust, one a bundle of
  // cables in a cracked sleeve. (Which is which way: s.data.order, a run's.)
  'prison-pipes'(root, s, fx) {
    const order = s.data?.order || ['rust', 'steam', 'cable'];
    box(root, 2.2, 0.04, 1.2, P.soilDark, 0, -0.45, 0);
    box(root, 2.2, 0.9, 0.04, P.soil, 0, 0, -0.6);
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 0.72;
      // the way: a dark mouth in the back wall
      box(root, 0.5, 0.6, 0.02, '#1a120b', x, -0.12, -0.575);
      for (const sx of [-1, 1]) box(root, 0.05, 0.66, 0.06, P.timber, x + sx * 0.28, -0.1, -0.55);
      box(root, 0.62, 0.05, 0.07, P.timberDark, x, 0.24, -0.55);
      const kind = order[i], pg = group(root, x, 0.34, -0.2);
      if (kind === 'steam') {
        cyl(pg, 0.05, 1.0, P.steel, 0, 0, 0, 'z', 14);
        ring(pg, 0.055, 0.008, P.steelDark, 0, 0, 0.2);
        for (let k = 0; k < 7; k++) ball(pg, 0.008, '#bfe1e6', -0.03 + (k % 3) * 0.03, -0.05, -0.35 + k * 0.1, [1, 1.4, 1]);
        for (let k = 0; k < 4; k++) { const st = new THREE.Mesh(geo('steam', () => new THREE.SphereGeometry(0.06, 10, 8)), steamMat); st.position.set(0.02 * k, 0.07 + k * 0.05, -0.1 + k * 0.08); st.scale.setScalar(0.45 + k * 0.25); pg.add(st); }
      } else if (kind === 'rust') {
        cyl(pg, 0.045, 1.0, P.rust, 0, 0, 0, 'z', 12);
        for (let k = 0; k < 5; k++) ball(pg, 0.02, P.rustDark, 0.03 * (k % 2 ? 1 : -1), 0.02, -0.4 + k * 0.2, [1.4, 0.6, 1]);
        ring(pg, 0.05, 0.009, P.rustDark, 0, 0, -0.1);
      } else {
        for (let k = 0; k < 4; k++) cyl(pg, 0.016, 1.0, ['#26272a', '#3d3f44', '#6b4a2e', '#1f2b3a'][k], (k % 2) * 0.034 - 0.017, Math.floor(k / 2) * 0.034 - 0.017, 0, 'z', 8);
        cyl(pg, 0.045, 0.3, '#8b8f93', 0, 0, 0.2, 'z', 12);
        box(pg, 0.01, 0.06, 0.12, P.soilDark, 0.04, 0, 0.2); // the crack in the sleeve
      }
      tapAll(pg, () => { fx.sound('tap'); fx.tween(pg.position, 'y', 0.33, 60, true); });
    }
    return { fit: 1.4, y: 0 };
  },

  // The duty roster on its clipboard: seven days across, six guards down,
  // shift marks in each square and a red 휴가 stamp on one name today.
  // (s.data: { names, off, today }.)
  'prison-roster'(root, s, fx) {
    const d = s.data || { names: ['KANG', 'MIN', 'SEO', 'YOON', 'HAN', 'BAEK'], off: 3, today: 6, rest: [1, 4, 0, 6, 2, 5], chief: 0 };
    box(root, 0.62, 0.86, 0.015, '#6b4f33', 0, 0, 0);
    box(root, 0.22, 0.06, 0.03, P.steelLight, 0, 0.42, 0.015);
    cyl(root, 0.012, 0.18, P.steel, 0, 0.45, 0.03, 'x', 8);
    sign(fx, root, 0.56, 0.76, (c, w, h) => {
      c.fillStyle = P.paper; c.fillRect(0, 0, w, h);
      print(c, h * 0.04, P.ink, true); c.fillText('근무표  DUTY ROSTER', w / 2, h * 0.06);
      const days = ['월', '화', '수', '목', '금', '토', '일'], cx = (j) => w * (0.32 + j * 0.095), ry = (i) => h * (0.2 + i * 0.12);
      print(c, h * 0.032, P.ink, true);
      days.forEach((dd, j) => { if (j === d.today) { c.fillStyle = '#ffe9a0'; c.fillRect(cx(j) - w * 0.045, h * 0.1, w * 0.09, h * 0.8); c.fillStyle = P.ink; } c.fillText(dd, cx(j), h * 0.13); });
      c.strokeStyle = '#9a9384'; c.lineWidth = 1;
      for (let i = 0; i <= 6; i++) { c.beginPath(); c.moveTo(w * 0.04, ry(i) - h * 0.06); c.lineTo(w * 0.97, ry(i) - h * 0.06); c.stroke(); }
      d.names.forEach((nm, i) => {
        print(c, h * 0.032, P.ink, true); c.fillText((i === d.chief ? '★' : '') + nm, w * 0.14, ry(i));
        days.forEach((_, j) => { hand(c, h * 0.034, P.ink); c.fillText(j === d.rest[i] ? '–' : '○', cx(j), ry(i)); });
      });
      print(c, h * 0.03, P.ink, true); c.textAlign = 'left'; c.fillText('★ 간수장 HEAD GUARD    – 휴무 REST', w * 0.05, h * 0.95); c.textAlign = 'center';
      // the red 휴가 stamp on today's absent guard
      c.save(); c.translate(cx(d.today), ry(d.off)); c.rotate(-0.25); c.strokeStyle = P.red; c.lineWidth = 3; c.strokeRect(-w * 0.07, -h * 0.025, w * 0.14, h * 0.05); print(c, h * 0.03, P.red, true); c.fillText('휴가', 0, 1); c.restore();
    }, 0, -0.03, 0.009);
    return { fit: 0.75, y: 0 };
  },

  // The rail of pressed guard uniforms in the laundry: six shirts on
  // hangers, each with its name badge and its size tag at the neck (tap one
  // to turn it and read the tag). (s.data: { names, sizes }.)
  'prison-uniforms'(root, s, fx) {
    const d = s.data || { names: ['KANG', 'MIN', 'SEO', 'YOON', 'HAN', 'BAEK'], sizes: ['100', '95', '105', '95', '100', '90'] };
    cyl(root, 0.018, 2.3, P.steelLight, 0, 0.55, 0, 'x', 10);
    for (const sx of [-1, 1]) { box(root, 0.04, 1.3, 0.04, P.steel, sx * 1.15, -0.1, 0); box(root, 0.04, 0.04, 0.5, P.steel, sx * 1.15, -0.74, 0); }
    for (let i = 0; i < 6; i++) {
      const g = group(root, -0.95 + i * 0.38, 0.52, 0);
      shirt(g, P.guard, P.guardDark, d.names[i], d.sizes[i], fx, true);
      let turned = false;
      tapAll(g, () => { turned = !turned; fx.sound('cloth'); fx.tween(g.rotation, 'y', turned ? Math.PI : 0, 260); });
    }
    return { fit: 1.45, y: 0.1 };
  },

  // The broken washer: a steel drum machine with a round glass door, dials,
  // a cardboard 고장 tag on a string, and at its foot the filter cap. Turn
  // the cap and it comes off: a bar of soap jammed in the trap, and a sheet.
  'prison-washer'(root, s, fx) {
    box(root, 1.0, 1.1, 0.9, P.steelLight, 0, 0, 0);
    box(root, 1.01, 0.17, 0.91, P.steel, 0, 0.47, 0); // (a hair wider than the body: no shared faces)
    for (let i = 0; i < 3; i++) { cyl(root, 0.04, 0.03, P.rubber, -0.3 + i * 0.16, 0.47, 0.46, 'z', 14); box(root, 0.006, 0.03, 0.004, '#fff', -0.3 + i * 0.16, 0.48, 0.477); }
    box(root, 0.16, 0.07, 0.004, '#132018', 0.3, 0.47, 0.452);
    ring(root, 0.3, 0.04, P.steelDark, 0, 0.02, 0.46);
    const glass = new THREE.Mesh(geo('washerGlass', () => new THREE.CircleGeometry(0.28, 28)), glassMat);
    glass.position.set(0, 0.02, 0.47); root.add(glass);
    cyl(root, 0.27, 0.004, '#24282c', 0, 0.02, 0.452, 'z', 28); // the drum seen through the glass
    for (let i = 0; i < 3; i++) box(root, 0.05, 0.12, 0.006, '#6a7177', Math.sin(i * 2.1) * 0.17, 0.02 + Math.cos(i * 2.1) * 0.17, 0.456, { rz: -i * 2.1 }); // its paddles
    box(root, 0.06, 0.12, 0.05, P.steelDark, 0.34, 0.02, 0.48); // the door handle
    // the tag on a string from a dial
    const tag = group(root, -0.3, 0.38, 0.48);
    box(tag, 0.004, 0.12, 0.004, '#b8a77a', 0, -0.06, 0);
    sign(fx, tag, 0.22, 0.12, (c, w, h) => { c.fillStyle = '#c9a874'; c.fillRect(0, 0, w, h); print(c, h * 0.42, P.red, true); c.fillText('고장', w / 2, h * 0.38); print(c, h * 0.22, P.ink); c.fillText('OUT OF ORDER', w / 2, h * 0.75); }, 0, -0.16, 0.003);
    tapAll(tag, () => { fx.sound('tap'); fx.tween(tag.rotation, 'z', 0.25, 160, true); });
    // the filter at its foot: a round cap with two grips
    const cap = group(root, 0.32, -0.44, 0.455);
    cap.userData.part = 'cap';
    cyl(cap, 0.07, 0.03, P.steel, 0, 0, 0, 'z', 20);
    box(cap, 0.11, 0.02, 0.025, P.steelDark, 0, 0, 0.02);
    cyl(root, 0.06, 0.02, '#1a1c1e', 0.32, -0.44, 0.448, 'z', 20); // the trap behind it
    const inside = group(root, 0.32, -0.44, 0.46);
    box(inside, 0.08, 0.035, 0.05, P.soap, 0, 0, 0);
    box(inside, 0.03, 0.006, 0.002, P.soapDark, 0, 0.005, 0.026);
    inside.visible = !!s.open;
    if (s.open) { cap.position.set(0.5, -0.53, 0.5); cap.rotation.x = 1.2; }
    let turns = 0;
    tapAll(cap, () => { if (s.open) return; turns++; fx.sound('creak'); fx.tween(cap.rotation, 'z', cap.rotation.z - 1.0, 200); });
    void turns;
    return { fit: 1.2, y: -0.08 };
  },

  // The workbench vice with a block of pine in its jaws, a flat file beside
  // it, and the bar of soap with a key pressed into it. Turn the handle and
  // the jaw closes. (s.data.cuts: the key's five cut depths, 0..3.)
  'prison-vise'(root, s, fx) {
    const cuts = s.data?.cuts || [2, 0, 3, 1, 2];
    box(root, 1.6, 0.08, 0.8, P.oak, 0, -0.2, 0);
    for (let i = 0; i < 5; i++) box(root, 1.6, 0.002, 0.003, P.timberDark, 0, -0.159, -0.3 + i * 0.15);
    // the vice: a cast base, the fixed jaw, the sliding jaw on its screw, the handle
    box(root, 0.3, 0.06, 0.24, P.steelDark, -0.2, -0.13, 0);
    box(root, 0.06, 0.2, 0.22, P.steel, -0.32, 0.0, 0);
    const jaw = group(root, -0.08, 0, 0);
    jaw.userData.part = 'jaw';
    box(jaw, 0.06, 0.2, 0.22, P.steel, 0, 0, 0);
    cyl(root, 0.015, 0.4, P.steelLight, 0.02, -0.02, 0, 'x', 10);
    const handle = group(root, 0.22, -0.02, 0);
    cyl(handle, 0.009, 0.24, P.steelLight, 0, 0, 0, 'y', 8);
    for (const sy of [-1, 1]) ball(handle, 0.018, P.steelDark, 0, sy * 0.12, 0);
    tapAll(handle, () => { fx.sound('creak'); fx.tween(handle.rotation, 'x', handle.rotation.x + 1.6, 260); fx.tween(jaw.position, 'x', -0.2, 260); });
    // the pine blank between the jaws, its cuts as far as they are filed
    const blank = group(root, -0.2, 0.12, 0);
    box(blank, 0.1, 0.06, 0.02, P.pine, 0, 0, 0);
    const done = s.open ? cuts : [0, 0, 0, 0, 0];
    for (let i = 0; i < 5; i++) box(blank, 0.016, 0.06 - done[i] * 0.012, 0.022, P.pine, -0.04 + i * 0.02, 0.06 - (0.06 - done[i] * 0.012) / 2 + 0.03, 0.0);
    // the file, the soap
    const file = group(root, 0.25, -0.15, 0.22);
    box(file, 0.3, 0.008, 0.03, '#6f757b', 0, 0, 0, { ry: 0.3 });
    box(file, 0.1, 0.025, 0.03, P.timberDark, -0.18, 0.004, -0.05, { ry: 0.3 });
    tapAll(file, () => { fx.sound('scrape'); fx.tween(file.position, 'x', 0.3, 80, true); });
    // the soap: a big bar at the front, the key pressed deep into it (dark), its
    // five notches numbered from the left, faint lines at depths 1, 2, 3
    const soap = group(root, -0.25, -0.13, 0.27);
    box(soap, 0.36, 0.05, 0.2, P.soap, 0, -0.005, 0);
    box(soap, 0.34, 0.012, 0.18, P.soap, 0, 0.024, 0);
    sign(fx, soap, 0.34, 0.18, (c, w, h) => {
      c.fillStyle = P.soap; c.fillRect(0, 0, w, h);
      const ink = '#6b5328', y0 = h * 0.3, y1 = h * 0.62, step = (y1 - y0) * 0.25;
      const xs = (i) => w * (0.42 + i * 0.1);
      c.fillStyle = ink;
      c.beginPath(); c.arc(w * 0.17, h * 0.46, h * 0.24, 0, 7); c.fill();
      c.fillStyle = P.soap; c.beginPath(); c.arc(w * 0.17, h * 0.46, h * 0.09, 0, 7); c.fill();
      c.fillStyle = ink; c.fillRect(w * 0.3, y0, w * 0.64, y1 - y0);
      for (let i = 0; i < 5; i++) if (cuts[i]) { c.fillStyle = P.soap; c.fillRect(xs(i) - w * 0.032, y1 - cuts[i] * step, w * 0.064, cuts[i] * step + 1); }
      c.strokeStyle = 'rgba(60,40,15,0.45)'; c.lineWidth = 1; c.setLineDash([2, 2]);
      for (let d = 1; d <= 3; d++) { c.beginPath(); c.moveTo(w * 0.36, y1 - d * step); c.lineTo(w * 0.92, y1 - d * step); c.stroke(); }
      c.setLineDash([]);
      c.fillStyle = ink; c.font = `900 ${Math.round(h * 0.16)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      for (let i = 0; i < 5; i++) c.fillText(String(i + 1), xs(i), h * 0.8);
    }, 0, 0.0305, 0, { rx: -Math.PI / 2 });
    return { fit: 1.0, y: -0.05 };
  },

  // The corridor's round wall clock (a red second hand) over the patrol
  // sheet: rounds every four minutes, two minutes down the stairs.
  'prison-patrol'(root, s, fx) {
    box(root, 1.2, 1.3, 0.03, P.paint, 0, 0, -0.03).userData.backdrop = true;
    const clock = group(root, 0, 0.34, 0);
    cyl(clock, 0.22, 0.05, '#ecedea', 0, 0, 0, 'z', 32);
    ring(clock, 0.22, 0.02, P.ink, 0, 0, 0.02);
    sign(fx, clock, 0.4, 0.4, (c, w, h) => {
      c.fillStyle = '#ecedea'; c.fillRect(0, 0, w, h); print(c, h * 0.09, P.ink, true);
      for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2; c.fillText(String(i), w / 2 + Math.sin(a) * w * 0.38, h / 2 - Math.cos(a) * h * 0.38); }
      for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2; c.fillRect(w / 2 + Math.sin(a) * w * 0.46 - 1, h / 2 - Math.cos(a) * h * 0.46 - 1, 2, 2); }
    }, 0, 0, 0.027);
    const at = s.data?.time || [4, 22];
    const hourHand = group(clock, 0, 0, 0.03), minHand = group(clock, 0, 0, 0.032), secHand = group(clock, 0, 0, 0.034);
    box(hourHand, 0.014, 0.11, 0.004, P.ink, 0, 0.05, 0);
    box(minHand, 0.01, 0.17, 0.004, P.ink, 0, 0.08, 0);
    box(secHand, 0.004, 0.18, 0.004, P.red, 0, 0.07, 0);
    hourHand.rotation.z = -((at[0] % 12) + at[1] / 60) / 12 * Math.PI * 2;
    minHand.rotation.z = -at[1] / 60 * Math.PI * 2;
    secHand.rotation.z = -1.2;
    cyl(clock, 0.012, 0.01, P.ink, 0, 0, 0.038, 'z', 10);
    tapAll(clock, () => { fx.sound('tock'); fx.tween(secHand.rotation, 'z', secHand.rotation.z - 0.105, 80); });
    // the sheet below it, pinned
    sign(fx, root, 0.7, 0.42, (c, w, h) => {
      c.fillStyle = P.paper; c.fillRect(0, 0, w, h);
      print(c, h * 0.08, P.ink, true); c.fillText('순찰 PATROL  B', w / 2, h * 0.1);
      // a strip of time: four minutes a round, the last two on the stairs
      const x0 = w * 0.08, x1 = w * 0.92, y = h * 0.5;
      for (let k = 0; k < 4; k++) {
        const a = x0 + (x1 - x0) * k / 4, b = x0 + (x1 - x0) * (k + 0.5) / 4, e = x0 + (x1 - x0) * (k + 1) / 4;
        c.fillStyle = '#20324a'; c.fillRect(a, y - h * 0.08, b - a, h * 0.16);
        c.fillStyle = '#d9dcd2'; c.fillRect(b, y - h * 0.08, e - b, h * 0.16);
        print(c, h * 0.065, P.ink); c.fillText(':' + String(k * 4).padStart(2, '0'), a, y + h * 0.2);
      }
      c.fillStyle = '#20324a'; c.fillRect(x0, h * 0.82, w * 0.05, h * 0.06); print(c, h * 0.06, P.ink); c.textAlign = 'left'; c.fillText('복도 CORRIDOR', x0 + w * 0.07, h * 0.85);
      c.fillStyle = '#d9dcd2'; c.fillRect(w * 0.55, h * 0.82, w * 0.05, h * 0.06); c.fillStyle = P.ink; c.fillText('계단 STAIRS', w * 0.62, h * 0.85);
    }, 0, -0.27, 0.002);
    cyl(root, 0.012, 0.01, P.red, -0.32, -0.08, 0.006, 'z', 8);
    cyl(root, 0.012, 0.01, P.red, 0.32, -0.08, 0.006, 'z', 8);
    return { fit: 0.95, y: 0.02 };
  },

  // The key board in the guard room: a wooden panel with seven brass hooks,
  // a day's tag over each, keys hanging on six and one hook bare.
  // (s.data: { days, empty }.)
  'prison-keys'(root, s, fx) {
    const d = s.data || { days: ['월', '화', '수', '목', '금', '토', '일'], empty: -1 };
    box(root, 1.3, 0.9, 0.03, P.paint, 0, 0, -0.04).userData.backdrop = true;
    box(root, 1.0, 0.5, 0.03, P.timber, 0, 0, 0);
    box(root, 1.04, 0.03, 0.04, P.timberDark, 0, 0.26, 0.005);
    box(root, 1.04, 0.03, 0.04, P.timberDark, 0, -0.26, 0.005);
    for (const sx of [-1, 1]) screw(root, sx * 0.46, 0.2, 0.017);
    for (let i = 0; i < 7; i++) {
      const x = -0.42 + i * 0.14;
      sign(fx, root, 0.1, 0.06, (c, w, h) => { c.fillStyle = '#f2eedf'; c.fillRect(0, 0, w, h); print(c, h * 0.6, P.ink, true); c.fillText(d.days[i], w / 2, h * 0.55); }, x, 0.15, 0.017);
      cyl(root, 0.007, 0.05, P.brass, x, 0.07, 0.04, 'z', 8);
      box(root, 0.008, 0.02, 0.008, P.brass, x, 0.08, 0.065);
      if (i === d.empty) continue;
      const k = group(root, x, 0.06, 0.06);
      ring(k, 0.022, 0.005, P.steelLight, 0, -0.03, 0);
      box(k, 0.012, 0.1, 0.004, i % 2 ? P.brass : P.steelLight, 0, -0.1, 0);
      box(k, 0.022, 0.012, 0.004, i % 2 ? P.brass : P.steelLight, 0.008, -0.14, 0);
      box(k, 0.016, 0.01, 0.004, i % 2 ? P.brassDark : P.steel, 0.006, -0.12, 0);
      tapAll(k, () => { fx.sound('jingle'); fx.tween(k.rotation, 'z', 0.35, 180, true); });
    }
    return { fit: 0.85, y: 0 };
  },

  // The head guard's steel desk: three drawers with a lock in the top one;
  // open (s.open) it holds the brown evidence envelope and a small hook key.
  'prison-desk'(root, s, fx) {
    box(root, 1.4, 0.05, 0.7, P.steelLight, 0, 0.35, 0);
    box(root, 0.5, 0.7, 0.66, P.steel, 0.42, 0, 0);
    box(root, 0.04, 0.7, 0.66, P.steel, -0.67, 0, 0);
    sign(fx, root, 0.24, 0.06, (c, w, h) => { c.fillStyle = '#20324a'; c.fillRect(0, 0, w, h); print(c, h * 0.55, '#e9c75a', true); c.fillText('간수장', w / 2, h / 2); }, -0.3, 0.41, 0.01, { rx: -0.6 });
    box(root, 0.3, 0.02, 0.22, '#e8e3d2', 0, 0.385, 0.05, { ry: 0.2 }); // a form on top
    for (let i = 0; i < 3; i++) {
      const y = 0.2 - i * 0.23;
      const dr = group(root, 0.42, y, 0.33);
      if (i === 0) dr.userData.part = 'drawer';
      box(dr, 0.46, 0.2, 0.02, P.steelLight, 0, 0, 0);
      box(dr, 0.14, 0.02, 0.03, P.steelDark, 0, 0.03, 0.015);
      if (i === 0) {
        cyl(dr, 0.015, 0.02, P.brass, 0.16, 0.03, 0.012, 'z', 12);
        box(dr, 0.003, 0.014, 0.004, P.ink, 0.16, 0.03, 0.023);
        // its inside: sides, floor, the envelope, the hook key
        box(dr, 0.44, 0.15, 0.01, P.steelDark, 0, -0.02, -0.6);
        for (const sx of [-1, 1]) box(dr, 0.01, 0.15, 0.6, P.steelDark, sx * 0.22, -0.02, -0.3);
        box(dr, 0.44, 0.01, 0.6, P.steelDark, 0, -0.09, -0.3);
        box(dr, 0.3, 0.012, 0.22, '#a5794a', -0.02, -0.08, -0.32);
        sign(fx, dr, 0.26, 0.18, (c, w, h) => { c.fillStyle = '#a5794a'; c.fillRect(0, 0, w, h); print(c, h * 0.13, '#3b2a18', true); c.fillText('CCTV 10/03 23:40', w / 2, h * 0.3); c.strokeStyle = P.red; c.lineWidth = 3; c.strokeRect(w * 0.25, h * 0.5, w * 0.5, h * 0.25); print(c, h * 0.12, P.red, true); c.fillText('원본', w / 2, h * 0.63); }, -0.02, -0.073, -0.32, { rx: -Math.PI / 2 });
        const hk = group(dr, 0.14, -0.08, -0.15);
        cyl(hk, 0.006, 0.08, P.steelLight, 0, 0, 0, 'x', 8);
        ring(hk, 0.012, 0.004, P.steelLight, -0.045, 0, 0, { rx: Math.PI / 2 });
        if (s.open) dr.position.z = 0.33 + 0.5;
        tapAll(dr, () => { fx.sound(s.open ? 'pop' : 'bump'); if (!s.open) fx.tween(dr.position, 'z', 0.35, 70, true); });
      } else tapAll(dr, () => { fx.sound('bump'); fx.tween(dr.position, 'z', 0.36, 70, true); });
    }
    return { fit: 1.15, y: 0.05 };
  },

  // Where the sewer forks: two channels, water moving in both, a tide line
  // on each wall at a different height, and a scrap of paper on the water
  // that drifts the way the water runs. (s.data.out: 0 or 1, the way out.)
  'prison-sewer'(root, s, fx) {
    const out = s.data?.out ?? 1;
    box(root, 2.0, 0.04, 1.8, P.concreteDark, 0, -0.5, 0.1);
    box(root, 2.0, 1.2, 0.04, P.concrete, 0, 0.1, -0.8).userData.backdrop = true;
    for (let i = 0; i < 2; i++) {
      const x = (i ? 1 : -1) * 0.48;
      // the arched mouth: a dark recess, a brick ring
      box(root, 0.7, 0.7, 0.02, '#0e1214', x, -0.12, -0.775);
      ring(root, 0.38, 0.04, P.brickDark, x, -0.12, -0.76, { arc: Math.PI });
      for (const sx of [-1, 1]) box(root, 0.08, 0.36, 0.06, P.brickDark, x + sx * 0.38, -0.3, -0.76);
      // the tide line: the way out runs low, the dead end once filled high
      const tide = i === out ? -0.3 : 0.12;
      box(root, 0.9, 0.025, 0.004, '#4a4f3e', x, tide, -0.776);
      box(root, 0.9, tide + 0.48, 0.002, '#6c6e5c', x, (tide - 0.48) / 2, -0.777);
      // the channel and its water
      box(root, 0.5, 0.04, 1.5, P.concreteDark, x, -0.52, 0.0);
      const w = clear(root, waterMat, 0.46, 0.02, 1.5, x, -0.47, 0.0);
      w.userData.keep = true;
    }
    // the paper boat: drifts to the way out when tapped
    const boat = group(root, 0, -0.45, 0.45);
    box(boat, 0.1, 0.004, 0.06, P.paper, 0, 0, 0);
    box(boat, 0.004, 0.05, 0.05, P.paper, 0, 0.025, 0, { rz: 0.4 });
    tapAll(boat, () => { fx.sound('water'); fx.tween(boat.position, 'x', (out ? 1 : -1) * 0.48, 1400); fx.tween(boat.position, 'z', -0.6, 1400); });
    return { fit: 1.25, y: -0.1 };
  },

  // The yard wall at night: five metres of painted concrete, coils of wire
  // on top, the tower with its searchlight sweeping the wall, and my hook on its
  // knotted sheet rope. (s.data.dark: which of three stretches the light leaves.)
  'prison-wall'(root, s, fx) {
    box(root, 4.0, 3.0, 0.04, P.night, 0, 0.6, -1.6).userData.backdrop = true;
    box(root, 4.0, 0.04, 2.4, '#2a2e33', 0, -0.72, -0.4).userData.backdrop = true;
    box(root, 2.6, 1.4, 0.3, P.concrete, 0, 0, -0.3);
    for (let i = 0; i < 6; i++) box(root, 0.006, 1.4, 0.004, P.concreteDark, -1.3 + i * 0.52, 0, -0.149);
    box(root, 2.7, 0.08, 0.36, P.concreteDark, 0, 0.72, -0.3);
    for (const x of [-1.3, -0.433, 0.433, 1.3]) box(root, 0.07, 1.4, 0.05, P.concreteDark, x, 0, -0.14); // (piers: the wall's three stretches)
    for (let i = 0; i < 9; i++) ring(root, 0.09, 0.006, P.wire, -1.2 + i * 0.3, 0.84, -0.3, { ry: Math.PI / 2 });
    for (let i = 0; i < 5; i++) box(root, 0.02, 0.22, 0.02, P.steelDark, -1.2 + i * 0.6, 0.83, -0.3);
    // the tower and its light, a part that turns
    box(root, 0.3, 1.9, 0.3, P.concreteDark, 1.15, 0.3, -0.7);
    box(root, 0.5, 0.06, 0.5, P.steelDark, 1.15, 1.28, -0.7);
    const lamp = group(root, 1.15, 1.38, -0.7);
    lamp.userData.part = 'light';
    cyl(lamp, 0.07, 0.16, P.steel, 0, 0, 0.06, 'z', 14);
    cyl(lamp, 0.06, 0.005, P.glow, 0, 0, 0.145, 'z', 14).material = mat(P.glow, true);
    // (the light: a beam from the lamp to the wall's top, and the bright patch it makes there)
    const from = new THREE.Vector3(1.15, 1.38, -0.7), to = new THREE.Vector3(0, 0.76, -0.3), dir = new THREE.Vector3(), up = new THREE.Vector3(0, -1, 0);
    const beam = new THREE.Mesh(geo('wallbeam', () => new THREE.ConeGeometry(0.2, 1, 20, 1, true)), beamMat);
    const patch = new THREE.Mesh(geo('wallpatch', () => new THREE.PlaneGeometry(0.5, 0.62)), patchMat);
    const top = new THREE.Mesh(geo('walltop', () => new THREE.PlaneGeometry(0.5, 0.36).rotateX(-Math.PI / 2)), patchMat);
    root.add(beam, patch, top);
    const sweep = (t) => {
      const l = searchlight(t, s.data?.dark ?? null);
      to.x = -1.3 + l.x * 2.6;
      beam.visible = patch.visible = top.visible = l.on;
      dir.subVectors(to, from);
      beam.scale.set(1, dir.length(), 1);
      beam.position.addVectors(from, to).multiplyScalar(0.5);
      lamp.lookAt(root.localToWorld(to.clone()));
      beam.quaternion.setFromUnitVectors(up, dir.normalize());
      patch.position.set(to.x, 0.4, -0.11); top.position.set(to.x, 0.765, -0.3);
    };
    sweep(0);
    fx.ticks?.push(sweep);
    tapAll(lamp, () => fx.sound('hum'));
    // the rope: knotted sheets and the hook
    const rope = group(root, -0.6, -0.65, 0.1);
    for (let i = 0; i < 5; i++) { box(rope, 0.06, 0.18, 0.03, P.cloth, 0, i * 0.2, 0, { rz: (i % 2 ? 0.08 : -0.08) }); ball(rope, 0.04, P.clothShade, 0, i * 0.2 + 0.1, 0); }
    const hook = group(rope, 0, 1.08, 0);
    cyl(hook, 0.012, 0.16, P.steelDark, 0, 0, 0, 'y', 8);
    for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2; const tine = group(hook, 0, 0.08, 0); tine.rotation.y = a; ring(tine, 0.05, 0.009, P.steelDark, 0.05, 0, 0, { arc: Math.PI * 0.8, rz: -Math.PI * 0.1 }); }
    tapAll(rope, () => { fx.sound('cloth'); fx.tween(rope.rotation, 'z', 0.12, 200, true); });
    return { fit: 2.3, y: 0.3 };
  },
};
