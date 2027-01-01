// The cute look (Yozi 2026-12-29: the people are round and cartoon,
// the walls real brick and concrete; could the buildings be cute 3D too?).
// core/cute-switch.js turns it on or off.
//
// Three parts, so that the whole city can wear it and a phone still draws it:
// 1. the walls' textures painted again (chunky rounded windows, plain bright
//    walls with a hint of what they are made of). No triangle more: far
//    buildings are cute by this alone;
// 2. rounded corners and a soft fat edge round the roof, a few triangles each,
//    their normals bent so that one cut reads as round;
// 3. near you only (game/fine-detail.js): the same windows' frames standing out
//    of the wall, and the signs' letters thick. They lie exactly over the
//    painted ones, so nothing jumps when they come.
import * as THREE from 'three';
import { cuteOn, SWEET } from './cute-switch.js';
import { PLAIN, BRICK, CONCRETE, GLASS, TILE, RIBBON, METAL, STONE, ZINC, STUCCO, MIRROR } from './wall-kinds.js';
import { MODERN, FINS, FLATS, STAIR, GRID, BLANK, ARCH, DENSE } from './type-layers.js';
import { LOBBY, SHOPFRONT, SHUTTER, HOUSE, SIDE, WINDOWS, BASEMENT } from './ground-floors.js';

export const CUTE = cuteOn();
export { SWEET };

// ── Colours ──────────────────────────────────────────────────────────────
const _c = new THREE.Color(), _h = {};
const CREAMS = [0xfbd793, 0xf6b08c, 0xa9d9bd, 0xa5cfee, 0xfdeac4, 0xf2c48f, 0xc9dc9a, 0xf3b5ad];
// Each neighbourhood has its own (core/building-moods.js), or a street of any two looked alike.
const MOOD = {
  factory: [0xf1dcc2, 0xb9cbd6, 0xe8b394, 0x9fc4c0, 0xf0cf92], digital: [0xb4d3ee, 0xe4eef6, 0x9fb8e0, 0xcfe3dc, 0xf3efe6], office: [0xe6dccb, 0xb9cfe0, 0xcbd8c6, 0xf4ecdf, 0xd9b99c],
  clinic: [0xffffff, 0xc4e6e0, 0xf6d7d0, 0xe3e9f4, 0xf4ead9], exam: [0xf6e0b4, 0xb7d6ea, 0xf2b99a, 0xf7efe0, 0xc6dba8], student: [0xf3a79a, 0x8fd3c2, 0xf6ce7c, 0xa2c8f0, 0xf8efe0],
  cafe: [0xe9a184, 0xf7e6cf, 0xb4cf9e, 0xa9d3cf, 0xf3d6a0], villa: [0xf6e9d6, 0xefc3ae, 0xcfdcb4, 0xdcd5ea, 0xe6c59c], brick: [0xdd8a6c, 0xe8b08a, 0xf3e3cb, 0xc9785e], flats: [0xfdf6ea, 0xb9dcf0, 0xf5cfc0, 0xc8e4c4, 0xe6dcf0],
  market: [0xa5d8bd, 0xf5d98e, 0xa4cce6, 0xf1ad94, 0xf3ead6], oldtown: [0xcfc0a4, 0xa6bcbc, 0xe0a987, 0xbfcaa6, 0xe6d6b4], tourist: [0xfbeedc, 0xf5bfa8, 0xbfdce8, 0xcfe4bf, 0xf3d3a2], calm: [0xf1e2c4, 0xdcb592, 0xc4cba6, 0xf6eedf],
};
// A wall's own colour made clearer: greys and creams take one of the neighbourhood's, dark ones go up to a colour one can see.
export function cuteTint(hex, pick = 0, mood = '') {
  _c.setHex(hex).getHSL(_h, THREE.SRGBColorSpace);
  if (_h.s < 0.16 || (_h.l > 0.86 && _h.s < 0.5) || (_h.h > 0.08 && _h.h < 0.18 && _h.l > 0.62)) { // (the last: yellow was half of a street)
    if (_h.l < 0.5) return [0x5f7fae, 0x5a9a8e, 0xb0705a, 0x7a78b0][pick % 4]; // (charcoal: a deep clear colour instead)
    const list = MOOD[mood] || CREAMS;
    return list[(pick * 7 + (pick >> 3)) % list.length];
  }
  return _c.setHSL(_h.h, Math.min(0.78, _h.s * 1.25 + 0.12), Math.min(0.78, Math.max(0.6, _h.l + 0.05)), THREE.SRGBColorSpace).getHex(THREE.SRGBColorSpace);
}

