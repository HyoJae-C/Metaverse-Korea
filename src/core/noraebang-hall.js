// The two noraebang (노래방). Star Coin Noraebang (layout 'coin', Seongsu): a
// lobby with the clerk, then a corridor with six small glass rooms, each its
// own colour, some with people already singing in them. Mic Drop (layout
// 'party', Sinchon): one big room with a stage, a wall of screens, a sofa
// round a table with tambourines and drinks, and a mirror ball.
//
// The screens show drawScreen(): the words filling with colour as they are
// sung, the way every noraebang machine does.
//
// Loaded with the room builder (core/interior.js), not in the first download.
import * as THREE from 'three';
import { Batch } from './cathedral-hall.js';

export const ROOM_NORAEBANG = { w: 13, d: 15.5, h: 3.4 };
export const ROOM_NORAEBANG_PARTY = { w: 12, d: 11, h: 3.8 };
export const BOOTHS = [
  { side: -1, z: 0.6, c: '#ff4f9a', wall: '#7a2a63', people: 2 },
  { side: 1, z: 0.6, c: '#38d6ff', wall: '#1f4f86' },
  { side: -1, z: -2.9, c: '#ffc83d', wall: '#85501f' },
  { side: 1, z: -2.9, c: '#a56bff', wall: '#4b2f8f', people: 1 },
  { side: -1, z: -6.0, c: '#4fe08a', wall: '#1d6650', people: 1 },
  { side: 1, z: -6.0, c: '#ff7a4d', wall: '#8a3430', people: 2 },
];
// People of different looks, so a room is not full of twins.
const CAST = [
  { hairStyle: 'comma', dye: 'black', skin: 'warm' },
  { hairStyle: 'long', dye: 'black', skin: 'fair' },
  { hairStyle: 'curly', dye: 'black', skin: 'deep' },
  { hairStyle: 'bob', dye: 'ash', skin: 'light' },
];
const HALF = 1.7, X0 = 1.6; // half a booth's length along the corridor; where its glass stands

const canvasTex = (w, h, draw) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
const FONT = 'Pretendard, "Noto Sans KR", "Noto Sans CJK KR", system-ui, sans-serif';

// One screen: { hue, title, lines: [now, next], k: how much of the first line is
// sung (0..1), score, idle }.
export function drawScreen(g, w, h, s) {
  const bg = g.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, `hsl(${s.hue} 80% 22%)`); bg.addColorStop(0.55, `hsl(${s.hue + 40} 75% 40%)`); bg.addColorStop(1, `hsl(${s.hue + 80} 80% 26%)`);
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  // A night skyline with the river under it.
  g.fillStyle = 'rgba(10,8,30,0.6)';
  for (let i = 0; i < 22; i++) { const bw = w / 22, bh = h * (0.12 + 0.2 * Math.abs(Math.sin(i * 2.3))); g.fillRect(i * bw, h * 0.62 - bh, bw - 2, bh); }
  g.fillStyle = 'rgba(255,230,150,0.75)';
  for (let i = 0; i < 90; i++) g.fillRect((i * 53) % w, h * 0.42 + ((i * 29) % (h * 0.19)), 3, 4);
  g.fillStyle = 'rgba(10,8,30,0.45)'; g.fillRect(0, h * 0.62, w, h * 0.38);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const line = (text, y, size, k) => {
    g.font = `900 ${size}px ${FONT}`;
    const tw = Math.min(g.measureText(text).width, w * 0.92), x0 = (w - tw) / 2;
    g.lineWidth = size * 0.2; g.strokeStyle = '#15102a'; g.strokeText(text, w / 2, y, w * 0.92);
    g.fillStyle = '#fff'; g.fillText(text, w / 2, y, w * 0.92);
    if (k > 0) { g.save(); g.beginPath(); g.rect(0, y - size, x0 + tw * k, size * 2); g.clip(); g.strokeStyle = '#fff'; g.strokeText(text, w / 2, y, w * 0.92); g.fillStyle = '#ff2f86'; g.fillText(text, w / 2, y, w * 0.92); g.restore(); }
  };
  if (s.score) {
    line('점수', h * 0.24, h * 0.13, 0);
    g.font = `900 ${h * 0.5}px ${FONT}`; g.lineWidth = h * 0.05; g.strokeStyle = '#fff'; g.strokeText(s.score, w / 2, h * 0.6); g.fillStyle = '#ff2f86'; g.fillText(s.score, w / 2, h * 0.6);
  } else if (s.idle) {
    line('노래를 골라 주세요', h * 0.42, h * 0.13, 0);
    line('PICK A SONG', h * 0.62, h * 0.08, 0);
  } else {
    g.textAlign = 'left'; g.font = `800 ${h * 0.065}px ${FONT}`; g.fillStyle = '#fff'; g.fillText('♪ ' + s.title, w * 0.035, h * 0.08);
    g.textAlign = 'center';
    line(s.lines[0], h * 0.68, h * 0.125, s.k);
    line(s.lines[1], h * 0.87, h * 0.125, 0);
  }
}
const SHOWS = [
  { hue: 320, title: '불을 켜 · MOREIZ', lines: ['불을 켜, 불을 켜', '이 도시가 깨어나'], k: 0.55 },
  { hue: 200, idle: true },
  { hue: 30, idle: true },
  { hue: 255, title: '불을 켜 · MOREIZ', lines: ['우리의 이름으로', '다시 타올라'], k: 0.7 },
  { hue: 140, score: '97' },
  { hue: 350, title: '불을 켜 · MOREIZ', lines: ['네가 있는 곳이', '무대야'], k: 0.4 },
];

