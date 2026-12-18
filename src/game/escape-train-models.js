// 「00:17, 없는 막차」's close-ups: each thing the game is played on, alone and
// large at the top of its panel, and worked there by hand: tapes put in, relay
// lamps lit, dials turned, films turned on the light table, cars coupled, name
// tags hung, the lever pulled. What is done here is what the panel below
// shows (the same draft, io): the panel's button sends it.
// A model is (root, s, fx) → { fit, y } (game/escape-closeup.js).
import { mat, geo, box, cyl, group, wheels, sign } from './escape-closeup.js';
import { Mesh, SphereGeometry, TorusGeometry } from 'three';

const K = {
  iron: '#3a3d42', steel: '#9aa0a6', chrome: '#d5d9de', black: '#1b1d21', cream: '#f1e8d2', paper: '#fbf6e6', navy: '#1f3350', blue: '#2b5fa8',
  green: '#3fd07a', red: '#c0392b', yellow: '#f5c518', amber: '#ffb02e', orange: '#e8792b', wood: '#7a5433', woodDark: '#4e351f', brass: '#c9a23f',
  dim: '#24506a', olive: '#58665c', screen: '#0c1a14',
};
export const TAPE_HEX = { red: '#c0392b', blue: '#2b5fa8', yellow: '#f5c518', green: '#2f8a5a' };
export const CAR_HEX = { guide: '#f5c518', medical: '#f4f7f8', power: '#e8792b', radio: '#2b5fa8' };
export const CAR_ICON = { guide: '🔦', medical: '➕', power: '⚡', radio: '📡' };
export const LOST_ICON = { key: '🔑', scarf: '🧣', recorder: '📼', umbrella: '☂️', hat: '🧢', glove: '🧤' };