// ── The windows: what is painted, what lights up, and what stands out near you ──
// x, y, w, h in 128 units of a layer (a bay and a storey are 64), frame and all.
const WHITE = '#fffaf0', INK = '#4a4f66', WOOD = '#a8673f', MINT = '#5fa08f', NAVY = '#46618f', RED = '#b9573f', T = SWEET ? 4 : 3.1; // T: how thick a frame is
const each = (f) => [0, 1, 2, 3].flatMap((i) => f((i % 2) * 64, (i >> 1) * 64, i));
const W = (x, y, w, h, o = {}) => ({ x, y, w, h, f: WHITE, r: 6, bars: 1, ...o });
const LAYER = {
  [PLAIN]: each((x, y) => [W(x + 17, y + 16, 30, 32)]),
  [BRICK]: each((x, y) => [W(x + 14, y + 11, 36, 39, { r: 17, foot: 4, across: 1 })]), // round-headed
  [CONCRETE]: each((x, y) => [W(x + 12, y + 13, 40, 36, { r: 9 })]),
  [GLASS]: each((x, y) => [W(x + 5, y + 8, 25, 44, { bars: 0, r: 7 }), W(x + 34, y + 8, 25, 44, { bars: 0, r: 7 })]),
  [TILE]: each((x, y) => [W(x + 10, y + 16, 44, 32, { r: 7, f: MINT })]),
  [RIBBON]: [0, 64].flatMap((y) => [W(4, y + 14, 120, 35, { bars: 5, r: 15 })]),
  [METAL]: each((x, y) => [W(x + 19, y + 18, 26, 26, { r: 13, f: INK, across: 1 })]), // portholes
  [STONE]: each((x, y) => [W(x + 17, y + 11, 30, 40, { r: 8, f: WOOD, across: 1 })]),
  [ZINC]: each((x, y) => [W(x + 9, y + 11, 46, 40, { r: 10, f: NAVY })]),
  [STUCCO]: each((x, y) => [W(x + 17, y + 11, 30, 36, { r: 15, foot: 4, box: 1 })]), // a flower box under it
  [MIRROR]: each((x, y) => [W(x + 6, y + 7, 52, 46, { r: 12, bars: 1 })]),
  11: each((x, y) => [W(x + 9, y + 12, 21, 38, { r: 10, foot: 4, bars: 0 }), W(x + 34, y + 12, 21, 38, { r: 10, foot: 4, bars: 0 })]),
  12: each((x, y) => [W(x + 7, y + 19, 50, 27, { r: 13, f: INK, bars: 2 })]),
  13: each((x, y) => [W(x + 18, y + 17, 28, 29, { r: 7, f: NAVY, across: 1 })]),
  14: each((x, y) => [W(x + 10, y + 13, 44, 36, { r: 6, f: INK, bars: 2, across: 1 })]),
  15: each((x, y) => [W(x + 8, y + 15, 48, 34, { r: 8, f: WOOD, bars: 2 })]),
  16: each((x, y) => [W(x + 10, y + 11, 20, 40, { r: 10, bars: 0 }), W(x + 34, y + 11, 20, 40, { r: 10, bars: 0 })]),
  17: each((x, y) => [W(x + 9, y + 17, 46, 30, { r: 8, box: 1 })]),
  [MODERN]: [W(6, 10, 78, 40, { r: 11 }), W(92, 10, 28, 40, { r: 13, bars: 0 }), W(8, 75, 28, 39, { r: 13, bars: 0 }), W(44, 75, 78, 39, { r: 11 })],
  [FINS]: each((x, y) => [W(x + 6, y + 8, 14, 44, { bars: 0, r: 7 }), W(x + 25, y + 8, 14, 44, { bars: 0, r: 7 }), W(x + 44, y + 8, 14, 44, { bars: 0, r: 7 })]),
  [FLATS]: each((x, y) => [W(x + 7, y + 10, 50, 26, { r: 7, bars: 2, box: 2 })]),
  [STAIR]: each((x, y) => [W(x + 19, y + 24, 26, 26, { r: 13, f: RED, across: 1 })]),
  [GRID]: each((x, y) => [W(x + 7, y + 8, 50, 44, { r: 10, bars: 1 })]),
  [BLANK]: [],
  [ARCH]: each((x, y) => [W(x + 20, y + 8, 24, 44, { r: 12, foot: 3, bars: 0, stained: 1 })]),
  [DENSE]: [0, 64].flatMap((y) => [0, 1, 2, 3].map((i) => W(i * 32 + 5, y + 14, 22, 28, { r: 7, bars: 0 }))),
};
// A ground floor's (128 × 64). door: a leaf down to the pavement, higher than a person at 40% of real (0.68 m; 64 units are 0.825 m).
const SHOW = { f: INK, r: 8 };
const GROUND = {
  [LOBBY]: [W(4, 16, 56, 38, { ...SHOW, bars: 2 }), W(76, 9, 42, 55, { door: 2, r: 16, foot: 0 })],
  [SHOPFRONT]: [W(5, 17, 54, 37, SHOW), W(75, 9, 42, 55, { door: 2, r: 16, foot: 0, f: WOOD })],
  [SHUTTER]: [W(77, 9, 34, 55, { door: 1, r: 10, foot: 0, solid: '#5fa08f' })],
  [HOUSE]: [W(14, 18, 36, 30, { r: 9, box: 1 }), W(78, 9, 34, 55, { door: 1, r: 16, foot: 0, solid: '#c9674b' })],
  [SIDE]: [W(20, 18, 24, 22, { r: 11 }), W(84, 18, 24, 22, { r: 11 })],
  [WINDOWS]: [W(5, 17, 54, 37, SHOW), W(69, 17, 54, 37, SHOW)],
  [BASEMENT]: [W(13, 13, 38, 28, { r: 9 }), W(79, 7, 34, 51, { door: 1, r: 16, foot: 0, solid: '#4f86b8' })],
};
const STREAKS = new Set([GLASS, RIBBON, MIRROR, FINS, GRID, DENSE, ARCH]); // (an office has no curtains)
if (SWEET) for (const set of [LAYER, GROUND]) for (const l in set) set[l] = set[l].map((q) => { // bigger and rounder (a narrow one stays clear of the next)
  if (q.door || q.w > 100) return { ...q, r: q.r * 1.15 };
  const e = Math.max(0, Math.min(q.w < 26 ? 1.2 : 3.5, (60 - q.w) / 2, (q.x % 64) - 5)), d = Math.max(0, Math.min(3, (54 - q.h) / 2));
  return { ...q, x: q.x - e, y: q.y - d, w: q.w + 2 * e, h: q.h + 2 * d, r: Math.max(q.r, 8) * 1.3, soft: set === LAYER && !STREAKS.has(+l) };
});
// How wide the windows of a layer are, in 64ths of a bay (core/facades.js FACADE_WIN).
export const CUTE_WIN = [30, 38, 40, 0, 44, 0, 26, 30, 46, 32, 0, 48, 50, 28, 44, 48, 46, 46];
// The kinds with many small windows: painted only, no frame stands out.
export const FLAT_ONLY = new Set([FINS, DENSE]);
export const windowsOf = (layer, ground) => (ground ? GROUND[ground] : LAYER[layer]) || [];

