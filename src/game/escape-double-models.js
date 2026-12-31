// 「범인은 나」's things, drawn alone and large for the frame's close-up view
// (game/escape-closeup.js). What a game shows comes in s.data; nothing here
// decides an answer. `live` is what moves with the recorder and my own face:
// set by escape-double-ui.js.
import { Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, SphereGeometry, TorusGeometry, CylinderGeometry, DoubleSide } from 'three';
import { box, cyl, group, geo, mat, sign } from './escape-closeup.js';
import { towelsAt } from './escape-double-tracks.js';

export const live = { t: 0, faces: [], mine: null, words: { tag: 'NEWS' } };

const P = {
  oak: '#9a6b43', oakDark: '#6f4a2e', panel: '#7b5236', wall: '#e9dfcd', brass: '#c9a25a', brassDark: '#94743a', marble: '#efece6', marbleDark: '#cfc9bf', black: '#1d1f23', steel: '#b9c0c4', steelDark: '#7d868c',
  linen: '#fbf8f1', linenShade: '#e6dfd1', throw: '#2f5d62', curtain: '#b78a5c', curtainDark: '#9c7349', shade: '#fff0cf', leaf: '#4c7a4c', leafLight: '#5f9160', soil: '#4a3426', red: '#d42f2f', paper: '#f6efdc', ink: '#22232a',
  tile: '#dfe6e4', tileDark: '#b7c4c1', white: '#ffffff', gold: '#e3b341', goldDark: '#a87818', cork: '#a5825a', velvet: '#c26b4a',
};
const ball = (g, r, color, x, y, z, s = [1, 1, 1]) => { const m = new Mesh(geo(`s${r}`, () => new SphereGeometry(r, 18, 14)), mat(color)); m.position.set(x, y, z); m.scale.set(...s); g.add(m); return m; };
const ring = (g, r, t, color, x, y, z, o = {}) => { const m = new Mesh(geo(`t${r},${t},${o.arc || 0}`, () => new TorusGeometry(r, t, 8, 30, o.arc || Math.PI * 2)), mat(color)); m.position.set(x, y, z); m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); g.add(m); return m; };
const tapAll = (obj, fn) => obj.traverse((m) => { m.userData.tap = fn; });
const screw = (g, x, y, z) => { cyl(g, 0.014, 0.006, P.steel, x, y, z, 'z', 10); box(g, 0.02, 0.004, 0.002, P.steelDark, x, y, z + 0.004, { rz: 0.6 }); };
const text = (c, size, color = P.ink) => { c.fillStyle = color; c.font = `700 ${size}px Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; };

// The recorder's eye: a small lens with the red light beside it.
function eye(g, x, y, z, on) {
  cyl(g, 0.03, 0.03, P.black, x, y, z, 'z', 18); cyl(g, 0.019, 0.034, '#26344a', x, y, z + 0.002, 'z', 16); cyl(g, 0.007, 0.036, '#7ea6d8', x - 0.005, y + 0.005, z + 0.002, 'z', 10);
  if (on) { const m = new Mesh(geo('dbdot', () => new SphereGeometry(0.013, 10, 8)), mat('#ff2a2a', true)); m.position.set(x + 0.05, y, z + 0.012); g.add(m); const h = new Mesh(geo('dbhalo', () => new SphereGeometry(0.04, 12, 10)), HALO); h.position.copy(m.position); g.add(h); }
}
const HALO = new MeshBasicMaterial({ color: '#ff2a2a', transparent: true, opacity: 0.3, depthWrite: false });
const GHOST = new MeshLambertMaterial({ color: '#8fe6ff', transparent: true, opacity: 0.62, emissive: '#2a7f99', emissiveIntensity: 0.35 });
const GLASS = new MeshLambertMaterial({ color: '#cfe3ea', transparent: true, opacity: 0.25, depthWrite: false, side: DoubleSide });

export const DOUBLE_MODELS = {
  // The note on the pillow: a sheet of hotel paper, one drawn eye.
  note(root, s, fx) {
    box(root, 1.5, 0.12, 1.1, P.linen, 0, -0.1, 0); box(root, 1.5, 0.05, 0.25, P.throw, 0, -0.03, 0.42);
    for (let i = 0; i < 6; i++) box(root, 1.5, 0.006, 0.012, P.linenShade, 0, -0.036, -0.42 + i * 0.13);
    const page = group(root, 0, 0.0, -0.05); page.rotation.y = 0.14;
    box(page, 0.62, 0.008, 0.82, P.paper);
    const m = sign(fx, page, 0.6, 0.8, (c, w, h) => {
      c.fillStyle = P.paper; c.fillRect(0, 0, w, h); c.strokeStyle = '#c9a25a'; c.lineWidth = w * 0.008; c.strokeRect(w * 0.05, h * 0.04, w * 0.9, h * 0.92);
      c.strokeStyle = P.ink; c.lineWidth = w * 0.022; c.lineCap = 'round';
      c.beginPath(); c.moveTo(w * 0.18, h * 0.5); c.quadraticCurveTo(w * 0.5, h * 0.27, w * 0.82, h * 0.5); c.quadraticCurveTo(w * 0.5, h * 0.72, w * 0.18, h * 0.5); c.stroke();
      c.beginPath(); c.arc(w * 0.5, h * 0.495, w * 0.115, 0, 7); c.stroke(); c.fillStyle = P.red; c.beginPath(); c.arc(w * 0.5, h * 0.495, w * 0.05, 0, 7); c.fill();
      for (let i = 0; i < 5; i++) { const x = 0.28 + i * 0.11; c.beginPath(); c.moveTo(w * x, h * (0.385 - Math.sin(i / 4 * Math.PI) * 0.045)); c.lineTo(w * (x + (i - 2) * 0.018), h * (0.33 - Math.sin(i / 4 * Math.PI) * 0.055)); c.stroke(); }
    }, 0, 0.006, 0, { rx: -Math.PI / 2 });
    void m; tapAll(page, () => { fx.sound('cloth'); fx.tween(page.rotation, 'z', 0.12, 160, true); });
    return { fit: 1.25, y: 0 };
  },
  // The curtain's rail and cord: drawn or open.
  curtain(root, s, fx) {
    const on = !!s.data?.on;
    box(root, 1.9, 1.35, 0.03, on ? '#241c16' : '#a9d0ee', 0, 0, -0.16); box(root, 1.95, 0.06, 0.08, P.oakDark, 0, -0.7, -0.12);
    if (!on) for (let i = 0; i < 7; i++) box(root, 0.16, 0.2 + (i * 7 % 5) * 0.09, 0.01, i % 2 ? '#c3cbd0' : '#d8d3c8', -0.8 + i * 0.27, -0.5, -0.14);
    cyl(root, 0.025, 2.1, P.brass, 0, 0.72, 0, 'x', 14); for (const x of [-1.07, 1.07]) ball(root, 0.05, P.brass, x, 0.72, 0);
    const n = on ? 18 : 10;
    for (let i = 0; i < n; i++) { const x = on ? -0.88 + i * 0.104 : i < 5 ? -0.92 + i * 0.06 : 0.92 - (i - 5) * 0.06; const g = group(root, x, 0, (i % 2) * 0.03); cyl(g, on ? 0.058 : 0.036, 1.3, i % 2 ? P.curtain : P.curtainDark, 0, 0, 0, 'y', 12); ring(g, 0.036, 0.006, P.brass, 0, 0.71, 0, { ry: Math.PI / 2 }); }
    const cord = group(root, 1.0, 0.1, 0.1); cyl(cord, 0.006, 1.1, P.linenShade, 0, 0, 0); cyl(cord, 0.035, 0.12, P.brass, 0, -0.58, 0, 'y', 12, 0.018); tapAll(cord, () => { fx.sound('cloth'); fx.tween(cord.position, 'y', -0.02, 140, true); });
    return { fit: 1.55, y: 0 };
  },
  // The brass light switch.
  switch(root, s, fx) {
    const on = s.data?.on !== false;
    box(root, 1.1, 1.1, 0.04, P.wall, 0, 0, -0.04).userData.backdrop = true;
    box(root, 0.5, 0.72, 0.03, P.brass, 0, 0, 0); box(root, 0.44, 0.66, 0.012, '#d9b877', 0, 0, 0.018);
    for (const y of [-0.27, 0.27]) screw(root, 0, y, 0.028);
    box(root, 0.16, 0.3, 0.02, P.brassDark, 0, 0, 0.024);
    const k = group(root, 0, 0, 0.03); box(k, 0.13, 0.26, 0.05, P.marble, 0, 0, 0); box(k, 0.07, 0.012, 0.004, P.marbleDark, 0, 0.07, 0.027); k.rotation.x = on ? -0.22 : 0.22;
    const lampDot = new Mesh(geo('dbsw', () => new CylinderGeometry(0.014, 0.014, 0.01, 10)), mat(on ? '#ffe29a' : '#5b4a2a', on)); lampDot.rotation.x = Math.PI / 2; lampDot.position.set(0, -0.19, 0.028); root.add(lampDot);
    tapAll(k, () => { fx.sound('tock'); fx.tween(k.rotation, 'x', on ? 0.05 : -0.05, 90, true); });
    return { fit: 0.72, y: 0 };
  },
  // The bedside clock; in the dark, if the recorder is in it, its red light.
  clock(root, s, fx) {
    box(root, 1.5, 0.06, 0.8, P.marble, 0, -0.32, 0); box(root, 1.42, 0.3, 0.74, P.oak, 0, -0.5, 0);
    const g = group(root); box(g, 1.0, 0.52, 0.34, P.black, 0, 0, 0); box(g, 0.96, 0.04, 0.32, '#30343a', 0, 0.27, 0);
    for (let i = 0; i < 5; i++) box(g, 0.1, 0.02, 0.07, i === 2 ? P.red : P.steelDark, -0.28 + i * 0.14, 0.3, 0.02);
    sign(fx, g, 0.72, 0.3, (c, w, h) => { c.fillStyle = '#0c0f12'; c.fillRect(0, 0, w, h); text(c, h * 0.72, '#9ff0c8'); c.fillText('10:25', w / 2, h * 0.54); }, -0.1, 0, 0.175);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) cyl(g, 0.01, 0.006, '#3b4046', 0.34 + j * 0.04, 0.09 + i * 0.035, 0.172, 'z', 6);
    if (s.data?.eye) eye(g, 0.36, -0.12, 0.175, true); else if (s.data?.gone) box(g, 0.14, 0.09, 0.01, '#090a0c', 0.38, -0.12, 0.17);
    cyl(root, 0.03, 0.02, P.brass, -0.62, -0.28, 0.2); tapAll(g, () => { fx.sound('tock'); fx.tween(g.position, 'y', 0.02, 80, true); });
    return { fit: 1.0, y: -0.08 };
  },
  // The plant in the corner: a stone pot, big leaves.
  plant(root, s, fx) {
    cyl(root, 0.42, 0.62, P.marbleDark, 0, -0.55, 0, 'y', 28, 0.33); ring(root, 0.41, 0.035, P.marble, 0, -0.24, 0, { rx: Math.PI / 2 }); cyl(root, 0.38, 0.03, P.soil, 0, -0.27, 0, 'y', 24);
    for (let i = 0; i < 9; i++) ball(root, 0.03, '#6b5140', Math.cos(i * 2.1) * 0.25, -0.24, Math.sin(i * 2.1) * 0.25);
    for (let i = 0; i < 11; i++) { const a = i * 2.4, g = group(root, Math.cos(a) * 0.06, -0.24, Math.sin(a) * 0.06); g.rotation.set(Math.cos(a) * 0.12, a, 0.2 + (i % 4) * 0.2); const h = 0.5 + (i % 4) * 0.14; cyl(g, 0.012, h, P.leaf, 0, h / 2, 0, 'y', 8); const l = ball(g, 0.16, i % 2 ? P.leaf : P.leafLight, 0, h + 0.1, 0, [0.7, 1.3, 0.16]); box(g, 0.008, 0.34, 0.03, '#86b07f', 0, h + 0.1, 0); l.userData.tap = () => { fx.sound('cloth'); fx.tween(g.rotation, 'z', g.rotation.z + 0.16, 180, true); }; }
    if (s.data?.eye) eye(root, 0.05, 0.02, 0.34, true);
    if (s.open) turtle(root, 0.05, -0.18, 0.26, 0.5);
    return { fit: 1.5, y: 0.05 };
  },
  // The minibar: its door swings.
  minibar(root, s, fx) {
    box(root, 1.0, 1.2, 0.05, P.black, 0, 0, -0.42); for (const x of [-0.5, 0.5]) box(root, 0.05, 1.2, 0.85, P.black, x, 0, 0); for (const y of [-0.6, 0.6]) box(root, 1.05, 0.05, 0.85, P.black, 0, y, 0);
    box(root, 0.95, 1.12, 0.02, '#dfe8ec', 0, 0, -0.38); for (const y of [-0.16, 0.22]) for (let i = 0; i < 7; i++) box(root, 0.92, 0.012, 0.012, P.steel, 0, y, -0.34 + i * 0.1);
    ['#7fb069', '#d9a441', '#c0392b', '#7fb069'].forEach((c, i) => { const x = -0.33 + i * 0.22; cyl(root, 0.06, 0.2, c, x, 0.33, -0.1); cyl(root, 0.022, 0.08, c, x, 0.46, -0.1); cyl(root, 0.026, 0.02, P.brass, x, 0.5, -0.1); });
    for (let i = 0; i < 3; i++) { cyl(root, 0.065, 0.17, i % 2 ? '#d94f4f' : '#4f86d9', -0.28 + i * 0.2, -0.06, -0.08); cyl(root, 0.055, 0.01, P.steel, -0.28 + i * 0.2, 0.03, -0.08); }
    if (s.open) turtle(root, 0.0, -0.46, 0.0, 0.55);
    const d = group(root, -0.5, 0, 0.44); box(d, 1.0, 1.2, 0.06, '#2b3136', 0.5, 0, 0); box(d, 0.9, 1.1, 0.02, '#3b4347', 0.5, 0, 0.035); box(d, 0.04, 0.4, 0.05, P.steel, 0.92, 0.1, 0.06); if (s.data?.eye) eye(d, 0.74, 0.36, 0.05, true);
    d.rotation.y = s.open ? -1.9 : 0;
    tapAll(d, () => { fx.sound('pop'); fx.tween(d.rotation, 'y', d.rotation.y < -0.5 ? 0 : -1.7, 320); });
    return { fit: 1.45, y: 0 };
  },
  // 1107 from above, as a little model: the pieces that can be pushed stand where they stand now.
  room(root, s) {
    const k = 0.2, at = (u, z) => [(3.8 - u) * k, z * k], put = (u, z, w, h, d, c, y = 0) => { const [x, zz] = at(u, z); return box(root, w * k, h * k, d * k, c, x, (y + h / 2) * k, zz); };
    box(root, 7.9 * k, 0.04, 8.3 * k, '#3d5257', 0, -0.02, 0);
    for (const [u, z, w, d] of [[7.65, 0, 0.1, 8], [-0.05, 0, 0.1, 8], [3.8, -4.05, 7.8, 0.1], [0.95, 4.05, 1.9, 0.1], [5.35, 4.05, 4.5, 0.1], [6.15, 1.5, 2.9, 0.08], [4.7, 3.55, 0.08, 0.9]]) put(u, z, w, 0.9, d, P.wall);
    put(3.5, -4.0, 4.2, 0.8, 0.14, '#a9d0ee', 0.2);
    put(6.35, -1.2, 2.3, 0.5, 2.1, P.linen); put(7.5, -1.2, 0.16, 1.1, 2.6, '#3f6b6f'); put(5.7, -1.2, 0.7, 0.53, 2.12, P.throw); for (const dz of [-0.5, 0.5]) put(7.1, -1.2 + dz, 0.45, 0.62, 0.8, P.linen);
    for (const dz of [-1.5, 1.5]) put(7.28, -1.2 + dz, 0.5, 0.5, 0.5, P.oak);
    put(0.42, -2.1, 0.55, 0.76, 2, P.oak); put(0.1, -2.1, 0.08, 0.8, 1.7, P.black, 0.9); { const [x, z] = at(3.1, -2.7); cyl(root, 0.42 * k, 0.6 * k, P.marble, x, 0.3 * k, z); }
    put(4.05, -2.7, 0.6, 0.6, 0.6, P.velvet); put(1.35, 3.5, 0.3, 0.8, 0.5, '#d9583b'); put(7.32, 2.6, 0.5, 0.8, 1.3, P.marble); put(6.15, 2.8, 2.8, 0.02, 2.4, P.tile, 0.01);
    for (const [id, q] of Object.entries(s.data?.pieces || {})) {
      const [x, z] = at(q.u, q.z), g = group(root, x, 0, z); g.rotation.y = q.ry; const on = id === s.data.on;
      if (id === 'chair') { box(g, 0.7 * k, 0.5 * k, 0.65 * k, P.velvet, 0, 0.25 * k, 0); box(g, 0.7 * k, 0.6 * k, 0.15 * k, P.velvet, 0, 0.7 * k, -0.27 * k); }
      if (id === 'lamp') { cyl(g, 0.03 * k, 1.5 * k, P.brass, 0, 0.75 * k, 0); cyl(g, 0.17 * k, 0.4 * k, P.shade, 0, 1.6 * k, 0, 'y', 16, 0.3 * k); }
      if (id === 'wardrobe') { box(g, 0.62 * k, 2.1 * k, 1.5 * k, P.oak, 0, 1.05 * k, 0); box(g, 0.03 * k, 1.9 * k, 0.03 * k, P.oakDark, 0.32 * k, 1.05 * k, 0); }
      if (on) { const r = ring(g, 0.55 * k, 0.012, '#ffd43b', 0, 0.02, 0, { rx: Math.PI / 2 }); r.material = mat('#ffd43b', true); if (id === 'wardrobe') r.scale.setScalar(1.7); }
    }
    return { fit: 1.75, y: 0 };
  },
  // The card reader beside the hidden door.
  waydoor(root, s, fx) {
    box(root, 1.6, 1.5, 0.06, P.panel, 0, 0, -0.06); for (const x of [-0.4, 0.4]) box(root, 0.66, 1.2, 0.03, P.oakDark, x, 0, -0.03);
    const h = group(root, -0.45, -0.05, 0.05); cyl(h, 0.07, 0.04, P.brass, 0, 0, 0, 'z', 22); box(h, 0.32, 0.05, 0.05, P.brass, 0.13, 0, 0.05); tapAll(h, () => { fx.sound(s.open ? 'door' : 'bump'); fx.tween(h.rotation, 'z', s.open ? -0.7 : -0.12, 120, true); });
    box(root, 0.42, 0.66, 0.1, P.black, 0.4, 0.05, 0.04); box(root, 0.36, 0.3, 0.02, '#2f353b', 0.4, 0.18, 0.1);
    for (let i = 0; i < 3; i++) ring(root, 0.05 + i * 0.035, 0.007, P.steel, 0.4, 0.13, 0.112, { arc: Math.PI / 2, rz: Math.PI / 4 }); box(root, 0.1, 0.07, 0.01, P.steel, 0.4, 0.1, 0.112);
    box(root, 0.3, 0.02, 0.03, '#0b0c0e', 0.4, -0.06, 0.1); const led = new Mesh(geo('dbled', () => new SphereGeometry(0.018, 10, 8)), mat(s.open ? '#4be07f' : '#ff4a3a', true)); led.position.set(0.4, -0.19, 0.1); root.add(led);
    return { fit: 1.15, y: 0 };
  },
  // The bathroom's towel rail; the recorder's towels move over it with its time.
  towels(root, s, fx) {
    box(root, 2.0, 1.4, 0.04, P.tile, 0, 0, -0.1).userData.backdrop = true;
    for (let i = 1; i < 8; i++) box(root, 0.008, 1.4, 0.006, P.tileDark, -1 + i * 0.25, 0, -0.077); for (let i = 1; i < 6; i++) box(root, 2.0, 0.008, 0.006, P.tileDark, 0, -0.7 + i * 0.235, -0.077);
    cyl(root, 0.02, 1.9, P.brass, 0, 0.5, 0, 'x', 12); for (const x of [-0.9, 0.9]) { cyl(root, 0.05, 0.03, P.brass, x, 0.5, -0.07, 'z', 16); cyl(root, 0.018, 0.08, P.brass, x, 0.5, -0.03, 'z', 10); }
    const X = (i) => (i - 1) * 0.56, open = s.open ? s.data?.at : -1;
    for (let i = 0; i < 3; i++) { const g = group(root, X(i), 0.06, 0); if (i === open) { box(g, 0.44, 0.3, 0.05, P.white, 0, 0.32, 0.02); const f = box(g, 0.44, 0.5, 0.03, P.white, 0.02, -0.06, 0.12, { rx: 0.5 }); f.userData.tap = () => fx.sound('cloth'); } else { box(g, 0.44, 0.88, 0.05, P.white, 0, 0, 0.02); box(g, 0.44, 0.04, 0.054, P.throw, 0, -0.3, 0.02); box(g, 0.44, 0.012, 0.054, P.throw, 0, -0.25, 0.02); } tapAll(g, () => { fx.sound('cloth'); fx.tween(g.rotation, 'x', -0.12, 150, true); }); }
    if (s.data?.towels && !s.open) {
      const gs = [0, 1, 2].map(() => { const m = new Mesh(geo('dbtw', () => new PlaneGeometry(0.42, 0.84)), GHOST); root.add(m); return m; });
      const card = box(root, 0.16, 0.1, 0.01, P.gold, 0, 0, 0.2);
      const tick = () => { const w = towelsAt(s.data.towels, live.t); w.towels.forEach((q, i) => gs[i].position.set(X(q.at), 0.06 - Math.max(0, -q.out) * 0.35, 0.14 + Math.max(0, q.out) * 0.3 + (q.out < 0 ? 0.05 : 0))); card.visible = w.cardIn > 0; card.position.set(gs[w.card].position.x, 0.1 + w.cardIn * 0.65, 0.17); };
      tick(); fx.ticks.push(tick);
    }
    return { fit: 1.45, y: 0.05 };
  },
  // The thief's board: photos of me on cork, a red thread, and one of my empty room.
  photos(root, s, fx) {
    box(root, 2.5, 1.5, 0.05, P.cork, 0, 0, -0.03); for (const y of [-0.77, 0.77]) box(root, 2.6, 0.06, 0.08, P.oakDark, 0, y, 0); for (const x of [-1.27, 1.27]) box(root, 0.06, 1.6, 0.08, P.oakDark, x, 0, 0);
    const at = [[-0.9, 0.36, 0.06], [-0.3, 0.4, -0.05], [0.34, 0.36, 0.04], [0.92, 0.38, -0.06], [-0.82, -0.36, -0.04], [0.86, -0.36, 0.05]];
    at.forEach(([x, y, rz], i) => { const g = group(root, x, y, 0.01); g.rotation.z = rz; box(g, 0.5, 0.54, 0.012, P.white); const img = live.faces[i % Math.max(1, live.faces.length)]; sign(fx, g, 0.44, 0.42, (c, w, h) => { c.fillStyle = '#9aa7ad'; c.fillRect(0, 0, w, h); if (img) c.drawImage(img, 0, 0, w, h); }, 0, 0.035, 0.01); ball(g, 0.026, P.red, 0, 0.24, 0.025); tapAll(g, () => { fx.sound('cloth'); fx.tween(g.rotation, 'z', rz + 0.16, 160, true); }); });
    for (const [a, b] of [[0, 1], [1, 2], [2, 3], [0, 4], [3, 5]]) { const p = at[a], q = at[b], dx = q[0] - p[0], dy = q[1] - p[1]; box(root, Math.hypot(dx, dy), 0.01, 0.01, P.red, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + 0.24, 0.05, { rz: Math.atan2(dy, dx) }); }
    if (!s.open) { const g = group(root, 0.02, -0.38, 0.02); box(g, 0.74, 0.56, 0.012, P.white); sign(fx, g, 0.68, 0.46, (c, w, h) => { if (live.room) c.drawImage(live.room, 0, 0, w, h); else { c.fillStyle = '#4b5a60'; c.fillRect(0, 0, w, h); } }, 0, 0.02, 0.01); ball(g, 0.026, P.gold, 0, 0.26, 0.025); }
    else box(root, 0.7, 0.52, 0.004, '#b8956c', 0.02, -0.38, 0);
    return { fit: 1.75, y: 0 };
  },
  // Under the bed in 1109.
  bed2(root, s, fx) {
    box(root, 2.2, 0.03, 1.4, '#3d5257', 0, -0.5, 0.2); box(root, 2.2, 0.24, 0.9, P.linen, 0, 0.34, -0.15); box(root, 2.2, 0.14, 0.9, P.oakDark, 0, 0.12, -0.15); for (const x of [-0.95, 0.95]) box(root, 0.1, 0.56, 0.1, P.oakDark, x, -0.22, 0.22);
    const f = group(root, 0, 0.44, 0.31); for (let i = 0; i < 12; i++) box(f, 0.182, 0.6, 0.02, i % 2 ? P.throw : '#386a70', -1.0 + i * 0.182, -0.3, (i % 2) * 0.012); f.rotation.x = s.open ? -1.5 : 0;
    ball(root, 0.05, '#8d8d8d', 0.6, -0.46, 0.0, [1.4, 0.4, 1]); box(root, 0.2, 0.05, 0.28, P.linenShade, -0.55, -0.46, 0.05, { ry: 0.5 });
    if (s.open) turtle(root, 0.05, -0.46, 0.1, 0.6);
    tapAll(f, () => { fx.sound('cloth'); fx.tween(f.rotation, 'x', f.rotation.x < -0.5 ? 0 : -1.2, 260); });
    return { fit: 1.45, y: -0.05 };
  },
  // The toilet's tank in 1109's bathroom.
  bath2(root, s, fx) {
    box(root, 1.7, 1.7, 0.04, P.tile, 0, 0, -0.42).userData.backdrop = true; for (let i = 1; i < 6; i++) { box(root, 0.008, 1.7, 0.006, P.tileDark, -0.85 + i * 0.28, 0, -0.397); box(root, 1.7, 0.008, 0.006, P.tileDark, 0, -0.85 + i * 0.28, -0.397); }
    box(root, 0.9, 0.04, 0.34, P.white, 0, -0.12, -0.2); for (const z of [-0.36, -0.04]) box(root, 0.9, 0.55, 0.04, P.white, 0, 0.15, z); for (const x of [-0.43, 0.43]) box(root, 0.04, 0.55, 0.34, P.white, x, 0.15, -0.2);
    box(root, 0.82, 0.02, 0.28, '#8fc6d4', 0, 0.24, -0.2); cyl(root, 0.035, 0.42, P.steel, 0.24, 0.14, -0.2); ball(root, 0.09, '#d9803b', -0.24, 0.28, -0.2);
    cyl(root, 0.34, 0.3, P.white, 0, -0.42, 0.24, 'y', 26, 0.22); cyl(root, 0.36, 0.05, P.linen, 0, -0.25, 0.24, 'y', 28);
    const lid = group(root, 0, 0.45, -0.2); box(lid, 0.98, 0.07, 0.42, P.white); cyl(lid, 0.045, 0.02, P.steel, 0, 0.045, 0); if (s.open) { lid.position.set(0.5, 0.3, 0.12); lid.rotation.z = -1.1; }
    if (s.open) turtle(root, -0.02, 0.24, -0.2, 0.5);
    tapAll(lid, () => { fx.sound('bump'); if (!s.open) fx.tween(lid.position, 'y', 0.6, 200, true); });
    return { fit: 1.5, y: 0 };
  },
  // The room door from inside: the peephole, the chain, and the corridor's light through the gap.
  mydoor(root, s, fx) {
    const g = group(root); box(g, 1.2, 1.7, 0.07, P.oak); for (const y of [-0.42, 0.42]) box(g, 0.85, 0.6, 0.02, P.oakDark, 0, y, 0.04);
    cyl(g, 0.045, 0.03, P.brass, 0, 0.76, 0.045, 'z', 20); cyl(g, 0.026, 0.034, '#26344a', 0, 0.76, 0.048, 'z', 16); box(g, 0.06, 0.24, 0.02, P.brass, 0.5, -0.02, 0.045); const h = box(g, 0.24, 0.04, 0.05, P.brass, 0.41, 0.02, 0.09);
    box(root, 0.12, 1.8, 0.14, P.panel, 0.72, 0, 0); for (let i = 0; i < 8; i++) ring(root, 0.026, 0.007, P.brass, 0.48 + i * 0.033, 0.34 - Math.sin(i / 7 * Math.PI) * 0.09, 0.1, { rx: i % 2 ? 0 : Math.PI / 2 });
    if (s.data?.guard) { g.position.x = -0.05; g.rotation.y = 0.12; const m = new Mesh(geo('dbgap', () => new PlaneGeometry(0.05, 1.68)), mat('#ffe9a8', true)); m.position.set(0.61, 0, 0.0); root.add(m); }
    tapAll(g, () => { fx.sound('bump'); fx.tween(h.rotation, 'z', -0.35, 110, true); });
    return { fit: 1.5, y: 0 };
  },
  // The wig on its foam head: my hair.
  wig(root, s, fx) {
    box(root, 1.3, 0.06, 0.9, P.oak, 0, -0.62, 0); cyl(root, 0.24, 0.04, P.black, 0, -0.57, 0); cyl(root, 0.1, 0.3, '#f4f4f0', 0, -0.42, 0, 'y', 20, 0.15);
    const g = group(root, 0, 0, 0); ball(g, 0.36, '#f4f4f0', 0, 0, 0, [0.92, 1.12, 1]); ball(g, 0.05, '#f4f4f0', 0, -0.06, 0.36, [0.8, 1.2, 0.8]); for (const x of [-1, 1]) box(g, 0.1, 0.012, 0.01, '#c9c9c2', x * 0.13, 0.04, 0.335);
    const hair = s.data?.hair || '#3a2a22'; const cap = new Mesh(geo('dbcap', () => new SphereGeometry(0.41, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52)), mat(hair)); cap.position.set(0, 0.06, -0.03); cap.rotation.x = -0.35; g.add(cap); for (let i = 0; i < 9; i++) { const a = Math.PI * (0.95 + i / 8 * 1.1); ball(g, 0.12, hair, Math.cos(a) * 0.36, -0.1 - (i % 2) * 0.05, Math.sin(a) * 0.3 - 0.04, [0.8, 1.9, 0.8]); }
    for (let i = 0; i < 4; i++) cyl(g, 0.006, 0.12, P.steel, -0.12 + i * 0.08, 0.42, 0.02 + (i % 2) * 0.05); box(root, 0.3, 0.02, 0.05, P.black, 0.42, -0.58, 0.25, { ry: 0.5 });
    tapAll(g, () => { fx.sound('cloth'); fx.tween(g.rotation, 'y', g.rotation.y + 0.5, 260); });
    return { fit: 1.35, y: -0.05 };
  },
  // The stand in the lobby: a dented cushion, and the turtle back on it at the end.
  stand(root, s, fx) {
    box(root, 1.1, 0.7, 1.1, P.panel, 0, -0.6, 0); box(root, 1.2, 0.07, 1.2, P.brass, 0, -0.24, 0); box(root, 0.86, 0.16, 0.86, '#8c1f35', 0, -0.12, 0); for (const x of [-1, 1]) for (const z of [-1, 1]) ball(root, 0.05, P.gold, x * 0.43, -0.12, z * 0.43);
    if (s.open) turtle(root, 0, -0.03, 0, 0.8); else cyl(root, 0.24, 0.01, '#5f1224', 0, -0.036, 0, 'y', 24);
    sign(fx, root, 0.62, 0.16, (c, w, h) => { c.fillStyle = P.brass; c.fillRect(0, 0, w, h); text(c, h * 0.5, '#3a2a14'); c.fillText('GOLDEN TURTLE', w / 2, h / 2); }, 0, -0.45, 0.555);
    for (const [x, z] of [[-0.55, -0.55], [0.55, -0.55]]) { const m = new Mesh(geo('dbglass', () => new PlaneGeometry(1.1, 0.7)), GLASS); m.position.set(x < 0 ? 0 : 0.55, 0.15, x < 0 ? z : 0); m.rotation.y = x < 0 ? 0 : Math.PI / 2; root.add(m); }
    return { fit: 1.45, y: -0.15 };
  },
};
// The golden turtle: a patterned shell, four feet, a head held up.
export function turtle(parent, x, y, z, k = 1) {
  const g = group(parent, x, y, z); g.scale.setScalar(k);
  ball(g, 0.3, P.gold, 0, 0.12, 0, [1, 0.62, 1.15]); cyl(g, 0.33, 0.045, P.goldDark, 0, 0.09, 0, 'y', 28);
  for (let i = 0; i < 7; i++) { const a = i / 6 * Math.PI * 2, r = i === 6 ? 0 : 0.165; ring(g, i === 6 ? 0.075 : 0.06, 0.009, P.goldDark, Math.cos(a) * r, i === 6 ? 0.305 : 0.265, Math.sin(a) * r * 1.15, { rx: Math.PI / 2 + (i === 6 ? 0 : Math.sin(a) * 0.5), ry: i === 6 ? 0 : Math.cos(a) * 0.5 }); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) ball(g, 0.09, P.gold, sx * 0.25, 0.045, sz * 0.24, [1, 0.6, 1.2]);
  ball(g, 0.11, P.gold, 0, 0.2, 0.42, [0.9, 0.95, 1.1]); cyl(g, 0.06, 0.16, P.gold, 0, 0.14, 0.34, 'z', 12); for (const sx of [-1, 1]) ball(g, 0.017, P.ink, sx * 0.065, 0.235, 0.49); ball(g, 0.04, P.gold, 0, 0.09, -0.38, [0.6, 0.5, 1.6]);
  return g;
}
DOUBLE_MODELS.chair = DOUBLE_MODELS.lamp = DOUBLE_MODELS.wardrobe = DOUBLE_MODELS.room;
DOUBLE_MODELS.plant2 = DOUBLE_MODELS.plant;
DOUBLE_MODELS.bar2 = DOUBLE_MODELS.minibar;
