// Twelve ways a shop dresses its door for Christmas (Yozi 2026-12-22: "every
// shop has the same decoration; make 12 kinds, and some may have none").
// Which shop wears which: core/xmas-streets.js pickStyles. Each is one
// merged geometry with its colours in the vertices, built round a door of
// the given size: x along the wall, z out from it, feet at y 0. The clubs' decorations (game/xmas-clubs.js) use the same pieces.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const RED = '#d8303a', DEEP = '#b8232c', GREEN = '#2c6b3c', GOLD = '#e8b83a', WHITE = '#f6f3ec', ICE = '#cfe8f7', BROWN = '#9a6236', SKIN = '#f0c8a0', BLACK = '#2a2a2e';

export const paint = (geo, color) => {
  const g = geo.index ? geo.toNonIndexed() : geo, c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g;
};
export const box = (c, w, h, d, x, y, z, rz = 0) => paint(new THREE.BoxGeometry(w, h, d).rotateZ(rz).translate(x, y, z), c);
export const ball = (c, r, x, y, z, fine = 1) => paint(new THREE.IcosahedronGeometry(r, fine).translate(x, y, z), c);
export const bead = (c, r, x, y, z) => paint(new THREE.OctahedronGeometry(r).translate(x, y, z), c);
export const cone = (c, r, h, x, y, z, n = 8) => paint(new THREE.ConeGeometry(r, h, n).translate(x, y, z), c);
export const tube = (c, r1, r2, h, x, y, z, n = 8) => paint(new THREE.CylinderGeometry(r1, r2, h, n).translate(x, y, z), c);
export const move = (list, x, y, z, turn = 0) => list.map((g) => g.rotateY(turn).translate(x, y, z));

// ---------- on the door (back at z 0, middle at 0, 0) ----------
export function wreath(leaf, berries, bow) {
  const out = [paint(new THREE.TorusGeometry(0.3, 0.09, 5, 12).translate(0, 0, 0.09), leaf)];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.5;
    out.push(bead(berries[i % berries.length], 0.045, Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.18));
  }
  return [...out, ...ribbon(bow, 1).map((g) => g.translate(0, -0.3, 0.1))];
}
export function ribbon(c, k) {
  const out = [ball(c, 0.06 * k, 0, 0, 0.09, 0)];
  for (const s of [-1, 1]) {
    out.push(paint(new THREE.ConeGeometry(0.1 * k, 0.2 * k, 4).rotateZ(s * Math.PI / 2).translate(s * 0.1 * k, 0, 0.09), c));
    out.push(box(c, 0.06 * k, 0.24 * k, 0.02, s * 0.07 * k, -0.14 * k, 0.07, s * 0.35));
  }
  return out;
}
export function snowflake(c, r) {
  const out = [];
  for (let i = 0; i < 3; i++) out.push(box(c, r * 2, 0.06, 0.04, 0, 0, 0.05, (i * Math.PI) / 3));
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    for (const s of [-1, 1]) out.push(box(c, r * 0.4, 0.045, 0.04, Math.cos(a + s * 0.24) * r * 0.76, Math.sin(a + s * 0.24) * r * 0.76, 0.05, a + s * 0.8));
  }
  return out;
}
function bells() {
  const out = ribbon(RED, 1.3);
  for (const s of [-1, 1]) {
    out.push(paint(new THREE.CylinderGeometry(0.06, 0.16, 0.26, 8).rotateZ(s * 0.35).translate(s * 0.16, -0.28, 0.14), GOLD));
    out.push(bead('#a87a1c', 0.045, s * 0.22, -0.43, 0.14));
  }
  return out;
}
// Along the top of the door, from -w to w: a green garland that hangs in swags.
export function garland(w, trims) {
  const out = [], n = Math.max(8, Math.round(w * 8));
  for (let i = 0; i <= n; i++) {
    const k = i / n, x = (k * 2 - 1) * w, y = -0.2 * Math.abs(Math.sin(k * Math.PI * 2));
    out.push(ball(GREEN, 0.115, x, y, 0.12, 0));
    if (i % 2) out.push(bead(trims[(i >> 1) % trims.length], 0.055, x, y - 0.05, 0.23));
  }
  return out;
}