// ── Painting: P { g, m } the colour and the tint mask, both 128 units wide ──
const round = (g, x, y, w, h, r, foot = r) => { r = Math.min(r, w / 2, h / 2); foot = Math.min(foot, w / 2, h / 2); g.beginPath(); g.roundRect(x, y, w, h, [r, r, foot, foot]); };
function shape(P, colour, x, y, w, h, r, foot, tinted) {
  for (const [g, c] of [[P.g, colour], [P.m, tinted ? '#fff' : '#000']]) { g.fillStyle = c; round(g, x, y, w, h, r, foot); g.fill(); }
}
function heart(P, colour, x, y, s, tinted) {
  for (const [g, c] of [[P.g, colour], [P.m, tinted ? '#fff' : '#000']]) { g.fillStyle = c; g.beginPath(); g.moveTo(x, y + s * 0.9); g.bezierCurveTo(x - s * 1.7, y - s * 0.3, x - s * 0.7, y - s * 1.3, x, y - s * 0.35); g.bezierCurveTo(x + s * 0.7, y - s * 1.3, x + s * 1.7, y - s * 0.3, x, y + s * 0.9); g.fill(); }
}
function paintWindow(P, q) {
  const { x, y, w, h, f, r, foot = r } = q, t = T, g = P.g;
  const low = q.door ? 0 : t;
  shape(P, 'rgba(70,50,60,0.22)', x - 1, y + 1.4, w + 2, h + 1.6, r, foot, 1); // (its soft shadow on the wall)
  shape(P, f, x, y, w, h, r, foot, 0);
  const ix = x + t, iy = y + t, iw = w - 2 * t, ih = h - t - low, ir = Math.max(2, r - t), ifoot = Math.max(0, foot - t);
  if (q.solid) {
    shape(P, q.solid, ix, iy, iw, ih, ir, ifoot, 0);
    if (SWEET > 1) { heart(P, '#fff6ea', ix + iw / 2, iy + 13, 6.5); shape(P, '#ffe08a', ix + iw - 6, iy + ih * 0.54, 4, 4, 2, 2, 0); return; }
    shape(P, '#a9e0f2', ix + iw / 2 - 5.5, iy + 6, 11, 11, 5.5, 5.5, 0); shape(P, '#ffffff', ix + iw / 2 - 3.6, iy + 7.6, 4, 4, 2, 2, 0);
    shape(P, '#ffe08a', ix + iw - 5.5, iy + ih * 0.54, 3.4, 3.4, 1.7, 1.7, 0);
    return;
  }
  shape(P, '#7fc9e6', ix, iy, iw, ih, ir, ifoot, 0);
  g.save(); round(g, ix, iy, iw, ih, ir, ifoot); g.clip();
  const sky = g.createLinearGradient(0, iy, 0, iy + ih); sky.addColorStop(0, '#6bbbe0'); sky.addColorStop(1, '#b4e6f3'); g.fillStyle = sky; g.fillRect(ix, iy, iw, ih);
  if (q.stained) ['#f2a65a', '#e8776f', '#8bc48a', '#f3cf6b'].forEach((c, i) => { g.fillStyle = c; g.fillRect(ix, iy + (ih * i) / 4, iw, ih / 4 + 0.2); });
  if (q.soft && iw > 17) { // curtains, tied to the sides
    const c = ['#ffc2c7', '#fff6ea', '#ffe9b8', '#fff6ea'][Math.round(x + y * 3 + w) % 4], deep = Math.min(iw * 0.24, 9);
    for (const s of [0, 1]) { const at = (t) => (s ? ix + iw - t : ix + t); g.fillStyle = c; g.beginPath(); g.moveTo(at(0), iy); g.lineTo(at(iw * 0.36), iy); g.quadraticCurveTo(at(iw * 0.26), iy + ih * 0.42, at(deep * 0.4), iy + ih * 0.6); g.quadraticCurveTo(at(deep), iy + ih * 0.8, at(deep * 0.8), iy + ih); g.lineTo(at(0), iy + ih); g.fill(); }
  }
  g.fillStyle = 'rgba(255,255,255,0.62)'; // the shine: two slanted bars
  for (const [a, b] of [[0.1, 0.24], [0.31, 0.37]]) { g.beginPath(); g.moveTo(ix + iw * a + ih * 0.3, iy); g.lineTo(ix + iw * b + ih * 0.3, iy); g.lineTo(ix + iw * b - ih * 0.1, iy + ih); g.lineTo(ix + iw * a - ih * 0.1, iy + ih); g.fill(); }
  g.fillStyle = f;
  const n = q.door ? q.door - 1 : q.bars;
  for (let i = 1; i <= n; i++) g.fillRect(ix + (iw * i) / (n + 1) - 1.1, iy, 2.2, ih);
  if (q.across) g.fillRect(ix, iy + ih * 0.46, iw, 2.2);
  if (q.door) { g.fillRect(ix, iy + ih - 7, iw, 7); g.fillStyle = '#ffe08a'; for (let i = 0; i < q.door; i++) g.fillRect(q.door > 1 ? ix + iw / 2 + (i ? 3 : -5.4) : ix + iw - 6, iy + ih * 0.42, 2.4, 9); }
  g.restore();
  if (q.box === 1) { // flowers along its foot
    shape(P, WOOD, x - 1, y + h - 1.5, w + 2, 6.4, 2.6, 2.6, 0);
    for (let i = 0, n2 = Math.round(w / 6); i < n2; i++) { const px = x + 2 + (i * (w - 4)) / (n2 - 1); shape(P, '#6fb463', px - 3, y + h - 6, 6, 5.4, 2.7, 2.7, 0); if (i % 2) shape(P, ['#ff8fa3', '#ffd166', '#ffffff'][(i >> 1) % 3], px - 1.6, y + h - 6.6, 3.2, 3.2, 1.6, 1.6, 0); }
  }
  if (q.box === 2) { shape(P, WHITE, x - 3, y + h + 1, w + 6, 14, 5, 5, 0); for (let i = 1; i < 6; i++) shape(P, '#dcd3c4', x - 3 + (i * (w + 6)) / 6 - 0.8, y + h + 3.4, 1.6, 9.2, 0.8, 0.8, 0); }
}
// What a wall is made of, only hinted at: a few bricks here and there, wide ribs, big soft blocks.
const soft = '#e4dcd6';
const HINT = {
  [BRICK](P) { for (const [x, y] of [[2, 3], [12, 9], [54, 1], [116, 6], [56, 56], [2, 59], [60, 62], [70, 53], [116, 62], [0, 67], [110, 119], [54, 121], [64, 115], [4, 113], [22, 3], [106, 11], [50, 66], [118, 73], [2, 52], [66, 59], [44, 57], [108, 51]]) shape(P, '#d9c8c0', x, y, 9.5, 4.4, 1.6, 1.6, 1); },
  [CONCRETE](P) { for (const y of [0, 64]) for (const x of [5, 59, 69, 123]) shape(P, '#d8d2cb', x - 1.4, y + 6, 2.8, 2.8, 1.4, 1.4, 1); },
  [TILE](P) { for (let i = 0; i < 8; i++) for (let k = 0; k < 8; k++) if ((i + k) % 2) shape(P, '#f1ebe4', i * 16, k * 16, 16, 16, 2, 2, 1); },
  [METAL](P) { for (let i = 0; i < 16; i++) { shape(P, soft, i * 8, 0, 3.4, 128, 0, 0, 1); } },
  [STONE](P) { for (let k = 0; k < 4; k++) for (let i = 0; i < 4; i++) shape(P, (i + k) % 3 ? '#f7f2ec' : '#e9e1d8', i * 32 + (k % 2) * 16 - 15.2, k * 32 + 0.8, 30.4, 30.4, 5, 5, 1); },
  [ZINC](P) { for (let i = 0; i < 8; i++) shape(P, soft, i * 16, 0, 1.8, 128, 0, 0, 1); },
};
const HINT_OF = { 11: BRICK, 12: CONCRETE, 13: TILE, 14: METAL, 15: STONE, 16: ZINC, 17: STUCCO, [ARCH]: BRICK, [GRID]: CONCRETE };
export function paintCute(P, layer, ground) {
  shape(P, '#ffffff', 0, 0, 128, 128, 0, 0, 1);
  if (ground) {
    for (const y of [0, 64]) {
      shape(P, '#ffffff', 0, y, 128, 64, 0, 0, 1);
      shape(P, '#cbbdb4', 0, y + 56, 128, 8, 0, 0, 1); shape(P, '#eee6df', 0, y + 55, 128, 1.6, 0, 0, 1); // the plinth
      if (ground === SHOPFRONT || ground === WINDOWS) { shape(P, '#c3aea4', 0, y + 3, 128, 9, 0, 0, 1); shape(P, '#f7efe8', 0, y + 2, 128, 1.6, 0, 0, 1); }
      if (ground === SHUTTER) { shape(P, WHITE, 3, y + 10, 60, 54, 9, 0, 0); shape(P, '#b9ccd6', 7, y + 14, 52, 50, 6, 0, 0); for (let k = 0; k < 6; k++) shape(P, '#93adba', 7, y + 19 + k * 8, 52, 2.2, 0, 0, 0); shape(P, '#5d7683', 28, y + 58, 10, 3, 1.5, 1.5, 0); }
      if (ground === BASEMENT) for (const x of [10, 34]) { shape(P, WHITE, x, y + 46, 20, 12, 5, 5, 0); shape(P, '#7fc9e6', x + 2.4, y + 48.4, 15.2, 7.2, 3, 3, 0); }
      if (SWEET > 1) { for (let i = 0; i < 8; i++) shape(P, '#d3c2b8', i * 16 + 0.5, y - 2, 15, 11.6, 0, 7.5, 1); shape(P, '#fffaf0', 0, y, 128, 2.5, 0, 0, 0); for (let i = 0; i < 8; i++) shape(P, '#fffaf0', i * 16 + 0.5, y, 15, 8.4, 0, 7.5, 0); } // icing over the ground floor
      for (const q of GROUND[ground]) paintWindow(P, { ...q, y: q.y + y });
      shape(P, '#ffffff', 0, y + 63.2, 128, 0.8, 0, 0, 1); // (it bleeds into the storey over it: the wall's own colour)
    }
    return;
  }
  HINT[HINT_OF[layer] ?? layer]?.(P);
  if (layer === RIBBON || layer === GLASS || layer === MIRROR || layer === FINS || layer === GRID) for (const y of [0, 64]) shape(P, '#eadfd8', 0, y + 58, 128, 5, 0, 0, 1); // (a floor's own band)
  if (layer === BLANK) for (let i = 0; i < 4; i++) shape(P, i % 2 ? '#f4eee8' : '#e2d8d0', i * 32 + 2, 0, 28, 128, 0, 0, 1);
  if (SWEET > 1 && !HINT[HINT_OF[layer] ?? layer]) for (const y of [0, 64]) for (const x of [0, 64, 128]) heart(P, '#e9d3cb', x, y + 5, 3.6, 1);
  for (const q of LAYER[layer] || []) paintWindow(P, q);
}
export const cuteLit = (layer, ground) => windowsOf(layer, ground).filter((q) => !q.solid).map((q) => [q.x + T, q.y + T, q.w - 2 * T, q.h - 2 * T]);

