// Layers of the wall textures that belong to a type of building
// (core/building-types.js) and not to a kind of wall: a small new block's
// uneven big windows, an office's fins, a slab of flats, a stair core, and
// the signs of the shops upstairs. Signs are quads of the wall mesh itself
// that read a piece of one of these layers, so a street of them is no extra
// draw. The names are plain trades, no real shop's.
import { WALLS } from './wall-kinds.js';

export const MODERN = WALLS, FINS = WALLS + 1, FLATS = WALLS + 2, STAIR = WALLS + 3, SIGNS = WALLS + 4, BLADES = SIGNS + 3;
export const TYPE_LAYERS = 8; // (18 + 8 = 26: a layer's number has 5 bits, core/ground-floors.js GROUND_SHIFT)

const FRAME = '#2b3036', GLASS = '#7fa6ba', SHINE = '#b3cfdc';
const win = (R, x, y, w, h, n = 1, frame = FRAME) => {
  R(frame, x, y, w, h, 0);
  const k = (w - 1.4 * (n + 1)) / n;
  for (let i = 0; i < n; i++) { const a = x + 1.4 + i * (k + 1.4); R(GLASS, a, y + 1.4, k, h - 2.8, 0); R(SHINE, a, y + 1.4, k, 4.5, 0); }
};
const PAINT = {
  [MODERN](R) { // smooth panels; no two windows the same
    R('#ffffff', 0, 0, 128, 128, 1);
    for (const y of [0, 64]) R('#d4d2ce', 0, y, 128, 1, 1);
    for (const x of [0, 64]) R('#dfddd9', x, 0, 0.8, 128, 1);
    win(R, 6, 9, 84, 44, 2); win(R, 100, 9, 16, 44);
    win(R, 8, 78, 28, 30); win(R, 48, 72, 72, 46, 2);
  },
  [FINS](R) { // glass behind white upright fins, a dark band at each floor
    for (const y of [0, 64]) {
      R(GLASS, 0, y, 128, 50, 0); R(SHINE, 0, y, 128, 9, 0); R('#4e6677', 0, y + 50, 128, 14, 0);
      for (let i = 0; i < 12; i++) { R('#ffffff', i * 10.667, y, 3.4, 64, 1); R('#b9bdc0', i * 10.667 + 3.4, y, 1, 64, 1); }
    }
  },
  [FLATS](R) { // a glazed-in balcony a bay, a rail wall under it
    R('#ffffff', 0, 0, 128, 128, 1);
    for (const y of [0, 64]) for (const x of [0, 64]) {
      win(R, x + 5, y + 12, 54, 28, x ? 2 : 3, '#e8ebec'); R('#dcd6ca', x + 3, y + 40, 58, 15, 1); R('#c3bdb0', x + 3, y + 54, 58, 1.4, 1);
      R('#cfcabf', x - 0.7, y, 1.4, 64, 1);
    }
    R('#cfcabf', 127.3, 0, 0.7, 128, 1);
  },
  [STAIR](R) { // a stair core: a small window at each half landing
    R('#e9e7e2', 0, 0, 128, 128, 1);
    for (const x of [0, 64]) { R('#d2cfc8', x, 0, 1.4, 128, 1); for (const y of [0, 64]) win(R, x + 21, y + 32, 22, 24); }
  },
};
const LIT = {
  [MODERN]: [[8, 11, 38, 40], [50, 11, 38, 40], [101, 11, 13, 40], [10, 80, 24, 26], [50, 74, 33, 42]],
  [FINS]: [[4, 0, 60, 50], [68, 64, 60, 50]],
  [FLATS]: [[7, 14, 50, 24], [71, 78, 50, 24], [7, 78, 50, 24]],
  [STAIR]: [[23, 34, 18, 20], [87, 34, 18, 20], [23, 98, 18, 20], [87, 98, 18, 20]],
};

// [what it says, its colour, the letters']. Six to a layer, one under another.
export const TRADES = [
  ['약국', '#1f8a4c'], ['분식', '#d8432f'], ['미용실', '#7b4aa0'], ['영어학원', '#2563b0'], ['노래방', '#b8327a'], ['치과', '#2a8fb8'],
  ['부동산', '#e0b32c', '#26221a'], ['세탁소', '#3a78c2'], ['국밥', '#9c3a24'], ['당구장', '#22633f'], ['커피', '#3f3029'], ['꽃집', '#f0ece2', '#3b7a4a'],
  ['공업사', '#1c2a4a'], ['호프', '#d98a1f', '#2a1c0c'], ['태권도', '#c22f36'], ['한의원', '#5b6b34'], ['철물점', '#f2efe6', '#2b4a86'], ['수학학원', '#efc02e', '#1d3b73'],
];
const BLADE = [['노래방', '#b8327a'], ['약국', '#1f8a4c'], ['식당', '#d8432f'], ['PC방', '#22418a']];
const fit = (g, text, w, h) => { let s = h; do { g.font = `800 ${s}px "Pretendard", "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`; s -= 0.5; } while (s > 4 && g.measureText(text).width > w); };

// One layer, in 128 × 128 units, through R (core/facades.js) and, for the letters, g.
export function paintTypeLayer(layer, R, g) {
  if (PAINT[layer]) { PAINT[layer](R); return; }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (layer === BLADES) {
    BLADE.forEach(([text, colour, ink = '#fff'], i) => {
      R(colour, i * 32, 0, 32, 128, 0); R('#ffffff', i * 32 + 2, 2, 28, 1.2, 0); R('#ffffff', i * 32 + 2, 124.8, 28, 1.2, 0);
      const step = 116 / text.length; g.fillStyle = ink;
      [...text].forEach((ch, k) => { fit(g, ch, 25, Math.min(27, step)); g.fillText(ch, i * 32 + 16, 6 + step * (k + 0.5)); });
    });
    return;
  }
  for (let i = 0; i < 6; i++) {
    const [text, colour, ink = '#fff'] = TRADES[(layer - SIGNS) * 6 + i], y = (i * 128) / 6;
    R(colour, 0, y, 128, 128 / 6 + 0.1, 0);
    g.fillStyle = ink; fit(g, text, 112, 17); g.fillText(text, 64, y + 11.2);
  }
}
// Its lights at night, in the same units: [x, y, w, h]..., or null for a sign (lit all over).
export const typeLit = (layer) => LIT[layer] || null;

// (the two a workshop puts up; the others are any shop's)
export const WORKSHOP_TRADES = [12, 16];
// Where sign n is: [its layer, u0, v0, u1, v1] (a layer is 2 × 2 in the walls' uv, v up).
export const signAt = (n) => { const k = n % TRADES.length, r = k % 6, top = 2 - r / 3; return [SIGNS + Math.floor(k / 6), 0.01, top - 1 / 3 + 0.012, 1.99, top - 0.012]; };
export const bladeAt = (n) => { const k = n % BLADE.length; return [BLADES, k / 2 + 0.01, 0.01, k / 2 + 0.49, 1.99]; };
