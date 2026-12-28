// What stands before a building's front, by its neighbourhood (props in
// core/building-moods.js): stalls at a market, pots by a brick house, a table
// at a cafe, a standing board by an academy. Plain faces of the roofs' mesh,
// drawn only near you (game/fine-detail.js), no wider than a step from the wall.
import { STOREY_M as ST } from './world-scale.js';

// box(m, o, w, d, y, h, colour, lid): m along the front, o out from it, in metres.
const THINGS = {
  pots(box, r) {
    for (let i = 0; i < 3; i++) { const m = (i - 1) * 0.2 * ST, h = (0.1 + 0.05 * r(i)) * ST; box(m, 0.13 * ST, 0.13 * ST, 0.13 * ST, 0, h, i % 2 ? 0x8c5a42 : 0xa8694b, 0); box(m, 0.13 * ST, 0.17 * ST, 0.15 * ST, h, (0.12 + 0.12 * r(i + 4)) * ST, [0x5b8550, 0x71925a, 0xb0645a][Math.floor(r(i + 8) * 3)], 0x7c9f66); }
  },
  crates(box, r) {
    const cloth = [0xd8432f, 0x3a78c2, 0x3f8a4f][Math.floor(r(1) * 3)];
    box(0, 0.2 * ST, 1.05 * ST, 0.32 * ST, 0, 0.2 * ST, cloth, 0xb98a56);
    for (let i = 0; i < 4; i++) box((i - 1.5) * 0.25 * ST, 0.2 * ST, 0.2 * ST, 0.26 * ST, 0.2 * ST, 0.07 * ST, 0xc79a62, [0xd9482f, 0xf0a030, 0x6faa3f, 0xe9d24a, 0x8e4a86][Math.floor(r(i + 3) * 5)]);
  },
  pallets(box, r) {
    box(0, 0.19 * ST, 0.46 * ST, 0.32 * ST, 0, 0.05 * ST, 0x9c7a52, 0xb08c60);
    box(-0.06 * ST, 0.19 * ST, 0.3 * ST, 0.26 * ST, 0.05 * ST, 0.22 * ST, 0xc79f6c, 0xd6b07e); box(0.04 * ST, 0.19 * ST, 0.24 * ST, 0.22 * ST, 0.27 * ST, 0.16 * ST, 0xb98f5e, 0xcaa270);
    box(0.4 * ST, 0.16 * ST, 0.2 * ST, 0.2 * ST, 0, 0.32 * ST, [0x2f5f9e, 0x4a4f55, 0xb5552f][Math.floor(r(2) * 3)], 0x34383d);
  },
  board(box, r) {
    const c = [0xd8432f, 0x2563b0, 0xe0b32c, 0x3f8a4f, 0x7b4aa0][Math.floor(r(1) * 5)];
    box(0, 0.2 * ST, 0.24 * ST, 0.07 * ST, 0, 0.46 * ST, c, c); box(0, 0.2 * ST, 0.19 * ST, 0.075 * ST, 0.16 * ST, 0.24 * ST, 0xf4f1ea, 0);
  },
  table(box, r) {
    box(0, 0.24 * ST, 0.05 * ST, 0.05 * ST, 0, 0.24 * ST, 0x4a4f55, 0); box(0, 0.24 * ST, 0.28 * ST, 0.28 * ST, 0.24 * ST, 0.025 * ST, 0xe9dcc4, 0xf2e8d4);
    for (const s of [-1, 1]) box(s * 0.27 * ST, 0.24 * ST, 0.15 * ST, 0.15 * ST, 0, 0.14 * ST, 0x8a6446, 0xa67c58);
    box(0.56 * ST, 0.14 * ST, 0.16 * ST, 0.16 * ST, 0, 0.14 * ST, 0xf0ece2, 0); box(0.56 * ST, 0.14 * ST, 0.19 * ST, 0.19 * ST, 0.14 * ST, (0.24 + 0.14 * r(2)) * ST, 0x65885a, 0x7a9c6c);
  },
  planter(box, r) {
    box(0, 0.16 * ST, 0.72 * ST, 0.2 * ST, 0, 0.13 * ST, 0x8b9197, 0); box(0, 0.16 * ST, 0.68 * ST, 0.17 * ST, 0.13 * ST, (0.13 + 0.08 * r(1)) * ST, 0x56804f, 0x6b9560);
  },
};

export function drawThings(kind, { r, fl, bays, put }) {
  const n = Math.min(3, Math.floor(bays / 2.5) + 1), bay = fl / Math.max(1, bays);
  for (let i = 0; i < n; i++) {
    if (r(60 + i) > 0.62) continue;
    // (by the end of a bay, where the wall is between two windows, never at the building's corner)
    const m = Math.max(0.6 * ST, Math.min(fl - 0.75 * ST, Math.floor(((i + 0.3 + 0.4 * r(64 + i)) / n) * bays) * bay));
    if (fl < 1.4 * ST) return;
    THINGS[kind]((dm, ...rest) => put(m + dm, ...rest), (k) => r(70 + i * 16 + k));
  }
}