// ── Shapes ───────────────────────────────────────────────────────────────
// How far in from each corner of an outline its wall is cut to be rounded (0: left sharp).
export const ROUND = SWEET ? 0.5 : 0.26, STEPS = SWEET ? 2 : 1;
export function cornerCuts(p) {
  const n = p.length;
  return p.map((c, i) => {
    const a = p[(i + n - 1) % n], b = p[(i + 1) % n], l0 = Math.hypot(c[0] - a[0], c[1] - a[1]), l1 = Math.hypot(b[0] - c[0], b[1] - c[1]), least = Math.min(l0, l1);
    if (least < 1.2) return 0; // (a small jog in a wall stays sharp)
    const dot = ((c[0] - a[0]) * (b[0] - c[0]) + (c[1] - a[1]) * (b[1] - c[1])) / (l0 * l1), turn = (c[0] - a[0]) * (b[1] - c[1]) - (c[1] - a[1]) * (b[0] - c[0]);
    // (inwards: a courtyard's corner, left as it is. p may run either way round.)
    return dot < 0.8 && dot > -0.75 && turn * sign(p) > 0 ? Math.min(ROUND, least * 0.2) : 0;
  });
}
function sign(p) { let a = 0; for (let i = 0; i < p.length; i++) { const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % p.length]; a += x1 * z2 - x2 * z1; } return Math.sign(a); }

