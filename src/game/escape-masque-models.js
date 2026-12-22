// 「자정의 가면무도회」's close-ups: each thing the game is played on, alone and
// large at the top of its panel, worked there by hand: a coat's pocket turned
// out, the opera glasses' focus wheel, the cake cut where the fan said, gears
// set on their axles, the rope wound round the cleat. Only what can be seen
// is drawn; the panel below says nothing a lock would not show.
// A model is (root, s, fx) → { fit, y } (game/escape-closeup.js).
import { mat, geo, box, cyl, group, sign } from './escape-closeup.js';
import { Mesh, SphereGeometry, TorusGeometry, ConeGeometry, CylinderGeometry, OctahedronGeometry, DoubleSide, MeshLambertMaterial } from 'three';
import { FEATHER_HEX, MASK_HEX } from '../core/escape-masque.js';
import { SEALS, TEETH } from '../core/escape-masque-rules.js';

const K = {
  gold: '#d4af37', goldDark: '#a0802a', brass: '#c9a23f', wine: '#7a1f33', wineDark: '#4e1222', velvet: '#5b1a2c', cream: '#f4ecd8', paper: '#fbf6e6',
  card: '#f6eedb', ink: '#2a2420', wood: '#7a5433', woodDark: '#4a3020', iron: '#3a3d42', ironLight: '#5a6068', steel: '#a4abb1', chrome: '#d5d9de',
  black: '#17161a', white: '#fbfaf6', glass: '#d8eef6', crystal: '#e9f6ff', rose: '#c8384f', leaf: '#3f7a4a', cake: '#fff4e4', sponge: '#f3d9a4', jam: '#b8283e',
  rope: '#c9b38a', silver: '#c9ced6', wax: '#9c1c2c', fizz: '#f5e3a0', tag: '#efe2c4',
};
const SERIF = 'Georgia, "Times New Roman", serif';
const FONT = 'system-ui, "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
// The seals: what is pressed into the invitation's wax and on the coats' tags (SEALS: the rules').
export const SEAL_ICON = { rose: '🌹', crown: '👑', swan: '🦢', star: '⭐', key: '🗝️', moon: '🌙', harp: '🎼', leaf: '🍃', sun: '☀️' };
export const GLOVE_HEX = { white: '#f6f4ee', black: '#1e1d22' };
const sample = {
  guests: [
    { feather: 'red', mask: 'gold', glove: 'white', glass: 'champagne', shoe: 'heel', brooch: 'star' },
    { feather: 'blue', mask: 'silver', glove: 'black', glass: 'water', shoe: 'flat', brooch: 'moon' },
    { feather: 'green', mask: 'silver', glove: 'white', glass: 'water', shoe: 'heel', brooch: 'moon' },
    { feather: 'purple', mask: 'gold', glove: 'black', glass: 'champagne', shoe: 'flat', brooch: 'star' },
    { feather: 'white', mask: 'silver', glove: 'white', glass: 'champagne', shoe: 'flat', brooch: 'moon' },
    { feather: 'red', mask: 'silver', glove: 'black', glass: 'water', shoe: 'heel', brooch: 'star' },
    { feather: 'blue', mask: 'gold', glove: 'white', glass: 'water', shoe: 'flat', brooch: 'star' },
    { feather: 'green', mask: 'gold', glove: 'black', glass: 'champagne', shoe: 'heel', brooch: 'moon' },
    { feather: 'purple', mask: 'silver', glove: 'white', glass: 'water', shoe: 'heel', brooch: 'star' },
    { feather: 'white', mask: 'gold', glove: 'black', glass: 'champagne', shoe: 'heel', brooch: 'moon' },
  ],
  seal: 'swan', tags: SEALS,
  waltz: [22, 17, 18, 13, 12, 7], partner: [21, 16, 19, 14, 11, 8],
  fans: [0, 3, 5], served: 2,
};

