// The five shapes stamped into a dalgona (달고나 뽑기): closed outlines as
// [x, y] points, y down, on a candy of radius 100. No three.js here: the
// rules (core/dalgona.js), the 3D table (ui/dalgona-ui.js) and the piece
// you carry (core/held.js) all use them.
const TAU = Math.PI * 2;
function arc(cx, cy, r, a0, a1, n = 24) {
  const o = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return o;
}
const scallop = (c) => arc(c, 2, 15, 0, -Math.PI, 8).slice(1).map(([x, y]) => [x, 2 + (y - 2) * 0.55]);

export const SHAPES = {
  circle: () => arc(0, 0, 56, -Math.PI / 2, 1.5 * Math.PI, 72),
  heart: () => Array.from({ length: 81 }, (_, i) => {
    const t = i / 80 * TAU;
    return [62.4 * Math.sin(t) ** 3, -3.9 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) - 6];
  }),
  star: () => Array.from({ length: 11 }, (_, i) => { const r = i % 2 ? 31 : 69, a = -Math.PI / 2 + i * Math.PI / 5; return [r * Math.cos(a), r * Math.sin(a) + 4]; }),
  umbrella: () => [
    [0, -66], [5, -57], ...arc(0, 2, 60, -Math.PI / 2 + 0.1, 0, 26),
    ...scallop(45), ...scallop(15).slice(0, -1), [6, -2], [6, 42], ...arc(-8, 44, 14, 0, Math.PI, 14),
    [-12, 44], ...arc(-8, 44, 4, Math.PI, 0, 6), [-4, 44], [-6, -2], ...scallop(-15), ...scallop(-45),
    ...arc(0, 2, 60, -Math.PI, -Math.PI / 2 - 0.1, 26), [-5, -57], [0, -66],
  ],
  tower: () => { // Namsan's
    const r = [[0, -80], [3.5, -58], [5, -44], [9, -42], [9, -33], [21, -29], [21, -13], [14, -7], [8, -5], [8, 40], [24, 46], [30, 62], [0, 62]];
    return [...r, ...r.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
  },
};
export const SHAPE_IDS = Object.keys(SHAPES);