// The outline with its corners rounded: [{ x, z, nx, nz, side }]: side i ≥ 0 where
// a wall starts, -1 along a corner. nx, nz: which way is out (longer at a sharp corner, so
// that moving out by d along it moves both walls out by d). p: counter-clockwise in x, -z.
export function roundRing(p, steps = STEPS) {
  const n = p.length, cut = steps ? cornerCuts(p) : [], out = [], norm = (i) => { const a = p[i], b = p[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  const to = (a, b, d) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [a[0] + ((b[0] - a[0]) * d) / l, a[1] + ((b[1] - a[1]) * d) / l]; };
  for (let i = 0; i < n; i++) {
    const c = p[i], a = norm((i + n - 1) % n), b = norm(i);
    if (!cut[i]) { const k = 1 + a[0] * b[0] + a[1] * b[1], s = k > 0.3 ? 1 / k : 1; out.push({ x: c[0], z: c[1], nx: (a[0] + b[0]) * s, nz: (a[1] + b[1]) * s, side: i }); continue; }
    const s = to(c, p[(i + n - 1) % n], cut[i]), e = to(c, p[(i + 1) % n], cut[i]);
    for (let k = 0; k <= steps; k++) {
      const t = k / steps, u = 1 - t, nx = a[0] * u + b[0] * t, nz = a[1] * u + b[1] * t, l = Math.hypot(nx, nz) || 1;
      out.push({ x: s[0] * u * u + 2 * c[0] * u * t + e[0] * t * t, z: s[1] * u * u + 2 * c[1] * u * t + e[1] * t * t, nx: nx / l, nz: nz / l, side: k === steps ? i : -1 });
    }
  }
  return out;
}

// Where shops' doors are (core/storefronts.js), for what stands out near you: no frame over a door.
const doors = new Map(), CELL = 16;
export function doorsAre(list, plain) {
  for (const [ds, tall] of [[list, false], [plain, true]]) for (const d of ds) { const k = Math.floor(d.x / CELL) + ',' + Math.floor(d.z / CELL); doors.has(k) ? doors.get(k).push({ ...d, tall }) : doors.set(k, [{ ...d, tall }]); }
}
// The doors in a box, as core/wall-columns.js wants them: [all, those with a bare bay over them].
export function doorsIn({ min, max }) {
  const all = [], tall = [];
  for (let a = Math.floor(min.x / CELL); a <= Math.floor(max.x / CELL); a++) for (let c = Math.floor(min.z / CELL); c <= Math.floor(max.z / CELL); c++) for (const d of doors.get(a + ',' + c) || []) (d.tall ? tall : all).push(d);
  return [all, tall];
}
// The doors on a wall: [how far along it, m; whether its whole bay is bare].
export function doorsOn(x1, z1, x2, z2) {
  if (!doors.size) return [];
  const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz), out = [];
  for (let a = Math.floor((Math.min(x1, x2) - 0.1) / CELL); a <= Math.floor((Math.max(x1, x2) + 0.1) / CELL); a++) for (let c = Math.floor((Math.min(z1, z2) - 0.1) / CELL); c <= Math.floor((Math.max(z1, z2) + 0.1) / CELL); c++) for (const d of doors.get(a + ',' + c) || []) {
    const t = ((d.x - x1) * dx + (d.z - z1) * dz) / len;
    if (t >= 0 && t <= len && Math.abs((d.x - x1) * dz - (d.z - z1) * dx) / len < 0.08) out.push([t, d.tall]);
  }
  return out;
}

