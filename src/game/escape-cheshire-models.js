// 「웃음이 남은 자리」's close-ups: the cabinet's shelf, worked by hand (the
// little door pushed and let go, a cup set on its sill, the cold tea), the
// rack of bowls, and the things in the tea room. What is done here is the
// same as the panel's buttons (io, escape-cheshire-ui.js).
// A model is (root, s, fx) → { fit, y } (game/escape-closeup.js).
import { Mesh, MeshBasicMaterial, PlaneGeometry, TorusGeometry, SphereGeometry } from 'three';
import { mat, geo, box, cyl, group, sign } from './escape-closeup.js';
import { makeBowl, smileTexture } from '../core/escape-cheshire.js';
import { DRAWERS } from '../core/escape-cheshire-court.js';

const K = {
  wood: '#8a5a38', dark: '#4f3220', light: '#b98353', green: '#587a4f', green2: '#6f9466', brass: '#cf9d3c', white: '#f3efe6', navy: '#26364d', celadon: '#a9c9b4', celadon2: '#7ea38d',
  tea: '#b9773a', red: '#b5452f', black: '#17120f', paper: '#f4ead0', dust: '#c7a67e', paw: '#efe0c2', night: '#16223a', moon: '#fdf3c8',
};
const DASIK = ['#d9a441', '#5f8a55', '#8c4a3c', '#e9cfa0'];
const tapAll = (g, fn) => g.traverse((m) => { m.userData.tap = fn; });
const ring = (g, r, tube, color, x, y, z, flat = true) => { const m = new Mesh(geo(`chr${r},${tube}`, () => new TorusGeometry(r, tube, 8, 28)), mat(color)); m.position.set(x, y, z); if (flat) m.rotation.x = Math.PI / 2; g.add(m); return m; };
const ball = (g, r, color, x, y, z, glow) => { const m = new Mesh(geo('chs' + r, () => new SphereGeometry(r, 14, 10)), mat(color, glow)); m.position.set(x, y, z); g.add(m); return m; };
const hop = (fx, g) => () => { fx.sound('tock'); fx.tween(g.position, 'y', g.position.y + 0.04, 110, true); };
const lines = (bg, list, color = '#3a2a1c') => (g, w, h) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `700 ${Math.round((h / (list.length + 1)) * 0.66)}px "Noto Serif KR", "Batang", serif`;
  list.forEach((x, i) => g.fillText(x, w / 2, (h * (i + 1)) / (list.length + 1), w * 0.9));
};

// The pictures on the drawers, in ink on a paper label.
const PICS = {
  door: (g) => { g.strokeRect(34, 18, 60, 92); g.beginPath(); g.arc(80, 66, 5, 0, 7); g.fill(); g.strokeRect(46, 30, 34, 26); },
  cord: (g) => { g.beginPath(); g.moveTo(64, 8); g.lineTo(64, 68); g.stroke(); g.beginPath(); g.moveTo(64, 60); g.lineTo(78, 76); g.lineTo(64, 92); g.lineTo(50, 76); g.closePath(); g.fill(); for (const x of [-10, 0, 10]) { g.beginPath(); g.moveTo(64, 90); g.lineTo(64 + x, 118); g.stroke(); } },
  screen: (g) => { for (let i = 0; i < 4; i++) { const x = 16 + i * 24, d = i % 2 ? -8 : 8; g.beginPath(); g.moveTo(x, 26 + d); g.lineTo(x + 24, 26 - d); g.lineTo(x + 24, 100 - d); g.lineTo(x, 100 + d); g.closePath(); g.stroke(); } },
  hole: (g) => { for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) g.strokeRect(10 + i * 28 - (r % 2) * 10, 22 + r * 22, 26, 20); g.beginPath(); g.ellipse(66, 70, 19, 23, 0, 0, 7); g.fill(); },
  shade: (g) => { g.fillStyle = '#8c7f6c'; g.fillRect(18, 18, 92, 92); g.fillStyle = '#231b17'; g.beginPath(); g.ellipse(68, 72, 26, 16, 0, 0, 7); g.fill(); g.beginPath(); g.arc(42, 50, 13, 0, 7); g.fill(); for (const x of [34, 48]) { g.beginPath(); g.moveTo(x - 4, 42); g.lineTo(x + 1, 28); g.lineTo(x + 6, 42); g.fill(); } for (const x of [50, 60, 78, 88]) g.fillRect(x, 80, 5, 22); g.beginPath(); g.arc(96, 46, 11, 1.2, 5.4); g.stroke(); },
  peony: (g) => { for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(64 + Math.cos(i * 0.9) * 22, 52 + Math.sin(i * 0.9) * 22, 15, 0, 7); g.stroke(); } g.beginPath(); g.arc(64, 52, 8, 0, 7); g.fill(); g.beginPath(); g.moveTo(64, 88); g.lineTo(64, 118); g.stroke(); },
  cup: (g) => { g.beginPath(); g.moveTo(30, 42); g.quadraticCurveTo(34, 98, 64, 98); g.quadraticCurveTo(94, 98, 98, 42); g.closePath(); g.stroke(); g.strokeRect(50, 98, 28, 9); },
  gong: (g) => { g.beginPath(); g.arc(64, 72, 34, 0, 7); g.stroke(); g.beginPath(); g.arc(64, 72, 10, 0, 7); g.fill(); g.beginPath(); g.moveTo(44, 44); g.lineTo(52, 14); g.moveTo(84, 44); g.lineTo(76, 14); g.moveTo(24, 14); g.lineTo(104, 14); g.stroke(); },
};
const picture = (id) => (g, w, h) => { g.fillStyle = K.paper; g.fillRect(0, 0, w, h); g.save(); g.scale(w / 128, h / 128); g.strokeStyle = g.fillStyle = '#231b17'; g.lineWidth = 5; g.lineCap = g.lineJoin = 'round'; PICS[id](g); g.restore(); };