const tapAll = (g, fn) => g.traverse((m) => { m.userData.tap = fn; });
const ball = (g, r, color, x, y, z, glow = false, seg = 14) => { const m = new Mesh(geo('mqs' + r + seg, () => new SphereGeometry(r, seg, Math.max(6, seg - 4))), mat(color, glow)); m.position.set(x, y, z); g.add(m); return m; };
const ring = (g, r, tube, color, x, y, z) => { const m = new Mesh(geo(`mqt${r},${tube}`, () => new TorusGeometry(r, tube, 8, 28)), mat(color)); m.position.set(x, y, z); g.add(m); return m; };
const cone = (g, r, h, color, x, y, z, seg = 8) => { const m = new Mesh(geo(`mqc${r},${h},${seg}`, () => new ConeGeometry(r, h, seg)), mat(color)); m.position.set(x, y, z); g.add(m); return m; };
const gem = (g, r, color, x, y, z, glow = true) => { const m = new Mesh(geo('mqo' + r, () => new OctahedronGeometry(r)), mat(color, glow)); m.position.set(x, y, z); g.add(m); return m; };
// A feather: a stack of thin cones bent along a curve.
function plume(g, color, x, y, z, len = 0.6, lean = -0.4) {
  const f = group(g, x, y, z); f.rotation.z = lean;
  cyl(f, 0.006, len, '#e8e2d0', 0, len / 2, 0, 'y', 5);
  for (let i = 0; i < 9; i++) { const k = i / 9; const c = cone(f, 0.05 * (1 - k * 0.6), 0.16, color, 0, 0.08 + k * len * 0.9, 0, 6); c.rotation.z = Math.sin(k * 3) * 0.2; c.scale.set(1, 1, 0.35); }
  return f;
}
// A guest's portrait as a card shows it: mask, plume, gloves, glass, shoes, brooch.
export function paintGuest(g, x, y, w, h, guest, n, crossed) {
  g.fillStyle = '#fffaf0'; g.fillRect(x, y, w, h); g.strokeStyle = '#b89b6a'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, w - 2, h - 2);
  const cx = x + w / 2;
  g.fillStyle = '#e9c9a8'; g.beginPath(); g.arc(cx, y + h * 0.24, w * 0.18, 0, Math.PI * 2); g.fill(); // face
  g.fillStyle = MASK_HEX[guest.mask]; g.beginPath(); g.ellipse(cx, y + h * 0.22, w * 0.24, h * 0.06, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#111'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * w * 0.09, y + h * 0.22, w * 0.05, h * 0.025, 0, 0, Math.PI * 2); g.fill(); }
  g.strokeStyle = FEATHER_HEX[guest.feather]; g.lineWidth = w * 0.07; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx + w * 0.2, y + h * 0.2); g.quadraticCurveTo(cx + w * 0.38, y + h * 0.06, cx + w * 0.3, y + h * 0.02); g.stroke();
  if (guest.feather === 'white') { g.strokeStyle = '#999'; g.lineWidth = 1; g.stroke(); }
  g.fillStyle = '#3a3346'; g.fillRect(cx - w * 0.2, y + h * 0.36, w * 0.4, h * 0.3); // body
  g.fillStyle = GLOVE_HEX[guest.glove]; g.strokeStyle = '#666'; g.lineWidth = 1;
  for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * w * 0.28, y + h * 0.58, w * 0.07, 0, Math.PI * 2); g.fill(); g.stroke(); }
  g.font = `${Math.round(h * 0.11)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(guest.glass === 'champagne' ? '🥂' : '💧', cx + w * 0.34, y + h * 0.46);
  g.fillStyle = guest.brooch === 'star' ? '#d4af37' : '#c9ced6'; g.fillText(guest.brooch === 'star' ? '★' : '☾', cx, y + h * 0.44);
  g.fillStyle = '#222'; g.fillText(guest.shoe === 'heel' ? '👠' : '👞', cx, y + h * 0.78);
  g.fillStyle = '#5a4630'; g.font = `700 ${Math.round(h * 0.09)}px ${SERIF}`; g.fillText(String(n), x + w * 0.14, y + h * 0.9);
  if (crossed) { g.strokeStyle = '#c0392b'; g.lineWidth = w * 0.06; g.beginPath(); g.moveTo(x + 6, y + 6); g.lineTo(x + w - 6, y + h - 6); g.moveTo(x + w - 6, y + 6); g.lineTo(x + 6, y + h - 6); g.stroke(); }
}

// One champagne flute, its middle at (x, y) and `s` tall (the 🥂 emoji is two glasses: three of them read as six).
function flute(g, x, y, s) {
  g.strokeStyle = K.ink; g.lineWidth = s * 0.06; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(x - s * 0.13, y - s * 0.5); g.lineTo(x - s * 0.09, y); g.quadraticCurveTo(x, y + s * 0.14, x + s * 0.09, y); g.lineTo(x + s * 0.13, y - s * 0.5); g.closePath();
  g.fillStyle = '#f3c65b'; g.fill(); g.stroke();
  g.beginPath(); g.moveTo(x, y + s * 0.08); g.lineTo(x, y + s * 0.46); g.moveTo(x - s * 0.13, y + s * 0.48); g.lineTo(x + s * 0.13, y + s * 0.48); g.stroke();
}
export function masqueModels(io = {}) {
  const clue = () => ({ ...sample, ...(io.clue?.() || {}) });
  return {
    // A coat on its hanger, the tag on a string at the collar; the pocket is turned out by hand.
    coats(root, s, fx) {
      const tags = s.data?.tags?.length ? s.data.tags : clue().tags;
      box(root, 2.4, 0.04, 0.04, K.brass, 0, 0.95, 0); for (const x of [-1.2, 1.2]) cyl(root, 0.03, 2.0, K.brass, x, -0.05, 0);
      [-0.7, 0, 0.7].forEach((x, i) => {
        const coat = group(root, x, 0.95, 0);
        cyl(coat, 0.012, 0.12, K.brass, 0, -0.06, 0, 'y', 6); box(coat, 0.5, 0.03, 0.04, K.woodDark, 0, -0.13, 0, { rz: 0 });
        const col = ['#2e3f5c', '#5a3b2a', '#7a1f33'][i];
        box(coat, 0.56, 1.25, 0.24, col, 0, -0.78, 0); box(coat, 0.6, 0.22, 0.26, col, 0, -0.22, 0); // (body, shoulders)
        for (const sx of [-1, 1]) { box(coat, 0.13, 1.0, 0.2, col, sx * 0.33, -0.66, 0, { rz: sx * 0.06 }); box(coat, 0.16, 0.5, 0.02, '#1a1a1e', sx * 0.08, -0.36, 0.125, { rz: sx * 0.35 }); } // (sleeves, lapels)
        for (let k = 0; k < 3; k++) ball(coat, 0.018, K.gold, 0.06, -0.6 - k * 0.22, 0.125);
        const pocket = group(coat, -0.15, -1.0, 0.125); box(pocket, 0.18, 0.02, 0.02, '#1a1a1e', 0, 0.06, 0.005);
        const flap = group(pocket, 0, 0.07, 0.012); box(flap, 0.18, 0.07, 0.012, col, 0, -0.035, 0);
        tapAll(flap, () => { fx.sound('pop'); fx.tween(flap.rotation, 'x', flap.rotation.x < -0.5 ? 0 : -1.4, 200); });
        // the tag on a string, its seal drawn on it
        cyl(coat, 0.003, 0.18, K.ink, 0.18, -0.28, 0.13, 'y', 4);
        const tag = sign(fx, coat, 0.16, 0.2, (g, w, h) => { g.fillStyle = K.tag; g.fillRect(0, 0, w, h); g.fillStyle = K.ink; g.beginPath(); g.arc(w / 2, h * 0.12, w * 0.06, 0, Math.PI * 2); g.fill(); g.font = `${Math.round(h * 0.5)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(SEAL_ICON[tags[i]], w / 2, h * 0.58); }, 0.18, -0.47, 0.135);
        tapAll(coat, () => { fx.sound('bump'); fx.tween(coat.rotation, 'z', 0.08, 140, true); });
        tapAll(flap, () => { fx.sound('pop'); fx.tween(flap.rotation, 'x', flap.rotation.x < -0.5 ? 0 : -1.4, 200); });
        tag.userData.tap = () => { fx.sound('tock'); fx.tween(tag.rotation, 'y', 0.5, 160, true); };
      });
      return { fit: 1.9, y: 0.0 };
    },
    // The waltz chart, framed: a floor of 5 × 5 tiles, and feet numbered in order, the lady's and the gentleman's.
    waltz(root, s, fx) {
      const c = clue();
      box(root, 1.5, 1.8, 0.08, K.gold, 0, 0, 0); box(root, 1.36, 1.66, 0.02, K.goldDark, 0, 0, 0.045);
      for (const [x, y] of [[-0.75, 0.9], [0.75, 0.9], [-0.75, -0.9], [0.75, -0.9]]) ball(root, 0.06, K.gold, x, y, 0.05);
      sign(fx, root, 1.28, 1.58, (g, w, h) => {
        g.fillStyle = '#f6eedb'; g.fillRect(0, 0, w, h);
        g.fillStyle = K.ink; g.textAlign = 'center'; g.font = `italic 700 ${h * 0.055}px ${SERIF}`; g.fillText('Valse de Minuit', w / 2, h * 0.07);
        const n = 5, side = w * 0.84, cell = side / n, ox = (w - side) / 2, oy = h * 0.13;
        for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) { g.fillStyle = (r + q) % 2 ? '#3b3a3e' : '#efe9df'; g.fillRect(ox + q * cell, oy + r * cell, cell, cell); }
        g.strokeStyle = K.gold; g.lineWidth = 3; g.strokeRect(ox, oy, side, side);
        const foot = (cellNo, k, color, dx) => {
          const x = ox + (cellNo % n + 0.5) * cell + dx * cell * 0.2, y = oy + (Math.floor(cellNo / n) + 0.5) * cell;
          g.fillStyle = color; g.beginPath(); g.ellipse(x, y, cell * 0.13, cell * 0.24, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 1.5; g.stroke();
          g.fillStyle = color === '#c9ced6' ? '#222' : '#fff'; g.font = `800 ${cell * 0.22}px ${FONT}`; g.textBaseline = 'middle'; g.fillText(String(k + 1), x, y);
        };
        c.partner.forEach((cl, k) => foot(cl, k, K.gold, 0.6));
        c.waltz.forEach((cl, k) => foot(cl, k, '#c9ced6', -0.6));
        g.fillStyle = K.ink; g.font = `700 ${h * 0.04}px ${SERIF}`; g.textBaseline = 'alphabetic';
        g.fillStyle = '#c9ced6'; g.fillRect(w * 0.12, h * 0.9, w * 0.06, h * 0.035); g.fillStyle = K.ink; g.fillText('silver', w * 0.28, h * 0.925);
        g.fillStyle = K.gold; g.fillRect(w * 0.56, h * 0.9, w * 0.06, h * 0.035); g.fillStyle = K.ink; g.fillText('gold', w * 0.71, h * 0.925);
        g.font = `italic ${h * 0.035}px ${SERIF}`; g.fillText('— the door is to the south —', w / 2, h * 0.975);
      }, 0, 0, 0.06);
      return { fit: 1.55, y: 0 };
    },
    // The opera glasses on their gold stand at the rail: two barrels, the focus wheel turns.
    glasses(root, s, fx) {
      cyl(root, 0.05, 0.9, K.gold, 0, -0.5, 0, 'y', 12); cyl(root, 0.28, 0.06, K.gold, 0, -0.95, 0, 'y', 20);
      box(root, 0.5, 0.04, 0.3, K.gold, 0, -0.04, 0);
      const head = group(root, 0, 0.18, 0); head.rotation.x = -0.25;
      for (const sx of [-1, 1]) {
        cyl(head, 0.1, 0.42, K.black, sx * 0.13, 0, 0, 'z', 20, 0.12); ring(head, 0.11, 0.018, K.gold, sx * 0.13, 0, 0.21); ring(head, 0.12, 0.018, K.gold, sx * 0.13, 0, -0.21);
        const lens = cyl(head, 0.1, 0.01, '#5d86a8', sx * 0.13, 0, 0.22, 'z', 20); lens.material = mat('#7fb0d6', true);
        cyl(head, 0.13, 0.08, K.wine, sx * 0.13, 0, -0.05, 'z', 20);
      }
      box(head, 0.18, 0.05, 0.05, K.gold, 0, 0.06, 0.05);
      const wheel = group(head, 0, 0.1, -0.02);
      cyl(wheel, 0.06, 0.06, K.gold, 0, 0, 0, 'x', 16); for (let i = 0; i < 10; i++) box(wheel, 0.065, 0.012, 0.012, K.goldDark, 0, Math.sin(i * 0.63) * 0.06, Math.cos(i * 0.63) * 0.06);
      tapAll(wheel, () => { fx.sound('tock'); fx.tween(wheel.rotation, 'x', wheel.rotation.x + 0.9, 200); });
      for (const sx of [-1, 1]) box(root, 0.03, 0.2, 0.03, K.gold, sx * 0.2, 0.06, 0, { rz: sx * 0.3 }); // (the stand's arms)
      return { fit: 0.95, y: -0.1 };
    },
    // "The Language of the Fan": a framed print, six ladies holding a fan six ways, each with its little picture beside.
    fans(root, s, fx) {
      box(root, 2.0, 1.6, 0.08, K.gold, 0, 0, 0); box(root, 1.86, 1.46, 0.02, K.goldDark, 0, 0, 0.045);
      const word = (i) => { const k = 'pose.' + i, w = io.t?.(k); return w && w !== 'escape.masque.' + k ? w : ''; };
      sign(fx, root, 1.78, 1.38, (g, w, h) => {
        g.fillStyle = '#f6eedb'; g.fillRect(0, 0, w, h);
        g.fillStyle = K.ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `italic 700 ${h * 0.07}px ${SERIF}`; g.fillText('The Language of the Fan', w / 2, h * 0.08);
        for (let i = 0; i < 6; i++) {
          const cx = w * (0.18 + (i % 3) * 0.32), cy = h * (0.36 + Math.floor(i / 3) * 0.4);
          g.fillStyle = '#e9c9a8'; g.beginPath(); g.arc(cx - w * 0.05, cy - h * 0.1, h * 0.05, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#7a1f33'; g.fillRect(cx - w * 0.08, cy - h * 0.05, w * 0.06, h * 0.16);
          // the fan: where it is held (by the face, over the heart, low, shut, open high, behind the head)
          const pos = [[0.0, -0.1, 1], [0.0, 0.02, 1], [0.0, 0.12, 1], [0.03, 0.0, 0], [0.02, -0.2, 1], [-0.09, -0.14, 1]][i];
          const fx0 = cx - w * 0.02 + pos[0] * w, fy0 = cy + pos[1] * h;
          g.fillStyle = ['#c8384f', '#2b6fd6', '#2f9a5a', '#7a3fc0', '#d4af37', '#3a2a20'][i];
          if (pos[2]) { g.beginPath(); g.moveTo(fx0, fy0); g.arc(fx0, fy0, h * 0.09, Math.PI * 1.1, Math.PI * 1.9); g.closePath(); g.fill(); } else g.fillRect(fx0 - 2, fy0 - h * 0.08, 5, h * 0.09);
          g.fillStyle = K.ink; g.font = `800 ${h * 0.1}px ${SERIF}`; g.fillText(String(i + 1), cx + w * 0.09, cy - h * 0.02);
          g.font = `${h * 0.04}px ${FONT}`; g.fillText(word(i), cx, cy + h * 0.15);
        }
      }, 0, 0, 0.06);
      return { fit: 1.35, y: 0 };
    },
    // The champagne tower: four tiers of coupes, the bottle beside; the silver tray with what is on it.
    tower(root, s, fx) {
      box(root, 1.6, 0.06, 1.0, K.white, 0, -0.5, 0);
      for (let t = 0; t < 4; t++) { const n = 4 - t; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const x = (i - (n - 1) / 2) * 0.16, z = (j - (n - 1) / 2) * 0.16, y = -0.46 + t * 0.2;
        cyl(root, 0.004, 0.1, K.glass, x, y + 0.05, z, 'y', 5); cyl(root, 0.03, 0.006, K.glass, x, y + 0.003, z, 'y', 10);
        const bowl = cyl(root, 0.07, 0.06, K.glass, x, y + 0.13, z, 'y', 14, 0.03); bowl.material = mat('#cfe8f0'); const fizz = cyl(root, 0.06, 0.005, K.fizz, x, y + 0.155, z, 'y', 14); fizz.material = mat(K.fizz, true);
        bowl.userData.tap = () => { fx.sound('ting'); fx.tween(bowl.position, 'y', bowl.position.y + 0.01, 60, true); };
      } }
      const bottle = group(root, 0.6, -0.47, 0.25); cyl(bottle, 0.06, 0.3, '#1f4a32', 0, 0.15, 0, 'y', 14); cyl(bottle, 0.025, 0.12, '#1f4a32', 0, 0.36, 0, 'y', 10); cyl(bottle, 0.03, 0.06, K.gold, 0, 0.4, 0, 'y', 10); box(bottle, 0.09, 0.08, 0.005, K.cream, 0, 0.15, 0.061);
      const tray = group(root, -0.55, -0.45, 0.25); cyl(tray, 0.2, 0.015, K.silver, 0, 0, 0, 'y', 24); ring(tray, 0.2, 0.01, K.chrome, 0, 0.01, 0).rotation.x = Math.PI / 2;
      tapAll(tray, () => { fx.sound('ting'); fx.tween(tray.position, 'y', -0.41, 120, true); });
      return { fit: 1.15, y: -0.15 };
    },
    // The cake: three tiers on a silver board, roses round each; a slice comes out where it is cut, showing the layers.
    cake(root, s, fx) {
      cyl(root, 0.62, 0.04, K.silver, 0, -0.5, 0, 'y', 32); box(root, 1.6, 0.04, 1.2, K.steel, 0, -0.54, 0);
      const tiers = [[-0.48, 0.52, 0.34], [-0.14, 0.38, 0.28], [0.14, 0.24, 0.24]];
      tiers.forEach(([y, r, h], t) => {
        for (let q = 0; q < 8; q++) { // (eight slices each, so one can be pulled out)
          const sl = group(root, 0, y, 0); sl.rotation.y = (q / 8) * Math.PI * 2;
          const wedge = new Mesh(geo(`mqcake${r},${h}`, () => new CylinderGeometry(r, r, h, 6, 1, false, 0, Math.PI / 4)), mat(K.cake)); wedge.position.y = h / 2; sl.add(wedge);
          const jam = new Mesh(geo(`mqjam${r}`, () => new CylinderGeometry(r - 0.01, r - 0.01, 0.025, 6, 1, false, 0, Math.PI / 4)), mat(K.jam)); jam.position.y = h * 0.5; sl.add(jam);
          const sp = new Mesh(geo(`mqsp${r},${h}`, () => new CylinderGeometry(r - 0.012, r - 0.012, h * 0.3, 6, 1, false, 0, Math.PI / 4)), mat(K.sponge)); sp.position.y = h * 0.25; sl.add(sp);
          ball(sl, 0.045, K.rose, Math.sin(Math.PI / 8) * (r - 0.02), h + 0.01, Math.cos(Math.PI / 8) * (r - 0.02));
          ball(sl, 0.025, K.leaf, Math.sin(Math.PI / 8 + 0.15) * (r - 0.04), h + 0.0, Math.cos(Math.PI / 8 + 0.15) * (r - 0.04));
          for (let k = 0; k < 3; k++) ball(sl, 0.016, K.white, Math.sin((k + 0.5) * Math.PI / 12) * r, 0.02, Math.cos((k + 0.5) * Math.PI / 12) * r, false, 8);
          const a = (q / 8) * Math.PI * 2 + Math.PI / 8;
          tapAll(sl, () => { fx.sound('pop'); fx.tween(sl.position, 'x', Math.sin(a) * 0.25, 260); fx.tween(sl.position, 'z', Math.cos(a) * 0.25, 260); });
        }
      });
      ball(root, 0.06, K.rose, 0, 0.42, 0); ball(root, 0.04, K.rose, 0.07, 0.4, 0.04);
      const knife = group(root, 0.75, -0.5, 0.35); knife.rotation.y = 0.6; box(knife, 0.42, 0.012, 0.06, K.chrome, 0.12, 0, 0); box(knife, 0.18, 0.03, 0.04, K.woodDark, -0.18, 0, 0); for (const x of [-0.24, -0.12]) ball(knife, 0.008, K.brass, x, 0.016, 0, false, 6);
      return { fit: 1.2, y: -0.12 };
    },
    // The order spike on the wall: four slips stuck on it; the one at the top is today's for the balcony.
    spike(root, s, fx) {
      box(root, 0.9, 1.2, 0.06, K.woodDark, 0, 0, 0); cyl(root, 0.012, 0.24, K.chrome, 0, 0.0, 0.1, 'z', 8); // (short: a long one hid a glass)
      cyl(root, 0.1, 0.04, K.iron, 0, 0.0, 0.05, 'z', 16);
      const served = clue().served;
      [0, 1, 2, 3].forEach((i) => {
        const slip = sign(fx, root, 0.5, 0.6, (g, w, h) => {
          g.fillStyle = i === 3 ? '#fffdf4' : '#efe8d6'; g.fillRect(0, 0, w, h); g.fillStyle = '#8a8070'; for (let k = 0; k < 6; k++) g.fillRect(w * 0.1, h * (0.2 + k * 0.12), w * 0.8, 1.5);
          if (i === 3) { g.fillStyle = K.ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${h * 0.11}px ${SERIF}`; g.fillText('BALCONY', w / 2, h * 0.12); for (let k = 0; k < served; k++) flute(g, w / 2 + (k - (served - 1) / 2) * w * 0.15, h * 0.62, h * 0.26); g.font = `${h * 0.14}px ${FONT}`; g.fillText('🍽️', w / 2, h * 0.88); }
        }, (i - 1.5) * 0.02, 0.05 - i * 0.04, 0.07 + i * 0.03);
        slip.rotation.z = (i - 1.5) * 0.12;
        slip.userData.tap = () => { fx.sound('tock'); fx.tween(slip.rotation, 'z', slip.rotation.z + 0.2, 160, true); };
      });
      return { fit: 1.1, y: 0 };
    },
    // The machine room's door: a steel door, a brass knob and a deep keyhole; it rattles when tried.
    kdoor(root, s, fx) {
      box(root, 1.6, 2.0, 0.06, K.ironLight, 0, 0, 0); box(root, 1.7, 0.08, 0.1, K.steel, 0, 1.04, 0); for (const x of [-0.85, 0.85]) box(root, 0.08, 2.1, 0.1, K.steel, x, 0, 0);
      for (const y of [0.55, -0.55]) box(root, 1.3, 0.7, 0.02, '#646a72', 0, y, 0.04);
      const lockG = group(root, 0.55, 0, 0.05); box(lockG, 0.16, 0.36, 0.03, K.brass, 0, 0, 0);
      const kh = ball(lockG, 0.025, K.black, 0, -0.06, 0.018); kh.scale.set(1, 1, 0.3); box(lockG, 0.016, 0.05, 0.01, K.black, 0, -0.1, 0.018);
      const knob = ball(lockG, 0.07, K.brass, 0, 0.1, 0.06);
      tapAll(lockG, () => { fx.sound('bump'); fx.tween(knob.rotation, 'z', 0.3, 90, true); fx.tween(lockG.position, 'x', 0.565, 50, true); });
      if (s.open) root.rotation.y = -0.8;
      sign(fx, root, 0.9, 0.24, (g, w, h) => { g.fillStyle = '#5e6770'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = `800 ${h * 0.5}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MACHINE ROOM', w / 2, h / 2); }, 0, 0.84, 0.05);
      return { fit: 1.75, y: 0.05 };
    },
    // The gear board: four axles on an iron plate, from the crank's gear to the brake; each gear goes on by hand.
    gears(root, s, fx) {
      box(root, 2.2, 1.2, 0.08, '#2e3238', 0, 0, 0); box(root, 2.1, 1.1, 0.02, K.ironLight, 0, 0, 0.05);
      for (const [x, y] of [[-1.0, 0.5], [1.0, 0.5], [-1.0, -0.5], [1.0, -0.5]]) { cyl(root, 0.03, 0.03, K.steel, x, y, 0.07, 'z', 8); }
      const AX = [[-0.62, -0.12], [-0.18, 0.2], [0.26, -0.12]];
      const placed = s.data?.placed || [];
      const gear = (parent, r, teeth, color, x, y) => {
        const gg = group(parent, x, y, 0.12);
        cyl(gg, r, 0.05, color, 0, 0, 0, 'z', 24); cyl(gg, r * 0.3, 0.07, K.iron, 0, 0, 0, 'z', 12);
        for (let i = 0; i < teeth; i++) { const a = (i / teeth) * Math.PI * 2; box(gg, 0.05, 0.06, 0.05, color, Math.sin(a) * (r + 0.02), Math.cos(a) * (r + 0.02), 0, { rz: -a }); }
        for (let i = 0; i < 4; i++) box(gg, 0.03, r * 1.3, 0.055, K.iron, 0, 0, 0, { rz: (i * Math.PI) / 4 });
        return gg;
      };
      const plates = s.data?.plates;
      const R = { 10: 0.15, 12: 0.18, 16: 0.24 };
      AX.forEach(([x, y], i) => {
        cyl(root, 0.035, 0.14, K.steel, x, y, 0.1, 'z', 10);
        if (placed[i]) { const teeth = TEETH[Number(String(placed[i]).slice(1))] || 12; gear(root, R[teeth], teeth, K.brass, x, y); }
        if (plates) sign(fx, root, 0.2, 0.12, (g, w, h) => { g.fillStyle = K.brass; g.fillRect(0, 0, w, h); g.fillStyle = K.ink; g.font = `800 ${h * 0.7}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(plates[i]), w / 2, h / 2); }, x, y - 0.33, 0.06);
      });
      const crank = gear(root, 0.2, 14, '#8a6a3a', 0.72, 0.15);
      const handle = group(crank, 0, 0, 0.06); box(handle, 0.04, 0.34, 0.04, K.iron, 0, 0.17, 0); cyl(handle, 0.035, 0.14, K.woodDark, 0, 0.34, 0.07, 'z', 10);
      tapAll(crank, () => { fx.sound('tock'); fx.tween(crank.rotation, 'z', crank.rotation.z - 0.5, 220); });
      const brake = gear(root, 0.14, 10, K.iron, -0.95, 0.18);
      tapAll(brake, () => { fx.sound('bump'); });
      sign(fx, root, 0.7, 0.14, (g, w, h) => { g.fillStyle = '#c9a23f'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a2420'; g.font = `800 ${h * 0.6}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CHANDELIER LOCK', w / 2, h / 2); }, 0, -0.45, 0.07);
      return { fit: 1.65, y: 0 };
    },
    // The cleat on the wall and the rope from the winch; wound round by hand (s.data.wraps: how far).
    cleat(root, s, fx) {
      box(root, 1.4, 1.3, 0.06, '#4b4f55', 0, 0, -0.05);
      const base = group(root, 0, 0, 0.05); box(base, 0.9, 0.12, 0.12, K.iron, 0, 0, 0); for (const x of [-0.42, 0.42]) box(base, 0.12, 0.08, 0.2, K.iron, x, 0, 0.06);
      for (const x of [-0.2, 0.2]) cyl(base, 0.012, 0.03, K.steel, x, 0, 0.065, 'z', 6);
      cyl(root, 0.03, 0.9, K.rope, 0, 0.55, 0.12, 'y', 8);
      const wraps = s.data?.wraps ?? 2;
      // (a figure of eight: each pass crosses the cleat corner to corner, over the last)
      for (let i = 0; i < wraps; i++) { const r = cyl(root, 0.03, 0.95, K.rope, 0, 0, 0.14 + i * 0.03, 'x', 8); r.rotation.z = Math.PI / 2 + (i % 2 ? 0.32 : -0.32); }
      if (wraps) for (const x of [-0.42, 0.42]) { const u = ring(root, 0.07, 0.028, K.rope, x, 0, 0.12); u.rotation.y = Math.PI / 2; }
      const tail = group(root, 0.1, -0.2, 0.2); cyl(tail, 0.03, 0.5, K.rope, 0, -0.25, 0, 'y', 8); ring(tail, 0.12, 0.03, K.rope, 0, -0.55, 0.05).rotation.x = Math.PI / 2;
      tapAll(tail, () => { fx.sound('pop'); fx.tween(tail.rotation, 'z', 0.3, 160, true); });
      return { fit: 1.15, y: 0 };
    },
    // The chandelier, close: three tiers of gold rings, crystal drops, candles; it sways when touched.
    chandelier(root, s, fx) {
      const c = group(root, 0, 0, 0);
      cyl(c, 0.02, 0.6, K.gold, 0, 0.95, 0, 'y', 6); cyl(c, 0.2, 0.08, K.gold, 0, 1.25, 0, 'y', 14, 0.26);
      for (const [y, r, n] of [[0.55, 0.3, 8], [0.25, 0.6, 12], [-0.08, 0.9, 16]]) {
        const ringM = ring(c, r, 0.03, K.gold, 0, y, 0); ringM.rotation.x = Math.PI / 2;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2, x = Math.sin(a) * r, z = Math.cos(a) * r;
          cyl(c, 0.003, 0.08, K.crystal, x, y - 0.06, z, 'y', 4);
          const d = gem(c, 0.035, K.crystal, x, y - 0.13, z); d.scale.set(1, 1.8, 1);
          if (i % 2 === 0) { cyl(c, 0.022, 0.1, K.cream, x, y + 0.07, z, 'y', 8); ball(c, 0.022, '#ffe9b0', x, y + 0.14, z, true, 8); cyl(c, 0.04, 0.02, K.gold, x, y + 0.02, z, 'y', 10); }
        }
      }
      ball(c, 0.12, K.gold, 0, -0.2, 0); const tip = gem(c, 0.07, K.crystal, 0, -0.38, 0); tip.scale.set(1, 1.6, 1);
      tapAll(c, () => { fx.sound('ting'); fx.tween(c.rotation, 'z', 0.06, 300, true); });
      return { fit: 1.3, y: 0.3 };
    },
    // The ballroom's clock: a gilded case, Roman numerals; the hands as the game's time.
    clock(root, s, fx) {
      const min = s.data?.min ?? 25;
      cyl(root, 0.62, 0.1, K.gold, 0, 0, 0, 'z', 32); ring(root, 0.6, 0.03, K.goldDark, 0, 0, 0.06);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; ball(root, 0.05, K.gold, Math.sin(a) * 0.68, Math.cos(a) * 0.68, 0); }
      sign(fx, root, 1.06, 1.06, (g, w, h) => {
        const r = w / 2; g.fillStyle = K.gold; g.fillRect(0, 0, w, h); g.fillStyle = '#f7f0dc'; g.beginPath(); g.arc(r, r, r * 0.98, 0, Math.PI * 2); g.fill();
        g.fillStyle = K.ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${r * 0.18}px ${SERIF}`;
        ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => { const a = (i * Math.PI) / 6; g.fillText(t, r + Math.sin(a) * r * 0.76, r - Math.cos(a) * r * 0.76); });
        const hand = (a, len, wid) => { g.save(); g.translate(r, r); g.rotate(a); g.fillRect(-wid / 2, -len, wid, len); g.restore(); };
        hand(((11 + min / 60) / 12) * Math.PI * 2, r * 0.45, r * 0.06); hand((min / 60) * Math.PI * 2, r * 0.7, r * 0.035);
        g.beginPath(); g.arc(r, r, r * 0.05, 0, Math.PI * 2); g.fill();
      }, 0, 0, 0.061);
      return { fit: 1.0, y: 0 };
    },
    // The masks (looked at in the bag): a half mask with its plume and ribbons.
    mask(root, s, fx) {
      const kind = s.data?.kind || 'silver';
      const m = new Mesh(geo('mqmaskband', () => new CylinderGeometry(0.62, 0.62, 0.36, 32, 1, true, -1.0, 2.0)), new MeshLambertMaterial({ color: MASK_HEX[kind], side: DoubleSide }));
      m.rotation.y = 0; root.add(m);
      fx.trash.push(m.material);
      for (const sx of [-1, 1]) {
        const e = ball(root, 0.1, K.black, sx * 0.2, 0.02, 0.6, true); e.scale.set(1.4, 0.7, 0.3);
        ring(root, 0.12, 0.012, K.gold, sx * 0.2, 0.02, 0.61).scale.set(1.3, 0.75, 1);
        const wing = cone(root, 0.12, 0.34, MASK_HEX[kind], sx * 0.52, 0.18, 0.38, 4); wing.rotation.z = sx * 1.9;
        for (let i = 0; i < 5; i++) ball(root, 0.018, kind === 'gold' ? K.crystal : K.gold, sx * (0.1 + i * 0.08), 0.17 - Math.abs(i - 2) * 0.01, 0.6, kind === 'gold', 8);
        const rib = group(root, sx * 0.62, 0.02, 0); box(rib, 0.03, 0.5, 0.06, K.wine, 0, -0.25, 0, { rz: sx * 0.2 });
      }
      plume(root, FEATHER_HEX[s.data?.feather || (kind === 'gold' ? 'white' : 'purple')], 0.48, 0.2, 0.32, 0.6, -0.5);
      tapAll(root, () => { fx.sound('pop'); fx.tween(root.rotation, 'y', root.rotation.y + 0.4, 240, true); });
      return { fit: 1.6, y: 0.1 };
    },
    // The dance card: a small folded card on a silk cord with its pencil, the ten guests drawn inside.
    card(root, s, fx) {
      const c = clue(), crossed = s.data?.crossed || [];
      box(root, 2.0, 1.3, 0.02, '#e9dcc0', 0, 0, -0.012);
      sign(fx, root, 1.96, 1.26, (g, w, h) => {
        g.fillStyle = '#f6eedb'; g.fillRect(0, 0, w, h); g.fillStyle = K.ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `italic 700 ${h * 0.06}px ${SERIF}`; g.fillText('Carnet de Bal · 23:00', w / 2, h * 0.06);
        const cw = w / 5.4, chh = h * 0.42;
        c.guests.forEach((gst, i) => paintGuest(g, w * 0.03 + (i % 5) * (cw * 1.04), h * 0.12 + Math.floor(i / 5) * (chh * 1.04), cw, chh, gst, i + 1, crossed.includes(i)));
      }, 0, 0, 0.002);
      const pencil = group(root, 1.1, -0.4, 0.04); pencil.rotation.z = 0.8; cyl(pencil, 0.018, 0.5, K.gold, 0, 0, 0, 'y', 6); cone(pencil, 0.018, 0.06, '#e8c99a', 0, -0.28, 0, 6); ball(pencil, 0.02, K.wine, 0, 0.26, 0, false, 8);
      cyl(root, 0.01, 0.6, K.wine, -1.0, 0.35, 0.02, 'x', 6);
      return { fit: 1.35, y: 0 };
    },
    // The invitation (in the bag from the start): a cream card, a gilt edge, the wax seal pressed with a sign.
    invitation(root, s, fx) {
      box(root, 1.4, 0.9, 0.02, '#f6eedb', 0, 0, 0); box(root, 1.44, 0.94, 0.012, K.gold, 0, 0, -0.01);
      sign(fx, root, 1.3, 0.8, (g, w, h) => { g.fillStyle = '#f6eedb'; g.fillRect(0, 0, w, h); g.fillStyle = K.ink; g.textAlign = 'center'; g.font = `italic 700 ${h * 0.1}px ${SERIF}`; g.fillText('You are invited', w / 2, h * 0.2); g.font = `${h * 0.075}px ${SERIF}`; g.fillText('to the Midnight Masquerade', w / 2, h * 0.34); g.fillText('The Modu Grand · Crystal Ballroom', w / 2, h * 0.46); g.font = `700 ${h * 0.09}px ${SERIF}`; g.fillText('23:00 – 00:00', w / 2, h * 0.62); }, 0, 0, 0.012);
      const seal = group(root, 0, -0.28, 0.03); cyl(seal, 0.12, 0.03, K.wax, 0, 0, 0, 'z', 18); for (let i = 0; i < 7; i++) ball(seal, 0.03, K.wax, Math.sin(i) * 0.12, Math.cos(i) * 0.12, 0, false, 8);
      sign(fx, seal, 0.14, 0.14, (g, w, h) => { g.fillStyle = K.wax; g.fillRect(0, 0, w, h); g.font = `${h * 0.7}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = 0.85; g.fillText(SEAL_ICON[clue().seal], w / 2, h * 0.55); }, 0, 0, 0.017);
      return { fit: 1.0, y: 0 };
    },
  };
}