export const HOME_M = 80; // m: the squares whose buildings get their round corners together (game/soft-near.js)

// One window's frame as a soft ring: [[points, normals] × quads], in the
// window's own units (x right, y up from its foot; o out of the wall).
const OUT = 0.045;
const rings = new Map();
export function frameRing(q, bay, storey) {
  const key = [q.w, q.h, q.r, q.foot ?? q.r, q.door, bay.toFixed(2), storey.toFixed(2)].join();
  if (rings.has(key)) return rings.get(key);
  const kx = bay / 64, ky = storey / 64, w = q.w * kx, h = q.h * ky, t = (T + 1) * kx;
  const outline = (d, r, foot) => { // two points at each corner of the foot, three at the head's
    const x0 = d, x1 = w - d, y0 = q.door ? 0 : d, y1 = h - d, c = Math.max(0.012, r), k = c * 0.29, f = Math.max(0.004, foot * 0.6);
    return [[x0 + f, y0], [x1 - f, y0], [x1, y0 + f], [x1, y1 - c], [x1 - k, y1 - k], [x1 - c, y1], [x0 + c, y1], [x0 + k, y1 - k], [x0, y1 - c], [x0, y0 + f]];
  };
  const r = Math.min(q.r * kx, w / 2, h / 2), foot = Math.min((q.foot ?? q.r) * kx, w / 2, h / 2);
  const a = outline(-0.008, r, foot), b = outline(t, Math.max(0.01, r - t * 0.6), Math.max(0, foot - t * 0.6)), out = [];
  for (let i = q.door ? 1 : 0; i < 10; i++) {
    const j = (i + 1) % 10, nn = (k) => { const x = a[k][0] - w / 2, y = a[k][1] - h / 2, l = Math.hypot(x / w, y / h) || 1; return [x / w / l, y / h / l]; };
    const n0 = nn(i), n1 = nn(j);
    out.push([[[...a[i], 0], [...a[j], 0], [...b[j], OUT], [...b[i], OUT]], [[...n0, 0.15], [...n1, 0.15], [-n1[0] * 0.25, -n1[1] * 0.25, 1], [-n0[0] * 0.25, -n0[1] * 0.25, 1]]]);
  }
  rings.set(key, out);
  return out;
}