export function cheshireModels(io) {
  return {
    // The open shelf: cups, the cold tea and its dasik, and the little door in the back.
    shelf(root, s, fx) {
      const y0 = -0.45;
      box(root, 2.5, 0.08, 0.8, K.wood, 0, y0 - 0.04, 0.1); box(root, 2.5, 0.05, 0.82, K.dark, 0, y0 - 0.1, 0.1);
      for (const [x, w] of [[-0.46, 1.58], [0.96, 0.58]]) box(root, w, 1.0, 0.05, K.light, x, 0.05, -0.28);
      box(root, 0.34, 0.5, 0.05, K.light, 0.5, 0.3, -0.28); const gap = group(root, 0, 0, 0); box(gap, 0.34, 0.5, 0.02, K.black, 0.5, -0.2, -0.36); tapAll(gap, () => (io.shelf().hand ? io.put() : io.door()));
      for (const x of [0.32, 0.68]) box(root, 0.04, 0.56, 0.07, K.dark, x, -0.18, -0.25);
      box(root, 0.4, 0.04, 0.07, K.dark, 0.5, 0.1, -0.25); box(root, 0.32, 0.025, 0.1, K.dark, 0.5, y0 + 0.012, -0.24);
      for (const x of [-1.24, 1.24]) box(root, 0.07, 1.08, 0.8, K.dark, x, 0.04, 0.1); box(root, 2.6, 0.08, 0.86, K.dark, 0, 0.58, 0.1);
      for (let i = 0; i < 4; i++) box(root, 2.4, 0.004, 0.01, K.dark, 0, y0 + 0.002, -0.1 + i * 0.17);
      // the door: on its spring
      const leaf = group(root, 0.34, y0 + 0.02, -0.25);
      box(leaf, 0.32, 0.5, 0.03, K.green, 0.16, 0.25, 0); for (const y of [0.14, 0.36]) box(leaf, 0.23, 0.16, 0.035, K.green2, 0.16, y, 0);
      ball(leaf, 0.022, K.brass, 0.28, 0.26, 0.03);
      for (let i = 0; i < 5; i++) ring(root, 0.018, 0.005, K.brass, 0.33, y0 + 0.2 + i * 0.016, -0.22);
      const stand = (id, x, z) => { const g = group(root, x, y0, z); return g; };
      const cup = stand('cup', -0.2, 0.14), cupBody = makeBowl('cup'); cupBody.scale.setScalar(0.3); cup.add(cupBody);
      const saucer = stand('saucer', 0.12, 0.2); cyl(saucer, 0.13, 0.016, K.celadon, 0, 0.012, 0, 'y', 26, 0.09); ring(saucer, 0.12, 0.007, K.celadon2, 0, 0.021, 0);
      const tea = stand('tea', -0.62, 0.2); cyl(tea, 0.075, 0.13, K.celadon2, 0, 0.068, 0, 'y', 22, 0.05); cyl(tea, 0.068, 0.004, K.tea, 0, 0.128, 0, 'y', 22); ring(tea, 0.074, 0.006, K.celadon, 0, 0.133, 0);
      const plate = stand('plate', -0.95, 0.16); cyl(plate, 0.15, 0.02, K.white, 0, 0.012, 0, 'y', 26, 0.1);
      [[-0.06, 0.02], [0.05, -0.04], [0.04, 0.07]].forEach(([x, z], i) => { cyl(plate, 0.042, 0.03, DASIK[i], x, 0.037, z, 'y', 14); for (let k = 0; k < 5; k++) ball(plate, 0.008, K.paper, x + Math.cos(k * 1.26) * 0.022, 0.053, z + Math.sin(k * 1.26) * 0.022); });
      const tin = stand('tin', 0.98, -0.02); cyl(tin, 0.1, 0.34, K.red, 0, 0.17, 0, 'y', 22); cyl(tin, 0.105, 0.06, K.brass, 0, 0.36, 0, 'y', 22); sign(fx, tin, 0.1, 0.12, lines(K.paper, ['작설']), 0, 0.18, 0.102); const tinHop = hop(fx, tin); tapAll(tin, () => { if (!io.tryOn('tin')) tinHop(); });
      const smile = new Mesh(geo('chsmile', () => new PlaneGeometry(0.22, 0.11)), new MeshBasicMaterial({ map: smileTexture(), transparent: true, depthWrite: false }));
      fx.trash.push(smile.material); smile.position.set(0.63, 0.0, -0.13); root.add(smile);
      const sync = () => {
        const d = io.shelf();
        fx.tween(leaf.rotation, 'y', -(d.prop ? 1.15 : d.door === 'wide' ? 1.35 : 0.3), d.door === 'wide' ? 260 : 420);
        if (d.prop) cup.position.set(0.53, y0 + 0.02, -0.12);
        else for (const [g, id, x, z] of [[cup, 'cup', -0.2, 0.14], [saucer, 'saucer', 0.12, 0.2]]) { const up = d.hand === id; fx.tween(g.position, 'x', x, 200); fx.tween(g.position, 'y', y0 + (up ? 0.24 : 0), 200); fx.tween(g.position, 'z', z + (up ? 0.24 : 0), 200); } // (in the hand: held up before the shelf)
        smile.visible = d.smile;
      };
      io.live.shelf = sync;
      const d = io.shelf();
      leaf.rotation.y = -(d.prop ? 1.15 : d.door === 'wide' ? 1.35 : 0.3);
      sync();
      tapAll(leaf, () => { const q = io.shelf(); if (q.hand && q.door === 'wide') io.put(); else io.door(); });
      tapAll(cup, () => io.lift('cup')); tapAll(saucer, () => io.lift('saucer'));
      tapAll(tea, () => { if (!io.tryOn('tea')) io.drink(); });
      tapAll(plate, () => { if (!io.tryOn('plate')) { fx.sound('tock'); io.say('full'); } });
      return { fit: 1.55, y: 0.02 };
    },
    // The bowls on their rack; the one on the tray is missing from it.
    rack(root, s, fx) {
      box(root, 2.5, 0.08, 0.8, K.wood, 0, -0.4, 0); box(root, 2.5, 0.9, 0.05, K.dark, 0, 0.0, -0.4); box(root, 2.5, 0.06, 0.7, K.dark, 0, -0.5, 0);
      io.BOWL_IDS.forEach((id, i) => {
        const g = group(root, -0.9 + i * 0.6, -0.36, 0.05), q = makeBowl(id);
        ring(g, 0.2, 0.006, K.light, 0, 0.004, 0); // (the ring each has left on the board)
        q.scale.setScalar(0.23); q.visible = io.onRack(id); g.add(q);
        tapAll(g, () => (io.onRack(id) ? io.take(id) : fx.sound('bump')));
      });
      return { fit: 1.4, y: -0.1 };
    },
    // The dust before the cabinet: four clean squares, and a cat's steps up the door.
    marks(root) {
      box(root, 1.9, 0.05, 1.1, '#8d5f3c', 0, -0.5, 0.2); box(root, 1.8, 0.012, 1.0, K.dust, 0, -0.47, 0.2);
      for (const x of [-0.26, 0.26]) for (const z of [-0.02, 0.46]) box(root, 0.11, 0.004, 0.11, '#6e4527', x, -0.462, z);
      box(root, 1.9, 1.3, 0.06, K.wood, 0, 0.16, -0.36); for (const x of [-0.48, 0.48]) box(root, 0.8, 1.1, 0.04, K.light, x, 0.16, -0.33);
      [[-0.3, 0.08], [-0.16, 0.26], [-0.32, 0.44], [-0.17, 0.62]].forEach(([x, y]) => { const p = (dx, dy, r) => { const m = ball(root, r, K.paw, x + dx, y + dy, -0.305); m.scale.z = 0.25; }; p(0, 0, 0.036); for (const k of [-1.2, -0.4, 0.4, 1.2]) p(k * 0.028, 0.045 - Math.abs(k) * 0.007, 0.013); });
      return { fit: 1.35, y: 0 };
    },
    clock(root, s, fx) {
      box(root, 0.9, 1.5, 0.28, K.dark, 0, -0.1, 0); box(root, 1.04, 0.12, 0.34, K.wood, 0, 0.68, 0); box(root, 1.0, 0.1, 0.34, K.wood, 0, -0.86, 0);
      cyl(root, 0.36, 0.03, K.paper, 0, 0.26, 0.15, 'z', 36); ring(root, 0.37, 0.022, K.brass, 0, 0.26, 0.16, false);
      for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; box(root, 0.018, i % 3 ? 0.04 : 0.08, 0.008, K.black, Math.sin(a) * 0.29, 0.26 + Math.cos(a) * 0.29, 0.17, { rz: -a }); }
      const hand = (len, w, a) => { const g = group(root, 0, 0.26, 0.18); box(g, w, len, 0.01, K.black, 0, len / 2 - 0.02, 0); g.rotation.z = a; return g; };
      const hour = hand(0.18, 0.03, 0.95), min = hand(0.27, 0.02, 0.0);
      if (s.data?.night) { const set = () => { const t = io.wall(); hour.rotation.z = -(t / 144) * Math.PI * 2; min.rotation.z = -((t % 12) / 12) * Math.PI * 2; }; set(); io.live.clock = set; }
      ball(root, 0.02, K.brass, 0, 0.26, 0.19);
      box(root, 0.62, 0.6, 0.02, K.black, 0, -0.46, 0.14);
      const pen = group(root, 0, -0.2, 0.17); box(pen, 0.016, 0.34, 0.01, K.brass, 0, -0.17, 0); cyl(pen, 0.085, 0.02, K.brass, 0, -0.38, 0, 'z', 24); pen.rotation.z = s.data?.out ? 0.16 : 0;
      tapAll(pen, () => { fx.sound('tock'); fx.tween(pen.rotation, 'z', -0.35, 420, true); });
      tapAll(min, () => { fx.sound('tock'); fx.tween(min.rotation, 'z', 0.12, 140, true); });
      return { fit: 1.35, y: -0.08 };
    },
    window(root, s, fx) {
      box(root, 2.0, 1.4, 0.03, K.night, 0, 0.1, -0.08, { glow: true });
      const moon = cyl(root, 0.2, 0.02, K.moon, 0.42, 0.38, -0.05, 'z', 28); moon.material = mat(K.moon, true); moon.userData.tap = () => { fx.sound('ghostly'); fx.tween(moon.position, 'y', 0.42, 400, true); };
      for (const [x, h] of [[-0.8, 0.5], [-0.35, 0.34], [0.15, 0.42], [0.75, 0.3]]) { box(root, 0.44, h, 0.01, '#0d1626', x, -0.6 + h / 2, -0.055, { glow: true }); box(root, 0.06, 0.06, 0.005, '#ffd68a', x + 0.08, -0.62 + h * 0.7, -0.045, { glow: true }); }
      for (let i = 0; i <= 6; i++) box(root, 0.035, 1.4, 0.05, K.dark, -1 + i / 3, 0.1, 0); for (let i = 0; i <= 4; i++) box(root, 2.05, 0.035, 0.05, K.dark, 0, -0.6 + i * 0.35, 0);
      box(root, 2.3, 0.08, 0.5, K.wood, 0, -0.68, 0.2); cyl(root, 0.3, 0.02, '#7c3b35', -0.5, -0.63, 0.22, 'y', 26); // (a cushion, hollowed by somebody small)
      ring(root, 0.2, 0.05, '#8d4a42', -0.5, -0.61, 0.22);
      return { fit: 1.5, y: -0.1 };
    },
    // The rabbit's watch: no figures, the maker's name the wrong way round, and its second hand goes back.
    watch(root, s, fx) {
      cyl(root, 0.62, 0.12, K.brass, 0, 0, 0, 'z', 44); ring(root, 0.6, 0.05, K.brass, 0, 0, 0.05, false); cyl(root, 0.54, 0.02, K.white, 0, 0, 0.065, 'z', 44);
      cyl(root, 0.07, 0.14, K.brass, 0, 0.7, 0); ring(root, 0.11, 0.025, K.brass, 0, 0.84, 0, false); for (let i = 0; i < 7; i++) ring(root, 0.06, 0.016, K.brass, 0.1 + i * 0.1, 0.92 - i * i * 0.012, 0, i % 2 === 0);
      for (let i = 0; i < 60; i++) { const a = (i * Math.PI) / 30, big = i % 5 === 0; box(root, big ? 0.022 : 0.008, big ? (i % 15 ? 0.06 : 0.1) : 0.03, 0.006, K.black, Math.sin(a) * 0.48, Math.cos(a) * 0.48, 0.08, { rz: -a }); }
      const name = group(root, 0, -0.2, 0.079); sign(fx, name, 0.34, 0.1, (g, w, h) => { g.fillStyle = K.white; g.fillRect(0, 0, w, h); g.save(); g.translate(w, 0); g.scale(-1, 1); g.fillStyle = '#3a2a1c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${Math.round(h * 0.62)}px "Noto Serif KR", "Batang", serif`; g.fillText('토끼시계방', w / 2, h / 2, w * 0.95); g.restore(); }, 0, 0, 0);
      const t = io.watch(), hand = (len, w, a, z, c = K.black) => { const g = group(root, 0, 0, z); box(g, w, len, 0.008, c, 0, len / 2 - 0.04, 0); g.rotation.z = a; return g; };
      hand(0.28, 0.036, -(t / 144) * Math.PI * 2, 0.09); hand(0.42, 0.022, -((t % 12) / 12) * Math.PI * 2, 0.1);
      const sec = hand(0.46, 0.008, 0, 0.11, K.red); ball(root, 0.026, K.brass, 0, 0, 0.115);
      const go = setInterval(() => { if (!sec.parent || !root.parent) { clearInterval(go); return; } sec.rotation.z += Math.PI / 30; }, 1000); // (anticlockwise)
      tapAll(root, () => fx.sound('tock'));
      return { fit: 1.25, y: 0.1 };
    },
    // The low chest: eight drawers, a picture on each.
    chest(root, s, fx) {
      box(root, 2.2, 1.2, 0.6, K.dark, 0, 0, -0.1); box(root, 2.3, 0.08, 0.7, K.wood, 0, 0.64, -0.08); for (const x of [-0.95, 0.95]) box(root, 0.16, 0.14, 0.5, K.dark, x, -0.66, -0.1);
      const all = DRAWERS.map((id, i) => {
        const g = group(root, -0.81 + (i % 4) * 0.54, i < 4 ? 0.3 : -0.28, 0.21);
        box(g, 0.5, 0.52, 0.05, K.light, 0, 0, 0); box(g, 0.42, 0.42, 0.5, K.black, 0, 0, -0.28); sign(fx, g, 0.32, 0.32, picture(id), 0, 0.04, 0.028); ring(g, 0.035, 0.009, K.brass, 0, -0.19, 0.04, false);
        tapAll(g, () => io.pull(id));
        return [id, g];
      });
      const set = () => { const o = io.pulled(); for (const [id, g] of all) fx.tween(g.position, 'z', o.includes(id) ? 0.46 : 0.21, 220); };
      io.live.chest = set; set();
      return { fit: 1.45, y: 0 };
    },
    tins(root, s, fx) {
      box(root, 2.1, 0.08, 0.7, K.wood, 0, -0.5, 0);
      [['작설', K.red], ['우전', K.navy], ['세작', K.green], ['말차', K.brass], ['국화', '#e6dcc4']].forEach(([name, c], i) => {
        const g = group(root, -0.84 + i * 0.42, -0.46, 0.02);
        cyl(g, 0.16, 0.52, c, 0, 0.26, 0, 'y', 26); cyl(g, 0.165, 0.1, K.dark, 0, 0.56, 0, 'y', 26); cyl(g, 0.04, 0.04, K.brass, 0, 0.63, 0);
        sign(fx, g, 0.17, 0.2, lines(K.paper, [...name]), 0, 0.28, 0.164);
        tapAll(g, hop(fx, g));
      });
      return { fit: 1.3, y: -0.12 };
    },
  };
}