export function buildNoraebang(store, ROOM, EXIT) {
  const { w, d, h } = ROOM, party = store.layout === 'party';
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#140d24');
  const colliders = [], seats = [], visitors = [], spins = [];
  const block = (x, z, sx, sz) => colliders.push({ p: [[x - sx / 2, z - sz / 2], [x + sx / 2, z - sz / 2], [x + sx / 2, z + sz / 2], [x - sx / 2, z + sz / 2]] });
  const b = new Batch();
  const screens = []; // (each booth's screen, in BOOTHS' order: a song draws its words on its map)
  const plane = (pw, ph, tex, x, y, z, ry, o = {}) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ map: tex, ...o }));
    m.position.set(x, y, z); m.rotation.y = ry; scene.add(m);
    return m;
  };
  const screen = (pw, ph, s, x, y, z, ry) => plane(pw, ph, canvasTex(960, Math.round(960 * ph / pw), (g, cw, ch) => drawScreen(g, cw, ch, s)), x, y, z, ry);
  const glowText = (text, color, pw, ph, x, y, z, ry, size = 0.62) => plane(pw, ph, canvasTex(1024, Math.round(1024 * ph / pw), (g, cw, ch) => {
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${ch * size}px ${FONT}`;
    g.shadowColor = color; g.shadowBlur = ch * 0.16; g.strokeStyle = color; g.lineWidth = ch * 0.07; g.lineJoin = 'round';
    g.strokeText(text, cw / 2, ch / 2, cw * 0.92); g.shadowBlur = 0; g.fillStyle = '#fff'; g.fillText(text, cw / 2, ch / 2, cw * 0.92);
  }), x, y, z, ry, { transparent: true, depthWrite: false });
  const wall = (pw, c, x, z, ry, ph = h) => b.add(new THREE.PlaneGeometry(pw, ph), c, x, ph / 2, z, { ry });
  const cyl = (r, hh, c, x, y, z, o) => b.add(new THREE.CylinderGeometry(r, r, hh, 14), c, x, y, z, o);
  // A wireless mic lying down, its cover the booth's colour; a tambourine.
  const mic = (x, y, z, ry, c) => { b.add(new THREE.CylinderGeometry(0.035, 0.025, 0.26, 10).rotateX(Math.PI / 2), '#26232e', x, y, z, { ry }); b.add(new THREE.SphereGeometry(0.062, 12, 8), c, x + Math.sin(ry) * 0.17, y + 0.02, z + Math.cos(ry) * 0.17); };
  const tambourine = (x, y, z, c) => {
    b.add(new THREE.TorusGeometry(0.17, 0.035, 8, 20).rotateX(Math.PI / 2), c, x, y + 0.035, z);
    for (let i = 0; i < 6; i++) cyl(0.04, 0.08, '#ffe9a8', x + Math.cos(i * 1.047) * 0.17, y + 0.035, z + Math.sin(i * 1.047) * 0.17);
  };
  const can = (x, y, z, c) => { cyl(0.05, 0.17, c, x, y + 0.085, z); cyl(0.045, 0.01, '#dfe3e8', x, y + 0.175, z); };

  scene.add(new THREE.HemisphereLight(0xffe9ff, 0x7a5aa0, 2.2), new THREE.AmbientLight(0xffd9f2, 0.45));
  // The clerk's counter, with mic covers, a coin changer and a fridge beside it.
  let clerk;
  const lobby = (cx, cz) => {
    b.box(2.6, 0.62, 0.7, cx, 0.31, cz, '#3a2768'); b.box(2.7, 0.06, 0.8, cx, 0.65, cz, '#efe6ff'); b.box(2.6, 0.06, 0.03, cx, 0.12, cz + 0.36, store.colors.sign, { basic: true });
    block(cx, cz, 2.7, 0.8);
    b.box(0.5, 0.16, 0.34, cx - 0.8, 0.76, cz, '#ffffff'); for (let i = 0; i < 6; i++) b.add(new THREE.SphereGeometry(0.06, 10, 8), ['#ff4f9a', '#38d6ff', '#ffc83d'][i % 3], cx - 0.96 + (i % 3) * 0.16, 0.86, cz - 0.07 + (i > 2 ? 0.14 : 0));
    clerk = { x: cx + 0.2, z: cz - 0.8, ry: 0 };
  };

  if (!party) {
    // ---- Star: the lobby and six glass rooms --------------------------------------
    b.add(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), '#3a2866', 0, 0, 0);
    for (let z = -d / 2 + 0.5, i = 0; z < d / 2; z += 1, i++) for (let x = -6; x <= 6; x++) if (z > 2.4 || Math.abs(x) < 2) if ((i + x) & 1) b.box(1, 0.012, 1, x, 0.004, z, '#5c42a0');
    for (const s of [-1, 1]) b.box(0.05, 0.03, 10, s * (X0 - 0.08), 0.02, -2.7, s < 0 ? '#ff4f9a' : '#38d6ff', { basic: true });
    wall(w, '#382460', 0, -d / 2, 0); wall(d, '#382460', -w / 2, 0, Math.PI / 2); wall(d, '#382460', w / 2, 0, -Math.PI / 2); wall(w, '#382460', 0, d / 2, Math.PI);
    // The end of the corridor: a neon star over the name.
    const star = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.3 : 0.7, a = Math.PI / 2 + i * Math.PI / 5; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    b.add(new THREE.ShapeGeometry(star), '#ffd84a', 0, 1.35, -d / 2 + 0.06, { basic: true });
    glowText('STAR', '#ff4f9a', 2.6, 0.9, 0, 2.55, -d / 2 + 0.07, 0);
    BOOTHS.forEach((o, i) => {
      const { side, z, c } = o, face = side < 0 ? Math.PI / 2 : -Math.PI / 2; // (face: the way the screen looks, to the corridor)
      const outer = side * w / 2, len = w / 2 - X0, mid = side * (X0 + len / 2), H = 2.6;
      // Padded walls, seen only from inside, so none ever hides you.
      b.add(new THREE.PlaneGeometry(HALF * 2, H), o.wall, outer - side * 0.02, H / 2, z, { ry: face });
      wall(len, o.wall, mid, z - HALF + 0.05, 0, H); wall(len, o.wall, mid, z + HALF - 0.05, Math.PI, H);
      for (let k = 0; k < 5; k++) { const x = side * (X0 + 0.5 + k * (len - 1) / 4); b.box(0.72, 0.62, 0.05, x, 0.95, z - HALF + 0.08, c); }
      b.box(len, 0.05, 0.05, mid, 1.45, z - HALF + 0.08, c, { basic: true }); b.box(0.05, 0.05, HALF * 2 - 0.1, outer - side * 0.05, 2.45, z, c, { basic: true });
      b.add(new THREE.PlaneGeometry(len - 0.05, HALF * 2 - 0.1).rotateX(-Math.PI / 2), o.wall, mid, 0.012, z);
      block(mid, z - HALF, len, 0.12); block(mid, z + HALF, len, 0.12);
      // The screen, its machine and speakers.
      b.box(0.08, 1.36, 2.3, outer - side * 0.07, 1.62, z, '#0e0b16');
      screens[i] = screen(2.16, 1.22, SHOWS[i], outer - side * 0.12, 1.62, z, face);
      b.box(0.5, 0.62, 1.7, outer - side * 0.28, 0.31, z, '#17131f'); b.box(0.02, 0.2, 0.9, outer - side * 0.54, 0.4, z, c, { basic: true });
      block(outer - side * 0.28, z, 0.55, 1.8);
      for (const e of [-1, 1]) { b.box(0.34, 0.5, 0.32, outer - side * 0.2, 2.1, z + e * 1.38, '#17131f'); b.add(new THREE.CircleGeometry(0.11, 14), '#5a5468', outer - side * 0.38, 2.05, z + e * 1.38, { ry: face }); }
      // The bench down one wall, a slim table with the mics on the other.
      const bx = side * (X0 + 2.1);
      b.box(3, 0.32, 0.6, bx, 0.16, z - HALF + 0.42, '#1f1830'); b.box(3, 0.1, 0.62, bx, 0.36, z - HALF + 0.42, c);
      block(bx, z - HALF + 0.42, 3, 0.6);
      for (const k of [-0.8, 0.8]) seats.push({ x: bx + k, z: z - HALF + 0.46, ry: 0, stand: [bx + k, z - 0.2] });
      b.box(1.3, 0.05, 0.4, bx, 0.62, z + HALF - 0.32, '#efe6ff'); b.box(0.08, 0.6, 0.08, bx, 0.3, z + HALF - 0.32, '#17131f');
      block(bx, z + HALF - 0.32, 1.3, 0.4);
      mic(bx - 0.4, 0.69, z + HALF - 0.34, 1.2, c); mic(bx - 0.1, 0.69, z + HALF - 0.26, 1.2, '#ffffff'); tambourine(bx + 0.4, 0.65, z + HALF - 0.32, c);
      // The glass, with the doorway on the corridor's near end, framed in light.
      const gx = side * X0, gl = HALF * 2 - 1.35, gz = z - HALF + gl / 2 + 0.05;
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(gl, 2.3), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false }));
      glass.position.set(gx, 1.15, gz); glass.rotation.y = Math.PI / 2; scene.add(glass);
      block(gx, gz, 0.1, gl);
      for (const e of [z - HALF + 0.04, z + HALF - 1.28, z + HALF - 0.04]) b.box(0.08, 2.35, 0.08, gx, 1.17, e, c, { basic: true });
      b.box(0.08, 0.08, HALF * 2, gx, 2.36, z, c, { basic: true });
      glowText(String(i + 1), c, 0.46, 0.46, gx - side * 0.07, 2.08, z + HALF - 1.65, face, 0.8);
      const sx = outer - side * 2.15;
      if (o.people) { visitors.push({ x: sx, z: z + 0.25, ry: -face, act: 'kpop' }); block(sx, z + 0.25, 0.5, 0.5); }
      if (o.people > 1) { visitors.push({ x: sx - side * 1.1, z: z + 0.35, ry: -face, act: 'cheer' }); block(sx - side * 1.1, z + 0.35, 0.5, 0.5); }
    });
    lobby(4.1, 4.2);
    // A drinks fridge and a changer by the left wall.
    b.box(0.8, 1.9, 1.5, -w / 2 + 0.45, 0.95, 4.2, '#efe6ff'); b.box(0.02, 1.5, 1.3, -w / 2 + 0.87, 1.05, 4.2, '#bfeaff', { basic: true });
    for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) b.add(new THREE.CylinderGeometry(0.06, 0.06, 0.24, 10), ['#ff4f9a', '#ffc83d', '#4fe08a', '#ff7a4d'][(r + k) % 4], -w / 2 + 0.9, 0.5 + r * 0.36, 3.7 + k * 0.2);
    block(-w / 2 + 0.45, 4.2, 0.85, 1.55);
    b.box(0.6, 1.5, 0.8, -w / 2 + 0.35, 0.75, 5.7, '#ffc83d'); b.box(0.02, 0.4, 0.5, -w / 2 + 0.67, 1.15, 5.7, '#2a1c48'); block(-w / 2 + 0.35, 5.7, 0.65, 0.85);
    glowText('₩ → 🪙', '#ffc83d', 0.8, 0.3, -w / 2 + 0.69, 1.7, 5.7, Math.PI / 2);
    // Which rooms are free.
    plane(2.2, 1.24, canvasTex(660, 372, (g) => {
      g.fillStyle = '#120c20'; g.fillRect(0, 0, 660, 372); g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#fff'; g.font = `900 42px ${FONT}`; g.fillText('빈방 안내 · ROOMS', 330, 44);
      BOOTHS.forEach((o, i) => { const x = 40 + (i % 3) * 200, y = 90 + (i / 3 | 0) * 136; g.fillStyle = o.people ? '#3c3452' : o.c; g.beginPath(); g.roundRect(x, y, 180, 118, 18); g.fill(); g.fillStyle = o.people ? '#a79fbd' : '#14101f'; g.font = `900 54px ${FONT}`; g.fillText(i + 1, x + 90, y + 42); g.font = `800 26px ${FONT}`; g.fillText(o.people ? '노래 중' : '빈방', x + 90, y + 92); });
    }), 4.1, 1.95, 2.45, 0);
    const p1 = new THREE.PointLight(0xffc8ea, 26, 16); p1.position.set(0, 3, 5);
    const p2 = new THREE.PointLight(0xb8a0ff, 14, 14); p2.position.set(0, 3, -3.5);
    scene.add(p1, p2);
  } else {
    // ---- Mic Drop: the party room ------------------------------------------------------
    b.add(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), '#241737', 0, 0, 0);
    for (let x = -w / 2 + 0.75, i = 0; x < w / 2; x += 1.5, i++) for (let z = -d / 2 + 0.75, k = 0; z < d / 2; z += 1.5, k++) if ((i + k) % 2) b.box(1.5, 0.01, 1.5, x, 0.003, z, '#33204e');
    const back = -d / 2;
    wall(w, '#4a1c58', 0, back, 0); wall(d, '#4a1c58', -w / 2, 0, Math.PI / 2); wall(d, '#4a1c58', w / 2, 0, -Math.PI / 2); wall(w, '#4a1c58', 0, d / 2, Math.PI);
    // Quilted panels, pink and violet, with a line of light above and below.
    for (const s of [-1, 1]) {
      for (let k = 0; k < 7; k++) for (const [y, o] of [[0.75, 0], [1.6, 1]]) b.box(0.08, 0.76, 1.38, s * (w / 2 - 0.05), y, back + 1.1 + k * 1.46, (k + o) % 2 ? '#c42f7f' : '#7a3bc4');
      for (const [y, c] of [[2.12, '#ff5fb0'], [0.28, '#4fd8ff']]) b.box(0.05, 0.05, d - 0.2, s * (w / 2 - 0.1), y, 0, c, { basic: true });
    }
    // The stage, its lit edge, the three screens and big speakers.
    b.box(7.4, 0.2, 2.1, 0, 0.1, back + 1.05, '#1b1328'); b.box(7.4, 0.06, 0.05, 0, 0.19, back + 2.12, '#ff5fb0', { basic: true });
    for (let k = 0; k < 9; k++) b.box(0.6, 0.02, 0.6, -2.8 + k * 0.7, 0.205, back + 1.2 + (k % 2) * 0.5 - 0.25, ['#ff5fb0', '#ffd24a', '#4fd8ff'][k % 3], { basic: true });
    b.box(4.3, 2.44, 0.1, 0, 2.0, back + 0.08, '#0d0a14'); screen(4.12, 2.3, SHOWS[0], 0, 2.0, back + 0.15, 0);
    for (const s of [-1, 1]) {
      b.box(1.9, 1.14, 0.1, s * 3.35, 2.65, back + 0.08, '#0d0a14'); screen(1.8, 1.02, SHOWS[s < 0 ? 3 : 5], s * 3.35, 2.65, back + 0.15, 0);
      b.box(0.8, 1.5, 0.6, s * 4.5, 0.75, back + 0.5, '#17131f'); for (const [y, r] of [[0.45, 0.26], [1.05, 0.18]]) { b.add(new THREE.CircleGeometry(r, 18), '#5a5468', s * 4.5, y, back + 0.81); b.add(new THREE.CircleGeometry(r * 0.4, 14), '#ff5fb0', s * 4.5, y, back + 0.815, { basic: true }); }
      block(s * 4.5, back + 0.5, 0.9, 0.7);
      cyl(0.022, 1.0, '#c9c4d8', s * 0.8, 0.7, back + 1.75); cyl(0.17, 0.03, '#17131f', s * 0.8, 0.22, back + 1.75); b.add(new THREE.SphereGeometry(0.08, 12, 10), s < 0 ? '#ff5fb0' : '#4fd8ff', s * 0.8, 1.26, back + 1.75);
    }
    block(0, back + 0.3, 7.4, 0.5);
    // The sofa: two sides and nothing behind, so you walk straight in to the table.
    for (const s of [-1, 1]) {
      const x = s * 2.75, z = 0.2;
      b.box(0.8, 0.3, 4.2, x, 0.15, z, '#2a1238'); b.box(0.84, 0.12, 4.2, x, 0.36, z, '#e8408f'); b.box(0.26, 0.55, 4.2, x + s * 0.42, 0.62, z, '#c42f7f');
      block(x + s * 0.1, z, 1, 4.2);
      [[-1.4, 1], [0, 0], [1.4, s < 0 ? 1 : 0]].forEach(([dz, npc]) => { if (npc) (visitors.sit ||= []).push({ x: x - s * 0.05, z: z + dz, ry: -s * Math.PI / 2, sit: true }); else seats.push({ x: x - s * 0.05, z: z + dz, ry: -s * Math.PI / 2, stand: [s * 1.6, z + dz] }); });
      for (const dz of [-0.7, 0.75]) b.box(0.16, 0.34, 0.36, x + s * 0.2, 0.58, z + dz, dz < 0 ? '#ffd24a' : '#4fd8ff');
    }
    b.box(1.5, 0.07, 2.9, 0, 0.5, 0.2, '#f4ecff'); b.box(1.1, 0.46, 2.4, 0, 0.24, 0.2, '#2a1238'); b.box(1.52, 0.03, 2.92, 0, 0.45, 0.2, '#ff5fb0', { basic: true });
    block(0, 0.2, 1.5, 2.9);
    tambourine(-0.45, 0.54, -0.8, '#ff5fb0'); tambourine(0.42, 0.54, 1.2, '#ffd24a'); mic(0.3, 0.6, -0.7, 0.5, '#4fd8ff'); mic(-0.1, 0.6, 1.25, 2, '#ff5fb0');
    for (const [x, z, c] of [[-0.5, 0.1, '#ff4d4d'], [0.5, 0.35, '#4fe08a'], [-0.42, 0.75, '#ffc83d'], [0.52, -0.3, '#38a8ff']]) can(x, 0.535, z, c);
    b.box(0.5, 0.05, 0.36, 0, 0.56, 0.25, '#c9883f'); for (let k = 0; k < 12; k++) b.add(new THREE.TorusGeometry(0.05, 0.02, 6, 10, 4), '#ffb95a', -0.17 + (k % 4) * 0.11, 0.61 + (k % 3) * 0.02, 0.15 + (k / 4 | 0) * 0.1, { ry: k });
    b.box(0.34, 0.06, 0.5, 0.05, 0.565, -0.3, '#2c55c9', { ry: 0.3 }); // the song book
    // The mirror ball, and its light over the walls and floor.
    const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 3), new THREE.MeshPhongMaterial({ color: '#e6e0ff', flatShading: true, shininess: 90, specular: '#ffffff', emissive: '#4a3a78' }));
    ball.position.set(0, 3.1, -0.6); ball.userData.live = true; scene.add(ball); cyl(0.015, 0.4, '#c9c4d8', 0, 3.6, -0.6); spins.push(ball);
    const N = 90, dots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.1, 10), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }), N);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(), col = new THREE.Color();
    const place = (t) => {
      for (let i = 0; i < N; i++) {
        const a = i * 2.39996 + t * 0.25, y = 1 - 1.55 * (i + 0.5) / N; // a direction out of the ball
        const r = Math.sqrt(1 - y * y), dx = Math.cos(a) * r, dy = y - 0.5, dz = Math.sin(a) * r;
        const kx = (w / 2 - 0.16) / Math.abs(dx), kz = ((dz < 0 ? d / 2 - 0.6 : d / 2 + 0.6) - 0.05) / Math.abs(dz), ky = dy < 0 ? 3.07 / -dy : 99, k = Math.min(kx, ky, kz);
        v.set(dx * k, 3.1 + dy * k, -0.6 + dz * k);
        e.set(k === ky ? -Math.PI / 2 : 0, k === kx ? (dx > 0 ? -Math.PI / 2 : Math.PI / 2) : k === kz && dz > 0 ? Math.PI : 0, 0);
        dots.setMatrixAt(i, m.compose(v, q.setFromEuler(e), one.setScalar(v.y > h - 0.1 ? 0 : 0.7 + (i % 5) * 0.22)));
      }
      dots.instanceMatrix.needsUpdate = true;
    };
    for (let i = 0; i < N; i++) dots.setColorAt(i, col.set(['#ff8fd0', '#8fe8ff', '#ffe08a', '#c8a8ff'][i % 4]));
    place(0); dots.frustumCulled = false; scene.add(dots); spins.place = place;
    glowText('MIC DROP', '#ff4fa8', 2.6, 0.62, -w / 2 + 0.12, 2.75, 1.6, Math.PI / 2); glowText('마이크드롭', '#4fd8ff', 2.6, 0.62, w / 2 - 0.12, 2.75, 1.6, -Math.PI / 2);
    visitors.sit.push({ x: -0.8, y: 0.2, z: back + 1.35, ry: 0, act: 'kpop' }); block(-0.8, back + 1.35, 0.5, 0.5);
    lobby(4, 3.9);
    const p1 = new THREE.PointLight(0xff9ad8, 22, 14); p1.position.set(-1, 3.2, -2.6);
    const p2 = new THREE.PointLight(0x9fd8ff, 14, 14); p2.position.set(1.5, 3, 2.4);
    scene.add(p1, p2);
  }
  b.box(2, 0.02, 1, EXIT.x, 0.012, d / 2 - 0.9, store.colors.sign);
  b.flush(scene);
  [...visitors, ...(visitors.sit || [])].forEach((v, i) => { v.look = CAST[i % CAST.length]; });
  let t = 0;
  return {
    scene, products: [], colliders, turntable: null, room: ROOM, exit: EXIT, seats, clerk, screens,
    animate: (dt) => { t += dt; for (const o of spins) o.rotation.y = t * 0.6; spins.place?.(t); },
    stations: { visitors, patrons: visitors.sit, karaoke: party ? [{ x: 0.8, z: -d / 2 + 2.5 }] : BOOTHS.filter((o) => !o.people).map((o) => ({ x: o.side * (w / 2 - 2.1), z: o.z })) },
  };
}