// ── Thick letters ────────────────────────────────────────────────────────
// The outlines of what is drawn on a canvas (white on nothing), as loops of
// points in its pixels: marching squares, then fewer points.
function trace(px, w, h) {
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : px[(y * w + x) * 4 + 3]), H = 128, next = new Map();
  const cross = (a, b) => (H - a) / (b - a), key = (x, y) => Math.round(x * 64) * 100003 + Math.round(y * 64);
  const seg = (a, b) => { const k = key(...a); (next.get(k) || next.set(k, []).get(k)).push([a, b]); };
  for (let y = -1; y < h; y++) for (let x = -1; x < w; x++) {
    const a = at(x, y), b = at(x + 1, y), c = at(x + 1, y + 1), d = at(x, y + 1), s = (a >= H) | ((b >= H) << 1) | ((c >= H) << 2) | ((d >= H) << 3);
    if (!s || s === 15) continue;
    const N = () => [x + cross(a, b), y], E = () => [x + 1, y + cross(b, c)], S = () => [x + cross(d, c), y + 1], O = () => [x, y + cross(a, d)];
    for (const [p, q] of { 1: [[O, N]], 2: [[N, E]], 3: [[O, E]], 4: [[E, S]], 5: [[O, N], [E, S]], 6: [[N, S]], 7: [[O, S]], 8: [[S, O]], 9: [[S, N]], 10: [[N, E], [S, O]], 11: [[S, E]], 12: [[E, O]], 13: [[E, N]], 14: [[N, O]] }[s]) seg(p(), q());
  }
  const loops = [];
  for (const [, list] of next) while (list.length) {
    const loop = []; let s = list.pop();
    while (s) { loop.push(s[0]); s = next.get(key(...s[1]))?.pop(); }
    if (loop.length > 5) loops.push(thin(loop, 0.8));
  }
  return loops.filter((l) => l.length > 2);
}
function thin(loop, eps) { // (Douglas-Peucker, from the two points furthest apart)
  let far = 0, best = 0;
  loop.forEach((q, i) => { const d = Math.hypot(q[0] - loop[0][0], q[1] - loop[0][1]); if (d > best) { best = d; far = i; } });
  const run = (a, b) => {
    let k = -1, m = eps;
    const [x1, y1] = loop[a], [x2, y2] = loop[b % loop.length], l = Math.hypot(x2 - x1, y2 - y1) || 1;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((loop[i][0] - x1) * (y2 - y1) - (loop[i][1] - y1) * (x2 - x1)) / l; if (d > m) { m = d; k = i; } }
    return k < 0 ? [loop[a]] : [...run(a, k), ...run(k, b)];
  };
  return [...run(0, far), ...run(far, loop.length)];
}
const inside = (q, l) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i][1] > q[1]) !== (l[j][1] > q[1]) && q[0] < ((l[j][0] - l[i][0]) * (q[1] - l[i][1])) / (l[j][1] - l[i][1]) + l[i][0]) c = !c; return c; };
// draw(g, w, h): paints the letters. Returns { faces: [[x, y] × 3], sides: [[a, b]] }, 0…1 across and up.
export function letterShapes(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }); draw(g, w, h);
  const loops = trace(g.getImageData(0, 0, w, h).data, w, h);
  c.width = c.height = 0;
  const deep = loops.map((l, i) => loops.reduce((n, o, k) => n + (k !== i && inside(l[0], o) ? 1 : 0), 0));
  const u = ([x, y]) => [(x + 0.5) / w, 1 - (y + 0.5) / h], faces = [], sides = [];
  loops.forEach((l, i) => {
    for (let k = 0; k < l.length; k++) sides.push([u(l[k]), u(l[(k + 1) % l.length])]);
    if (deep[i] % 2) return;
    const holes = loops.filter((o, k) => deep[k] === deep[i] + 1 && inside(o[0], l)), v = (q) => new THREE.Vector2(q[0], q[1]);
    const all = [...l, ...holes.flat()];
    for (const t of THREE.ShapeUtils.triangulateShape(l.map(v), holes.map((o) => o.map(v)))) faces.push(t.map((k) => u(all[k])));
  });
  // (all wound to face you, whichever way the tracing went round)
  const turn = (q) => q.reduce((t, [x1, y1], i) => { const [x2, y2] = q[(i + 1) % q.length]; return t + x1 * y2 - x2 * y1; }, 0);
  for (const t of faces) if (turn(t) < 0) t.reverse();
  const big = loops.reduce((m, l) => (Math.abs(turn(l)) > Math.abs(turn(m)) ? l : m), loops[0] || []);
  if (turn(big.map(u)) < 0) for (const e of sides) e.reverse();
  return { faces, sides };
}
// Rounder letters than the font has: a fat round line round each.
export function chubby(g) { g.lineJoin = g.lineCap = 'round'; const fill = g.fillText.bind(g); g.fillText = (t, x, y) => { g.strokeStyle = g.fillStyle; g.lineWidth = parseFloat(g.font.match(/([\d.]+)px/)[1]) * 0.045; g.strokeText(t, x, y); fill(t, x, y); }; }