// ---------- on the pavement beside it ----------
export function tree(leaf, balls, pot) {
  const out = [tube(pot, 0.2, 0.15, 0.28, 0, 0.14, 0)];
  for (const [r, h, y] of [[0.42, 0.6, 0.55], [0.32, 0.5, 0.88], [0.2, 0.42, 1.2]]) out.push(cone(leaf, r, h, 0, y, 0));
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, k = i / 9, r = 0.36 - k * 0.25;
    out.push(bead(balls[i % balls.length], 0.055, Math.cos(a) * r, 0.42 + k * 0.8, Math.sin(a) * r));
  }
  return [...out, bead('#ffd24a', 0.1, 0, 1.47, 0)];
}
export function gifts(cols) {
  const out = [];
  for (const [w, h, x, y, z, turn, i] of [[0.5, 0.36, 0, 0, 0, 0.2, 0], [0.34, 0.28, 0.42, 0, 0.12, -0.4, 1], [0.3, 0.24, -0.03, 0.36, 0, 0.6, 2]]) {
    const [c, r] = cols[i];
    out.push(...move([box(c, w, h, w, 0, h / 2, 0), box(r, w * 0.18, h + 0.02, w + 0.02, 0, h / 2 + 0.005, 0), box(r, w + 0.02, h + 0.02, w * 0.18, 0, h / 2 + 0.005, 0)], x, y, z, turn));
  }
  return out;
}
export function snowman() {
  const out = [ball(WHITE, 0.34, 0, 0.3, 0), ball(WHITE, 0.25, 0, 0.78, 0), ball(WHITE, 0.18, 0, 1.12, 0)];
  out.push(tube(RED, 0.19, 0.2, 0.09, 0, 0.98, 0), box(RED, 0.08, 0.26, 0.04, 0.1, 0.84, 0.22, 0.15)); // scarf
  out.push(tube(BLACK, 0.24, 0.24, 0.03, 0, 1.26, 0), tube(BLACK, 0.15, 0.15, 0.22, 0, 1.38, 0), tube(RED, 0.155, 0.155, 0.05, 0, 1.3, 0));
  out.push(paint(new THREE.ConeGeometry(0.035, 0.2, 5).rotateX(Math.PI / 2).translate(0, 1.11, 0.26), '#f08a2c'));
  for (const s of [-1, 1]) out.push(bead(BLACK, 0.025, s * 0.07, 1.18, 0.165), box(BROWN, 0.36, 0.03, 0.03, s * 0.38, 0.88, 0, s * 0.5));
  for (const y of [0.68, 0.84]) out.push(bead(BLACK, 0.028, 0, y, 0.25));
  return out;
}
// Candy cane: the stick and its hook, striped piece by piece.
export function cane() {
  const out = [], pts = [];
  for (let i = 0; i <= 7; i++) pts.push([0, i * 0.15]);
  for (let i = 1; i <= 6; i++) { const a = (i / 6) * Math.PI * 0.95; pts.push([0.17 - Math.cos(a) * 0.17, 1.05 + Math.sin(a) * 0.17]); }
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], len = Math.hypot(bx - ax, by - ay) + 0.02;
    out.push(paint(new THREE.CylinderGeometry(0.065, 0.065, len, 6, 1, true).rotateZ(-Math.atan2(bx - ax, by - ay)).translate((ax + bx) / 2, (ay + by) / 2, 0), i % 2 ? RED : WHITE));
  }
  return [...out, ...ribbon(GREEN, 1).map((g) => g.translate(0, 0.72, 0))];
}
export function nutcracker() {
  const out = [tube(GREEN, 0.24, 0.26, 0.1, 0, 0.05, 0), tube(RED, 0.17, 0.19, 0.46, 0, 0.79, 0), tube(GOLD, 0.2, 0.2, 0.06, 0, 0.6, 0)];
  for (const s of [-1, 1]) {
    out.push(tube(BLACK, 0.075, 0.08, 0.24, s * 0.09, 0.22, 0), tube(WHITE, 0.075, 0.075, 0.24, s * 0.09, 0.46, 0));
    out.push(tube(RED, 0.055, 0.055, 0.42, s * 0.25, 0.78, 0), ball(GOLD, 0.08, s * 0.24, 1.0, 0, 0), ball(SKIN, 0.055, s * 0.25, 0.55, 0, 0));
    out.push(bead(BLACK, 0.025, s * 0.06, 1.2, 0.145));
  }
  for (const y of [0.72, 0.86]) out.push(bead(GOLD, 0.03, 0, y, 0.185));
  return [...out, tube(SKIN, 0.15, 0.15, 0.26, 0, 1.15, 0), box(WHITE, 0.17, 0.13, 0.05, 0, 1.06, 0.14), tube(BLACK, 0.17, 0.15, 0.3, 0, 1.42, 0), bead(GOLD, 0.06, 0, 1.42, 0.16)];
}
export function reindeer() {
  const out = [paint(new THREE.CylinderGeometry(0.17, 0.2, 0.66, 8).rotateX(Math.PI / 2).translate(0, 0.66, 0), BROWN)];
  for (const s of [-1, 1]) for (const z of [-0.22, 0.24]) out.push(tube('#7c4c28', 0.045, 0.04, 0.5, s * 0.11, 0.25, z, 6));
  out.push(paint(new THREE.CylinderGeometry(0.09, 0.12, 0.42, 7).rotateX(0.45).translate(0, 0.94, 0.34), BROWN));
  out.push(paint(new THREE.CylinderGeometry(0.075, 0.12, 0.32, 7).rotateX(Math.PI / 2).translate(0, 1.16, 0.52), BROWN), ball(RED, 0.06, 0, 1.18, 0.7), ball(WHITE, 0.07, 0, 0.78, -0.35, 0));
  out.push(paint(new THREE.TorusGeometry(0.13, 0.035, 5, 10).rotateX(Math.PI / 2 + 0.45).translate(0, 0.9, 0.32), RED), bead(GOLD, 0.05, 0, 0.84, 0.46));
  for (const s of [-1, 1]) {
    out.push(bead(BLACK, 0.025, s * 0.1, 1.22, 0.56), box('#6e4a2c', 0.035, 0.36, 0.035, s * 0.14, 1.4, 0.4, -s * 0.4), box('#6e4a2c', 0.03, 0.18, 0.03, s * 0.25, 1.46, 0.4, -s * 1.1), box('#6e4a2c', 0.03, 0.15, 0.03, s * 0.12, 1.5, 0.4, s * 0.3));
  }
  return out;
}
function lantern() {
  const out = [box(BLACK, 0.36, 0.06, 0.36, 0, 0.03, 0), box(BLACK, 0.36, 0.05, 0.36, 0, 0.66, 0), cone(BLACK, 0.28, 0.2, 0, 0.78, 0, 4), box('#ffd98a', 0.24, 0.5, 0.24, 0, 0.36, 0), tube(WHITE, 0.16, 0.16, 0.02, 0, 0.07, 0)];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) out.push(box(BLACK, 0.035, 0.6, 0.035, sx * 0.15, 0.35, sz * 0.15));
  return [...out, ...ribbon(RED, 1).map((g) => g.translate(0, 0.66, 0.12))];
}
export function poinsettia() {
  const out = [tube(GOLD, 0.24, 0.17, 0.34, 0, 0.17, 0)];
  for (const [x, y, z] of [[0, 0.66, 0.02], [0.2, 0.54, 0.08], [-0.2, 0.54, 0.08], [0.02, 0.5, 0.22], [0.1, 0.52, -0.18], [-0.12, 0.52, -0.16]]) {
    out.push(cone(GREEN, 0.2, 0.14, x, y - 0.1, z, 6));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      out.push(paint(new THREE.ConeGeometry(0.06, 0.18, 4).scale(1, 1, 0.4).rotateX(Math.PI / 2.6).translate(0, 0.01, 0.1).rotateY(a).translate(x, y, z), i % 2 ? RED : '#e8474f'));
    }
    out.push(bead('#ffd84a', 0.035, x, y + 0.05, z));
  }
  return out;
}
export function gingerbread() {
  const c = '#b8743c', out = [ball(c, 0.2, 0, 1.0, 0), box(c, 0.32, 0.42, 0.14, 0, 0.62, 0), box(WHITE, 0.05, 0.05, 0.02, 0, 0.93, 0.19)];
  for (const s of [-1, 1]) {
    out.push(box(c, 0.32, 0.14, 0.13, s * 0.25, 0.72, 0, s * 0.35), box(WHITE, 0.03, 0.15, 0.14, s * 0.35, 0.755, 0.01, s * 0.35));
    out.push(box(c, 0.15, 0.42, 0.13, s * 0.11, 0.24, 0, s * 0.15), box(WHITE, 0.16, 0.03, 0.14, s * 0.13, 0.12, 0.01, s * 0.15));
    out.push(bead(BLACK, 0.03, s * 0.07, 1.05, 0.18));
  }
  for (const [y, b] of [[0.56, GREEN], [0.7, RED]]) out.push(bead(b, 0.04, 0, y, 0.08));
  return [...out, ...ribbon(RED, 1).map((g) => g.translate(0, 0.83, 0.05))];
}
function sock(c) {
  return [box(c, 0.16, 0.3, 0.09, 0, -0.15, 0.1), box(c, 0.26, 0.13, 0.09, 0.05, -0.33, 0.1), box(WHITE, 0.2, 0.09, 0.11, 0, 0, 0.1)];
}