const FONT = 'system-ui, "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
const text = (bg, str, size = 0.6, color = '#1b1d21') => (g, w, h) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `800 ${Math.round(h * size)}px ${FONT}`; g.fillText(str, w / 2, h * 0.54, w * 0.92);
};
const rows = (bg, list, color = '#26292e') => (g, w, h) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${Math.round((h / (list.length + 1)) * 0.72)}px ${FONT}`;
  list.forEach((x, i) => { g.fillStyle = Array.isArray(x) ? x[1] : color; g.fillText(Array.isArray(x) ? x[0] : x, w / 2, (h * (i + 1)) / (list.length + 1), w * 0.92); });
};
const tapAll = (g, fn) => g.traverse((m) => { m.userData.tap = fn; });
const ball = (g, r, color, x, y, z, glow = true) => { const m = new Mesh(geo('trs' + r, () => new SphereGeometry(r, 14, 10)), mat(color, glow)); m.position.set(x, y, z); g.add(m); return m; };
const ring = (g, r, tube, color, x, y, z) => { const m = new Mesh(geo(`trt${r},${tube}`, () => new TorusGeometry(r, tube, 8, 24)), mat(color)); m.position.set(x, y, z); g.add(m); return m; };
const rattle = (fx, part, key = 'z', by = 0.02) => () => { fx.sound('bump'); fx.tween(part.position, key, part.position[key] + by, 70, true); };

export function trainModels(io) {
  const live = io.live;
  const clue = () => io.clue();
  return {
    // The departure board: 00:17, a train with no name, nobody aboard.
    depart(root, s, fx) {
      box(root, 2.0, 1.0, 0.16, K.iron); box(root, 1.9, 0.9, 0.02, '#0b0d10', 0, 0, 0.085);
      sign(fx, root, 1.2, 0.46, text('#0b0d10', '00:17', 0.8, K.amber), 0, 0.17, 0.1);
      sign(fx, root, 1.5, 0.28, text('#0b0d10', `▶ ----   👤 ${s.data?.aboard ?? 0}`, 0.62, '#ff6b5e'), 0, -0.24, 0.1);
      for (const x of [-0.7, 0.7]) box(root, 0.06, 0.4, 0.06, K.steel, x, 0.68, 0);
      return { fit: 1.45, y: 0.1 };
    },
    // The gauge by the track: a drum, a pen, and its strip of paper.
    sensor(root, s, fx) {
      box(root, 1.3, 0.9, 0.6, K.olive, 0, -0.35, 0); box(root, 1.2, 0.4, 0.5, K.black, 0, 0.3, 0);
      const drum = group(root, 0, 0.3, 0.2); cyl(drum, 0.16, 0.8, K.paper, 0, 0, 0, 'x', 20); for (const x of [-0.42, 0.42]) cyl(drum, 0.19, 0.04, K.brass, x, 0, 0, 'x', 20);
      const strip = (clue().sensor || []).map((x) => `${x.t}   ${x.rec}`);
      sign(fx, root, 0.74, 0.9, rows('#fbf6e6', strip), 0, -0.22, 0.37);
      const pen = box(root, 0.02, 0.02, 0.34, K.red, 0.2, 0.46, 0.24, { rx: 0.5 });
      tapAll(drum, () => { fx.sound('tock'); fx.tween(drum.rotation, 'x', drum.rotation.x + 1.2, 400); fx.tween(pen.position, 'x', 0.1, 200, true); });
      for (let i = 0; i < 3; i++) ball(root, 0.035, [K.green, K.amber, K.red][i], -0.45 + i * 0.11, 0.54, 0.22);
      return { fit: 1.3, y: -0.05 };
    },
    // The night ledger, open at tonight.
    ledger(root, s, fx) {
      box(root, 1.9, 0.06, 1.3, K.woodDark, 0, -0.14, 0);
      const bk = group(root, 0, 0, 0); bk.rotation.x = 0.5;
      box(bk, 1.5, 0.06, 1.0, '#2f4f3f', 0, 0, 0);
      for (const sx of [-1, 1]) box(bk, 0.7, 0.05, 0.94, K.paper, sx * 0.36, 0.05, 0);
      const list = (clue().ledger || []).map((x) => `${x.t}  ${x.kind === 'works' ? '🛠️' : '🚇'}`);
      sign(fx, bk, 0.64, 0.86, rows('#fbf6e6', list), -0.36, 0.08, 0, { rx: -Math.PI / 2 });
      for (let i = 0; i < 7; i++) box(bk, 0.5, 0.002, 0.008, '#b9ad90', 0.36, 0.077, -0.3 + i * 0.1);
      cyl(bk, 0.016, 0.5, K.blue, 0.4, 0.1, 0.1, 'x', 8);
      return { fit: 1.35, y: 0 };
    },
    // The board's terminal, its record number set on three wheels.
    terminal(root, s, fx) {
      box(root, 1.5, 0.5, 0.9, K.navy, 0, -0.45, 0); box(root, 1.1, 0.8, 0.5, K.black, 0, 0.25, -0.15);
      sign(fx, root, 0.9, 0.56, s.open ? text(K.screen, '00:17 ?', 0.5, '#3fd07a') : rows(K.screen, [['00:17', '#3fd07a'], ['No. _ _ _', '#3fd07a']]), 0, 0.28, 0.11);
      const desk = group(root, 0, -0.17, 0.3); box(desk, 1.4, 0.06, 0.4, K.steel, 0, 0, 0, { rx: 0.5 });
      wheels(desk, 3, 0, 0.09, 0.12, s, fx);
      for (let i = 0; i < 6; i++) { const k = box(desk, 0.07, 0.05, 0.06, i % 2 ? K.cream : K.red, (i < 3 ? -0.62 : 0.4) + (i % 3) * 0.11, 0.07, 0.0); k.userData.tap = () => { fx.sound('tock'); fx.tween(k.position, 'y', 0.05, 60, true); }; }
      return { fit: 1.25, y: 0 };
    },
    // The lost property shelf: each thing with its tag.
    shelf(root, s, fx) {
      const tags = clue().tags || {};
      box(root, 2.1, 0.05, 0.6, K.steel, 0, -0.5, 0); box(root, 2.1, 0.05, 0.6, K.steel, 0, 0.2, 0); box(root, 2.1, 0.05, 0.6, K.steel, 0, 0.9, 0); box(root, 2.1, 1.45, 0.03, '#7b8288', 0, 0.2, -0.3);
      for (const x of [-1.05, 1.05]) box(root, 0.05, 1.45, 0.6, K.iron, x, 0.2, 0);
      const spots = { key: [-0.66, 0.25], scarf: [0, 0.25], recorder: [0.66, 0.25], umbrella: [-0.66, -0.45], hat: [0, -0.45], glove: [0.66, -0.45] };
      for (const [id, [x, y]] of Object.entries(spots)) {
        const g = group(root, x, y, 0);
        if (id === 'key') { ring(g, 0.1, 0.028, K.brass, -0.12, 0.12, 0); box(g, 0.28, 0.045, 0.03, K.brass, 0.1, 0.12, 0); for (const dx of [0.14, 0.2]) box(g, 0.03, 0.08, 0.03, K.brass, dx, 0.07, 0); }
        if (id === 'scarf') for (let i = 0; i < 5; i++) box(g, 0.44 - (i % 2) * 0.04, 0.045, 0.3, i % 2 ? K.cream : K.red, 0, 0.03 + i * 0.045, 0);
        if (id === 'recorder') { box(g, 0.42, 0.26, 0.14, K.black, 0, 0.14, 0); for (const dx of [-0.09, 0.09]) cyl(g, 0.055, 0.02, K.chrome, dx, 0.16, 0.08, 'z', 14); box(g, 0.3, 0.03, 0.02, K.red, 0, 0.05, 0.075); }
        if (id === 'umbrella') { cyl(g, 0.025, 0.5, K.blue, 0, 0.1, 0, 'x', 10, 0.07); cyl(g, 0.014, 0.2, K.woodDark, -0.3, 0.1, 0, 'x', 8); }
        if (id === 'hat') { cyl(g, 0.17, 0.14, K.navy, 0, 0.1, 0, 'y', 20, 0.15); box(g, 0.26, 0.02, 0.14, K.black, 0, 0.04, 0.19); box(g, 0.07, 0.06, 0.01, K.brass, 0, 0.11, 0.165); }
        if (id === 'glove') { box(g, 0.2, 0.07, 0.2, K.orange, 0, 0.06, 0); for (let i = 0; i < 4; i++) box(g, 0.04, 0.06, 0.14, K.orange, -0.08 + i * 0.053, 0.06, 0.16); box(g, 0.06, 0.06, 0.12, K.orange, 0.13, 0.06, 0.04, { ry: 0.7 }); }
        box(g, 0.008, 0.1, 0.008, K.woodDark, 0.16, 0.02, 0.3);
        const tag = sign(fx, g, 0.2, 0.14, text('#fbf6e6', String(tags[id] ?? '–'), 0.8), 0.16, -0.06, 0.315);
        const y0 = g.position.y; tapAll(g, () => { fx.sound('tock'); fx.tween(g.position, 'y', y0 + 0.06, 130, true); }); void tag;
      }
      return { fit: 1.5, y: 0.2 };
    },
    // The handover slip on its clipboard: what was handed over, one line struck out.
    slip(root, s, fx) {
      box(root, 1.0, 1.3, 0.04, K.wood); box(root, 0.36, 0.1, 0.06, K.chrome, 0, 0.6, 0.03);
      sign(fx, root, 0.88, 1.08, (g, w, h) => {
        g.fillStyle = '#fbf6e6'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle';
        (clue().slip || []).forEach((x, i) => {
          const y = h * (0.17 + i * 0.22); g.font = `700 ${Math.round(h * 0.13)}px ${FONT}`; g.fillStyle = '#26292e';
          g.fillText(`${i + 1}.  ${LOST_ICON[x.item]}`, w / 2, y); g.strokeStyle = x.out ? '#c0392b' : '#b9ad90'; g.lineWidth = x.out ? 5 : 1;
          g.beginPath(); g.moveTo(w * 0.12, x.out ? y : y + h * 0.1); g.lineTo(w * 0.88, x.out ? y : y + h * 0.1); g.stroke();
        });
      }, 0, -0.05, 0.025);
      return { fit: 1.15, y: 0 };
    },
    // The steel box: three wheels; inside, the key and the manual.
    steelbox(root, s, fx) {
      box(root, 1.4, 0.5, 0.8, '#6a7078'); for (const x of [-0.62, 0.62]) box(root, 0.06, 0.52, 0.82, '#555b62', x, 0, 0);
      const lid = group(root, 0, 0.25, -0.4); box(lid, 1.42, 0.12, 0.82, '#7b8288', 0, 0.06, 0.4); box(lid, 0.4, 0.03, 0.05, K.chrome, 0, 0.15, 0.4);
      if (s.open) { lid.rotation.x = -1.8; box(root, 0.6, 0.03, 0.46, K.paper, 0.25, 0.26, 0, { ry: 0.2 }); ring(root, 0.07, 0.02, K.brass, -0.4, 0.28, 0.05).rotation.x = Math.PI / 2; box(root, 0.24, 0.03, 0.04, K.brass, -0.22, 0.28, 0.05); } else wheels(root, 3, 0, 0.02, 0.42, s, fx);
      lid.traverse((m) => { m.userData.tap = () => { fx.sound(s.open ? 'pop' : 'bump'); if (!s.open) fx.tween(lid.rotation, 'x', -0.06, 80, true); }; });
      return { fit: 1.2, y: 0.05 };
    },
    // The tape recorder and four tapes: a tapped tape goes onto the next place in the rack.
    recorder(root, s, fx) {
      box(root, 2.2, 0.06, 1.3, K.woodDark, 0, -0.2, 0.1);
      const r = group(root, 0, 0, -0.2); box(r, 1.3, 0.26, 0.62, K.iron, 0, 0, 0); box(r, 1.2, 0.02, 0.54, K.black, 0, 0.14, 0);
      const reels = [-0.32, 0.32].map((x) => { const g = group(r, x, 0.18, -0.02); cyl(g, 0.21, 0.02, K.chrome, 0, 0, 0, 'y', 24); cyl(g, 0.06, 0.05, K.black, 0, 0.01, 0, 'y', 12); for (let i = 0; i < 3; i++) box(g, 0.03, 0.025, 0.14, K.iron, Math.sin(i * 2.1) * 0.12, 0.005, Math.cos(i * 2.1) * 0.12, { ry: i * 2.1 }); return g; });
      for (let i = 0; i < 4; i++) box(r, 0.12, 0.05, 0.05, i ? K.cream : K.red, -0.24 + i * 0.16, 0.06, 0.33);
      for (let i = 0; i < 4; i++) { box(root, 0.36, 0.02, 0.26, K.black, -0.66 + i * 0.44, -0.16, 0.56); sign(fx, root, 0.09, 0.09, text(K.woodDark, String(i + 1), 0.8, K.cream), -0.66 + i * 0.44, -0.165, 0.735, { rx: -0.6 }); }
      const tapes = io.TAPES.map((c, i) => {
        const g = group(root, 0, 0, 0); box(g, 0.32, 0.06, 0.2, TAPE_HEX[c]); box(g, 0.2, 0.01, 0.07, K.cream, 0, 0.034, -0.03); for (const x of [-0.06, 0.06]) cyl(g, 0.025, 0.012, K.black, x, 0.036, 0.04, 'y', 10);
        tapAll(g, () => { fx.sound('tock'); for (const q of reels) fx.tween(q.rotation, 'y', q.rotation.y + 6, 900); io.tape(c); });
        return { c, g, home: [i < 2 ? -0.9 : 0.9, -0.13, i % 2 ? 0.08 : -0.28] };
      });
      live.recorder = () => { const o = io.tapes(); for (const x of tapes) { const i = o.indexOf(x.c); x.g.position.set(...(i < 0 ? x.home : [-0.66 + i * 0.44, -0.12, 0.56])); } };
      live.recorder();
      return { fit: 1.55, y: 0 };
    },
    // The kettle: still warm. Two cups.
    kettle(root, s, fx) {
      box(root, 1.6, 0.06, 1.0, K.steel, 0, -0.4, 0);
      const k = group(root, -0.15, 0, 0); cyl(k, 0.34, 0.56, K.chrome, 0, -0.08, 0, 'y', 24, 0.26); cyl(k, 0.24, 0.05, K.black, 0, 0.22, 0, 'y', 20); ball(k, 0.05, K.red, 0, 0.28, 0, false); box(k, 0.28, 0.06, 0.07, K.chrome, 0.38, 0.06, 0, { rz: 0.6 }); ring(k, 0.2, 0.03, K.black, -0.36, 0.02, 0);
      tapAll(k, () => { fx.sound('tock'); fx.tween(k.rotation, 'z', -0.25, 260, true); });
      for (const [x, c] of [[0.5, K.cream], [0.62, K.blue]]) { cyl(root, 0.1, 0.18, c, x, -0.28, x > 0.55 ? -0.2 : 0.2, 'y', 16); cyl(root, 0.085, 0.01, '#5b3a22', x, -0.185, x > 0.55 ? -0.2 : 0.2, 'y', 16); }
      return { fit: 1.2, y: -0.05 };
    },
    // The camera screens: three dark, one shows the platform and a torch.
    cctv(root, s, fx) {
      for (let i = 0; i < 4; i++) {
        const g = group(root, (i % 2 ? 0.52 : -0.52), i < 2 ? 0.4 : -0.4, 0); box(g, 0.98, 0.74, 0.5, K.black, 0, 0, -0.2);
        if (i !== 1) { box(g, 0.82, 0.58, 0.02, '#15191d', 0, 0, 0.06); continue; }
        sign(fx, g, 0.82, 0.58, (c, w, h) => { c.fillStyle = '#1b3340'; c.fillRect(0, 0, w, h); c.fillStyle = '#10222b'; c.fillRect(0, h * 0.62, w, h * 0.4); c.fillStyle = '#2c5060'; for (let k = 0; k < 6; k++) c.fillRect(w * (0.05 + k * 0.17), h * 0.2, 3, h * 0.45); }, 0, 0, 0.06);
        const l = ball(g, 0.035, '#fff6cf', 0.14, -0.02, 0.08); l.userData.tap = () => { fx.sound('tock'); l.visible = !l.visible; };
        g.children[0].userData.tap = l.userData.tap;
      }
      return { fit: 1.6, y: 0 };
    },
    // The signal room's door: a keyhole under a steel plate.
    door1(root, s, fx) {
      box(root, 1.5, 2.3, 0.1, K.black, 0, 0, -0.1); const d = group(root, -0.65, 0, 0); box(d, 1.3, 2.15, 0.06, '#3b5266', 0.65, 0, 0); box(d, 0.5, 0.7, 0.01, '#2f4354', 0.65, 0.5, 0.035);
      box(d, 0.18, 0.4, 0.02, K.steel, 1.1, -0.05, 0.04); cyl(d, 0.03, 0.02, K.black, 1.1, -0.14, 0.055, 'z', 12); box(d, 0.02, 0.07, 0.02, K.black, 1.1, -0.18, 0.055); cyl(d, 0.03, 0.2, K.chrome, 1.06, 0.06, 0.09, 'x', 10);
      sign(fx, d, 0.6, 0.18, text('#7a3f12', 'SIGNAL', 0.62, '#fff'), 0.65, 0.85, 0.045);
      tapAll(d, rattle(fx, d)); return { fit: 1.9, y: 0 };
    },
    // The relay board: sixteen lamps; a tap lights the next one along the line, a tap on the last puts it out.
    relay(root, s, fx) {
      box(root, 2.1, 2.1, 0.14, '#2e3b44', 0, 0, -0.08); box(root, 1.9, 1.9, 0.02, '#12181c', 0, 0, 0);
      const P = (i) => [(i % 4 - 1.5) * 0.46, (1.5 - Math.floor(i / 4)) * 0.46];
      const wires = [];
      for (let i = 0; i < 16; i++) { const [x, y] = P(i); if (i % 4 < 3) wires.push([i, i + 1, box(root, 0.46, 0.03, 0.02, K.dim, x + 0.23, y, 0.02)]); if (i < 12) wires.push([i, i + 4, box(root, 0.03, 0.46, 0.02, K.dim, x, y - 0.23, 0.02)]); }
      const lamps = Array.from({ length: 16 }, (_, i) => { const [x, y] = P(i), g = group(root, x, y, 0.04); cyl(g, 0.11, 0.05, K.steel, 0, 0, 0, 'z', 18); const l = ball(g, 0.08, K.dim, 0, 0, 0.03); tapAll(g, () => { fx.sound('tock'); io.cell(i); }); return l; });
      sign(fx, root, 0.24, 0.16, text('#12181c', '▶ IN', 0.6, '#ffb02e'), -0.69, -0.87, 0.02); sign(fx, root, 0.28, 0.16, text('#12181c', 'OUT ▶', 0.6, '#ffb02e'), 0.69, 0.87, 0.02);
      live.relay = () => { const p = io.path(); lamps.forEach((l, i) => { l.material = mat(p.includes(i) ? K.green : K.dim, true); }); for (const [a, b, m] of wires) { const i = p.indexOf(a), j = p.indexOf(b); m.material = mat(i >= 0 && j >= 0 && Math.abs(i - j) === 1 ? K.green : K.dim, true); } };
      live.relay();
      return { fit: 1.75, y: 0 };
    },
    // The auxiliary power: three dials (lights, speakers, relays), a step a tap.
    power(root, s, fx) {
      box(root, 2.1, 1.5, 0.4, '#8a5a2a', 0, 0, -0.22); box(root, 1.9, 1.3, 0.02, K.iron, 0, 0, 0);
      const dials = ['💡', '📢', '🎛️'].map((icon, i) => {
        const x = -0.62 + i * 0.62; cyl(root, 0.24, 0.03, K.cream, x, 0.22, 0.02, 'z', 28);
        for (let k = 0; k <= 9; k++) { const a = 2.36 - k * 0.524; box(root, 0.014, 0.05, 0.01, K.black, x + Math.sin(-a) * 0.2, 0.22 + Math.cos(-a) * 0.2, 0.04, { rz: a }); }
        const needle = group(root, x, 0.22, 0.045); box(needle, 0.02, 0.19, 0.01, K.red, 0, 0.08, 0); cyl(needle, 0.03, 0.02, K.black, 0, 0, 0.005, 'z', 12);
        const knob = group(root, x, -0.22, 0.05); cyl(knob, 0.11, 0.1, K.black, 0, 0, 0, 'z', 20); box(knob, 0.025, 0.09, 0.02, '#fff', 0, 0.05, 0.055);
        sign(fx, root, 0.22, 0.16, text(K.iron, icon, 0.8, '#fff'), x, -0.47, 0.015);
        tapAll(knob, () => { fx.sound('tock'); io.turnPower(i, 1); });
        return (v) => { needle.rotation.z = 2.36 - v * 0.524; knob.rotation.z = 2.36 - v * 0.524; };
      });
      ball(root, 0.05, s.open ? K.green : '#7a2e2e', 0.86, 0.56, 0.03);
      live.power = () => io.powers().forEach((v, i) => dials[i](v)); live.power();
      return { fit: 1.6, y: 0 };
    },
    // The light table: a plate of nine numbers, two films on it. A tap turns the film on top; its notch goes round.
    lighttable(root, s, fx) {
      const c = clue(), on = !!c.nums; const top = group(root, 0, 0, 0); top.rotation.x = 0.75;
      box(top, 1.9, 0.2, 1.5, K.steel, 0, -0.12, 0); box(top, 1.76, 0.02, 1.36, '#fffbe0', 0, 0, 0, { glow: true });
      if (!on) return { fit: 1.4, y: 0 };
      const step = 0.4; box(top, 0.16, 0.03, 0.06, K.black, 0, 0.02, -0.64); // (the table's own notch mark, at the top)
      c.nums.forEach((n, i) => sign(fx, top, 0.26, 0.26, text('#fffbe0', String(n), 0.85), (i % 3 - 1) * step, 0.013, (Math.floor(i / 3) - 1) * step, { rx: -Math.PI / 2 }));
      const films = [['red', '#e0503f', 0.05], ['blue', '#3c74d8', 0.09]].map(([k, hex, y], f) => {
        const g = group(top, 0, y, 0);
        for (const sx of [-1, 1]) { box(g, 0.03, 0.012, 1.24, hex, sx * 0.61, 0, 0); box(g, 1.24, 0.012, 0.03, hex, 0, 0, sx * 0.61); }
        box(g, 0.12, 0.02, 0.1, hex, 0, 0.005, -0.6);
        for (const i of c[k]) { const r = new Mesh(geo('trfilm' + f, () => new TorusGeometry(f ? 0.135 : 0.175, 0.018, 8, 26)), mat(hex)); r.rotation.x = Math.PI / 2; r.position.set((i % 3 - 1) * step, 0, (Math.floor(i / 3) - 1) * step); g.add(r); }
        tapAll(g, () => { fx.sound('tock'); io.turnFilm(f); });
        return g;
      });
      live.lighttable = () => io.films().forEach((n, f) => { films[f].rotation.y = -n * Math.PI / 2; }); live.lighttable();
      return { fit: 1.45, y: 0 };
    },
    // The film safe: three wheels; inside, the card and the slip.
    filmsafe(root, s, fx) {
      box(root, 1.2, 1.3, 0.9, '#34453b', 0, 0, -0.45); const d = group(root, -0.52, 0, 0.02); box(d, 1.04, 1.14, 0.07, '#26332b', 0.52, 0, 0); ring(d, 0.14, 0.02, K.chrome, 0.3, -0.12, 0.06); wheels(d, 3, 0.62, 0.22, 0.05, s, fx);
      if (s.open) { d.rotation.y = -1.8; box(root, 1.02, 1.12, 0.02, '#141b17', 0, 0, 0.005); box(root, 0.4, 0.26, 0.02, K.blue, -0.2, -0.3, 0.03); box(root, 0.36, 0.44, 0.01, K.paper, 0.22, -0.2, 0.03); }
      d.traverse((m) => { if (!m.userData.wheel) m.userData.tap = s.open ? () => fx.sound('pop') : rattle(fx, d); });
      return { fit: 1.35, y: 0 };
    },
    // Line 4: a wall phone.
    intercom(root, s, fx) {
      box(root, 0.8, 1.2, 0.2, K.black, 0, 0, -0.1); cyl(root, 0.2, 0.03, K.cream, 0.14, 0.14, 0.02, 'z', 24); sign(fx, root, 0.2, 0.2, text('#f1e8d2', '4', 0.9), 0.14, 0.14, 0.04); ball(root, 0.05, s.data?.power ? K.green : '#7a2e2e', 0.14, 0.46, 0.02);
      const h = group(root, -0.26, 0.1, 0.08); box(h, 0.12, 0.7, 0.1, '#2b2d31'); for (const y of [-0.32, 0.32]) cyl(h, 0.09, 0.1, '#2b2d31', 0, y, 0.05, 'z', 16); tapAll(h, () => { fx.sound('tock'); fx.tween(h.position, 'z', 0.3, 300, true); });
      return { fit: 1.0, y: 0 };
    },
    // The platform door: a pad with a wave mark, no keyhole at all.
    door2(root, s, fx) {
      box(root, 2.0, 2.3, 0.1, '#5f6b75', 0, 0, -0.1); const d = group(root, -0.3, 0, 0); box(d, 1.3, 2.15, 0.06, '#3b5266', 0, 0, 0); box(d, 1.0, 0.1, 0.02, K.yellow, 0, 0.1, 0.035); box(d, 1.0, 0.1, 0.02, K.red, 0, -0.04, 0.035); tapAll(d, rattle(fx, d));
      const lit = s.data?.power; box(root, 0.34, 0.5, 0.06, K.black, 0.68, 0, 0); sign(fx, root, 0.26, 0.26, text(lit ? '#174a78' : '#15181c', '📶', 0.6, lit ? '#fff' : '#2a2f35'), 0.68, 0.06, 0.035); for (let i = 0; i < 3; i++) ball(root, 0.03, lit ? (i < (s.data?.lamps ?? 0) ? K.green : K.red) : '#2a2f35', 0.6 + i * 0.08, -0.17, 0.035);
      return { fit: 1.8, y: 0 };
    },
    // The repair log: three lines about tonight's four cars, and a little drawing beside each.
    repairlog(root, s, fx) {
      const c = clue().cars, bk = group(root, 0, 0, 0); bk.rotation.x = 0.6; box(bk, 1.6, 0.1, 1.15, '#8f2a20'); box(bk, 1.5, 0.06, 1.05, K.paper, 0, 0.06, 0); for (let i = 0; i < 4; i++) ring(bk, 0.06, 0.012, K.chrome, -0.5 + i * 0.33, 0.1, -0.5);
      const I = CAR_ICON, list = !c || Array.isArray(c) ? ['🚃🚃🚃🚃'] : [`1 = ${I[c.first]}`, `${I[c.before[0]]} … ${I[c.before[1]]}`, `${I[c.behind[1]]}${I[c.behind[0]]}`];
      sign(fx, bk, 1.3, 0.86, rows('#fbf6e6', list), 0, 0.095, 0.04, { rx: -Math.PI / 2 }); return { fit: 1.35, y: 0 };
    },
    // Four cars on a rail: a tapped car rolls up to the next place behind the last one coupled.
    coupler(root, s, fx) {
      box(root, 2.7, 1.5, 0.08, K.navy, 0, 0, -0.14); for (const y of [0.16, -0.54]) { box(root, 2.5, 0.03, 0.06, K.chrome, 0, y, 0.02); for (let i = 0; i < 4; i++) box(root, 0.5, 0.02, 0.2, y > 0 ? K.iron : '#33506e', -0.93 + i * 0.62, y - 0.03, 0.04); }
      sign(fx, root, 0.2, 0.2, text(K.navy, '◀', 0.8, K.amber), -1.26, -0.36, -0.09);
      const cars = io.CARS.map((id, i) => {
        const g = group(root, 0, 0, 0.08); box(g, 0.52, 0.3, 0.2, CAR_HEX[id], 0, 0.2, 0); box(g, 0.54, 0.04, 0.22, K.iron, 0, 0.04, 0); for (const x of [-0.16, 0.16]) cyl(g, 0.05, 0.2, K.black, x, 0.02, 0.02, 'z', 14); for (const x of [-0.29, 0.29]) box(g, 0.06, 0.03, 0.05, K.steel, x, 0.06, 0);
        sign(fx, g, 0.2, 0.2, text(CAR_HEX[id], CAR_ICON[id], 0.8), 0, 0.21, 0.102); tapAll(g, () => { fx.sound('tock'); io.car(id); }); return { id, g, i };
      });
      live.coupler = () => { const o = io.cars(); for (const c of cars) { const i = o.indexOf(c.id); c.g.position.set(-0.93 + (i < 0 ? c.i : i) * 0.62, i < 0 ? 0.18 : -0.52, 0.08); } }; live.coupler();
      return { fit: 1.75, y: -0.05 };
    },
    // The gate's log: who went through, in order, off a small printer.
    gatelog(root, s, fx) {
      box(root, 1.2, 0.5, 0.7, K.olive, 0, 0.75, -0.2); box(root, 0.9, 0.06, 0.1, K.black, 0, 0.6, 0.17);
      const M = { in: '➡️', out: '⬅️', again: '🔁', cart: '📦' }; sign(fx, root, 0.84, 1.5, rows('#fbf6e6', (clue().log || []).map((x) => `${M[x.kind]}  ${x.no}`)), 0, -0.18, 0.18);
      ball(root, 0.035, K.green, 0.48, 0.9, 0.16); return { fit: 1.6, y: 0.1 };
    },
    // The name tags: those who are below are hung on the lit rail.
    roster(root, s, fx) {
      box(root, 2.2, 1.6, 0.08, K.wood, 0, 0, -0.06); box(root, 2.1, 0.62, 0.02, '#21402f', 0, 0.42, 0); box(root, 2.1, 0.72, 0.02, K.woodDark, 0, -0.36, 0);
      const tags = (clue().names || []).map((no, i) => { const g = group(root, 0, 0, 0.04); cyl(g, 0.015, 0.06, K.brass, 0, 0.12, 0.0, 'z', 8); box(g, 0.36, 0.22, 0.02, K.cream); sign(fx, g, 0.32, 0.18, text('#f1e8d2', String(no), 0.8), 0, 0, 0.013); tapAll(g, () => { fx.sound('tock'); io.person(no); }); return { no, g, i }; });
      live.roster = () => { const on = io.people(); let n = 0; for (const x of tags) { if (on.includes(x.no)) { x.g.position.set(-0.8 + (n % 5) * 0.4, 0.54 - Math.floor(n / 5) * 0.27, 0.04); n += 1; } else x.g.position.set(-0.8 + (x.i % 5) * 0.4, -0.2 - Math.floor(x.i / 5) * 0.32, 0.04); } }; live.roster();
      return { fit: 1.6, y: 0 };
    },
    // The dispatch desk: three windows for what was chosen, and the lever.
    dispatch(root, s, fx) {
      box(root, 2.2, 0.6, 0.9, K.navy, 0, -0.5, 0); box(root, 2.1, 0.06, 0.86, K.steel, 0, -0.16, 0.04, { rx: 0.2 }); box(root, 2.2, 0.8, 0.12, K.black, 0, 0.32, -0.36);
      const d = s.data || {}; [d.line, d.no, d.car].forEach((v, i) => sign(fx, root, 0.6, 0.42, text('#10202a', v || '?', 0.5, v ? '#3fd07a' : '#ffb02e'), -0.68 + i * 0.68, 0.34, -0.29));
      for (let i = 0; i < 9; i++) { const k = box(root, 0.12, 0.05, 0.1, [K.red, K.yellow, K.cream][Math.floor(i / 3)], -0.85 + i * 0.16, -0.1, 0.08 + (i % 2) * 0.12); k.userData.tap = () => { fx.sound('tock'); fx.tween(k.position, 'y', -0.13, 60, true); }; }
      const arm = group(root, 0.86, -0.12, 0.1); cyl(arm, 0.025, 0.42, K.chrome, 0, 0.21, 0, 'y', 10); ball(arm, 0.075, K.red, 0, 0.44, 0, false); const set = (k) => { arm.rotation.x = -0.4 + k * 1.2; }; set(s.open ? 1 : 0); if (s.act) fx.pull(arm, set, true);
      return { fit: 1.6, y: 0 };
    },
    // The microphone: its red button waits.
    mic(root, s, fx) {
      box(root, 1.7, 0.06, 0.9, K.steel, 0, -0.5, 0); cyl(root, 0.24, 0.07, K.black, -0.1, -0.44, 0, 'y', 24); cyl(root, 0.02, 0.62, K.chrome, -0.1, -0.1, 0, 'y', 10); const head = group(root, -0.1, 0.28, 0.02); ball(head, 0.15, K.iron, 0, 0, 0, false); ring(head, 0.15, 0.015, K.chrome, 0, 0, 0); tapAll(head, () => { fx.sound('tock'); fx.tween(head.rotation, 'x', 0.3, 160, true); });
      const bt = box(root, 0.24, 0.08, 0.18, K.red, 0.5, -0.42, 0.2); bt.userData.tap = () => { fx.sound('tock'); fx.tween(bt.position, 'y', -0.46, 80, true); }; sign(fx, root, 0.5, 0.2, text('#0b0d10', s.open ? 'ON AIR' : 'OFF', 0.6, s.open ? '#ff6b5e' : '#6a7078'), 0.5, -0.2, -0.1);
      return { fit: 1.15, y: -0.1 };
    },
    // The screen door: glass, and beyond it a torch in the dark.
    screendoor(root, s, fx) {
      box(root, 2.2, 1.9, 0.02, '#07090b', 0, 0, -0.5, { glow: true }); for (const x of [-1.1, 0, 1.1]) box(root, 0.08, 2.0, 0.1, K.steel, x, 0, 0); box(root, 2.3, 0.2, 0.14, K.blue, 0, 1.0, 0); box(root, 2.3, 0.12, 0.12, K.steel, 0, -0.98, 0);
      if (!s.data?.train) { const l = ball(root, 0.06, '#fff6cf', 0.35, -0.15, -0.44); const blink = () => { fx.sound('tock'); l.visible = !l.visible; }; l.userData.tap = blink; root.children[0].userData.tap = blink; } else { box(root, 2.1, 1.7, 0.04, K.chrome, 0, 0, -0.46); for (const x of [-0.55, 0.55]) box(root, 0.7, 0.6, 0.02, '#ffe9b0', x, 0.25, -0.43, { glow: true }); box(root, 2.1, 0.14, 0.02, K.orange, 0, -0.35, -0.43); }
      return { fit: 1.75, y: 0 };
    },
  };
}