// A shop sign's letters standing off its board (w × h m), on its front (and back).
const BOARD = 0.24, THICK = 0.2;
export function letterMesh(shapes, w, h, both, dark) {
  const pos = [], col = [], light = new THREE.Color(0xffffff), shade = new THREE.Color(dark).multiplyScalar(0.4);
  const put = (q, z, c, s) => { pos.push((q[0] - 0.5) * w * s, (q[1] - 0.5) * h, z * s); col.push(c.r, c.g, c.b); };
  for (const s of both ? [1, -1] : [1]) {
    for (const t of shapes.faces) for (const q of t) put(q, BOARD + THICK, light, s);
    for (const [a, b] of shapes.sides) for (const [q, z] of [[a, 0], [b, 0], [b, 1], [a, 0], [b, 1], [a, 1]]) put(q, BOARD + z * THICK, shade, s);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, LETTERS); m.name = 'letters';
  return m;
}
const LETTERS = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
export const SIGN_DEEP = BOARD;

// A shop's door: a fat rounded frame in the shop's colour, two leaves with
// round pulls, a step. w × h m, in the front's own metres (core/storefronts.js).
export function cuteDoor(w, h, colour) {
  const out = [], paint = (g, hex) => { if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv'); const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); out.push(g); };
  const arch = (S, i, r, back) => { // up one side, over and down (back: the other way round, from where it is)
    const x = w / 2 - i, y = h - i, k = back ? -1 : 1;
    S.lineTo(k * x, 0); S.lineTo(k * x, y - r); S.quadraticCurveTo(k * x, y, k * (x - r), y); S.lineTo(k * (-x + r), y); S.quadraticCurveTo(-k * x, y, -k * x, y - r); S.lineTo(-k * x, 0); return S;
  };
  const F = 0.3, solid = (S, deep, z, hex, bevel) => paint(new THREE.ExtrudeGeometry(S, { depth: deep, curveSegments: 3, bevelEnabled: !!bevel, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1 }).translate(0, 0, z), hex);
  paint(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0.03), '#fff3df');
  const from = (x) => { const S = new THREE.Shape(); S.moveTo(x, 0); return S; }, frame = arch(arch(from(w / 2 - 0.06), 0.06, 0.75), 0.06 + F, 0.5, true);
  solid(frame, 0.18, 0.1, colour, 0.1);
  const glass = arch(from(w / 2 - 0.06 - F * 0.8), 0.06 + F * 0.8, 0.5); paint(new THREE.ShapeGeometry(glass, 4).translate(0, 0, 0.07), '#8fd6ee');
  for (const s of [-1, 1]) { // the shine, a pull
    const q = new THREE.PlaneGeometry(0.16, h * 0.42); q.rotateZ(-0.35); q.translate(s * w * 0.2 - 0.08, h * 0.6, 0.09); paint(q, '#e6f8ff');
    paint(new THREE.CapsuleGeometry(0.075, h * 0.16, 2, 6).translate(s * 0.24, h * 0.42, 0.2), '#ffd97a');
  }
  paint(new THREE.BoxGeometry(0.12, h - F, 0.08).translate(0, (h - F) / 2, 0.1), '#fffaf0');
  paint(new THREE.BoxGeometry(w - 0.5, 0.36, 0.1).translate(0, 0.18, 0.1), '#fffaf0');
  return out;
}