const CLASSIC = [[RED, '#f4e3b0'], ['#2f7a48', WHITE], [GOLD, RED]];
const PASTEL = [['#f2a7b8', WHITE], ['#9fd3e6', WHITE], [WHITE, '#f2a7b8']];

// The twelve. d: { half (door half width), top (its height), out (how far
// its face stands off the wall), side (1 or -1: which side the bigger thing
// stands) }. bulbs: the frame's lights: 'place' (the street's own colours),
// a list of colours, or null for none.
const beside = (d, more = 0) => d.half + 0.5 + more;
export const STYLES = [
  { id: 'classic', bulbs: 'place', make: (d) => [...move(wreath(GREEN, [RED, GOLD], RED), 0, 1.8, d.out), ...move(tree('#256238', [RED, GOLD, WHITE], DEEP), d.side * beside(d), 0, 0.5)] },
  { id: 'snowman', bulbs: [WHITE, ICE], make: (d) => [...move(snowflake(WHITE, 0.32), 0, 1.75, d.out), ...move(snowman(), d.side * beside(d, 0.1), 0, 0.55, -d.side * 0.25)] },
  { id: 'canes', bulbs: null, make: (d) => [...[-1, 1].flatMap((s) => [0, 0.42].flatMap((o) => move(cane(), s * beside(d, o - 0.05), 0, 0.35 + o * 0.3, s < 0 ? Math.PI : 0))), ...move(ribbon(RED, 2.2), 0, 1.85, d.out - 0.02)] },
  { id: 'nutcrackers', bulbs: ['#ffe6a0'], make: (d) => [...[-1, 1].flatMap((s) => move(nutcracker(), s * beside(d), 0, 0.42)), ...move(wreath(GREEN, [GOLD], GOLD), 0, 1.8, d.out)] },
  { id: 'gold', bulbs: ['#ffd27a', '#fff3cf'], make: (d) => [...move(wreath(GOLD, [WHITE, '#fff0c0'], WHITE), 0, 1.8, d.out), ...move(tree('#eef1ee', [GOLD, '#fff0c0'], GOLD), d.side * beside(d), 0, 0.5)] },
  { id: 'reindeer', bulbs: null, make: (d) => [...move(reindeer(), d.side * beside(d, 0.2), 0, 0.6, -d.side * 0.5), ...move(garland(d.half, [RED, GOLD]), 0, d.top, d.out - 0.05)] },
  { id: 'presents', bulbs: null, make: (d) => [...move(gifts(CLASSIC), d.side * beside(d, 0.25), 0, 0.42), ...move(gifts([CLASSIC[2], CLASSIC[0], CLASSIC[1]]), -d.side * beside(d, 0.15), 0, 0.42, Math.PI), ...move(ribbon(GOLD, 2.2), 0, 1.85, d.out - 0.02)] },
  { id: 'lanterns', bulbs: null, make: (d) => [...[-1, 1].flatMap((s) => move(lantern(), s * beside(d, -0.1), 0, 0.42)), ...move(garland(d.half, [GOLD, WHITE]), 0, d.top, d.out - 0.05)] },
  { id: 'poinsettias', bulbs: ['#ffe6a0'], make: (d) => [...[-1, 1].flatMap((s) => move(poinsettia(), s * beside(d), 0, 0.42)), ...move(bells(), 0, 1.95, d.out)] },
  { id: 'ice', bulbs: [ICE, '#9cc8ff', WHITE], make: (d) => [...Array.from({ length: Math.round(d.half * 9) + 1 }, (_, i, a = Math.round(d.half * 9)) => paint(new THREE.ConeGeometry(0.06, 0.2 + ((i * 7) % 5) * 0.07, 5).rotateX(Math.PI).translate((i / a) * d.half * 2 - d.half, d.top - 0.1 - ((i * 7) % 5) * 0.035, d.out + 0.08), i % 2 ? ICE : WHITE)), ...move(snowflake('#9fd3e6', 0.3), 0, 1.6, d.out), ...move(tree('#dfeef5', ['#7fb8e0', WHITE], '#7fa8c8'), d.side * beside(d), 0, 0.5)] },
  { id: 'stockings', bulbs: null, make: (d) => [...move(garland(d.half, [GOLD]), 0, d.top + 0.05, d.out - 0.05), ...[-0.72, -0.24, 0.24, 0.72].flatMap((k, i) => move(sock([RED, GREEN, WHITE, RED][i] === WHITE ? '#e8b83a' : [RED, GREEN, WHITE, RED][i]), k * d.half, d.top - 0.24, d.out)), ...move(gifts(PASTEL), d.side * beside(d, 0.2), 0, 0.42)] },
  { id: 'gingerbread', bulbs: ['#ff5a5a', '#5ae07a', '#ffd84a'], make: (d) => [...[-1, 1].flatMap((s) => move(gingerbread(), s * beside(d, 0.05), 0, 0.4, -s * 0.2)), ...move(wreath('#f2f2ee', [RED, GREEN], RED), 0, 1.8, d.out)] },
];

// A door's whole dressing as one geometry in door space (dispose after use).
export function doorGeometry(style, d) {
  const list = STYLES[style].make(d), g = mergeGeometries(list);
  for (const one of list) one.dispose();
  return g;
}
