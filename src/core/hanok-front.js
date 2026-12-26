// The front of a hanok shop (store.front 'hanok': Bukchon, Jongmyo): a wooden
// frame of posts and beams with papered lattice (한지 바른 창살) in it. In the
// middle a pair of 세살문 leaves: thin upright bars close together, crossed by
// three bands of bars, over a wooden panel (궁판) in the shop's own colour,
// with an iron ring on each; either side a window over a panelled sill (머름).
// One stone step (댓돌) before the door. (Yozi 2026-12-26: the flat coloured
// board with a blank pane "looked like planks stuck on".)
//
// Everything is boxes in one mesh with vertex colours, in the front's own
// metres: 5.2 wide, 2.6 high, the door at x 0, +z out to the street.
// `part(sx, sy, sz, x, y, z, color)` adds one box.
const WOOD = '#5f3d29', BEAM = '#4d3020', BAR = '#7d573a', PANEL = '#8a6242', PAPER = '#f6ecd3', IRON = '#2f2925', STONE = '#b3a994', STEP = '#c4baa5';

export const HANOK_FRONT = { w: 5.2, h: 2.6, door: 1.7 };

export function hanokFrontParts(part, color) {
  const { w, h, door } = HANOK_FRONT;
  // Two boxes never share a face in front: each layer is 3 cm or more over the
  // one behind it (drawn at a quarter size, closer ones flicker).
  part(w, h, 0.06, 0, h / 2, 0.03, WOOD); // the wall behind it all
  part(w, 0.14, 0.2, 0, 0.07, 0.1, STONE); // a stone sill along the foot
  for (const s of [-1, 1]) {
    part(0.2, h - 0.14, 0.2, s * (w / 2 - 0.1), 0.14 + (h - 0.14) / 2, 0.1, BEAM); // corner post
    part(0.18, h - 0.14, 0.2, s * (door / 2 + 0.09), 0.14 + (h - 0.14) / 2, 0.1, BEAM); // door post
  }
  part(w, 0.18, 0.24, 0, h - 0.09, 0.12, BEAM); // the beam over it (창방)

  // Each side: the window over its panelled sill.
  const x0 = door / 2 + 0.18, x1 = w / 2 - 0.2, bw = x1 - x0;
  for (const s of [-1, 1]) {
    const cx = s * (x0 + x1) / 2;
    for (let i = 0; i < 3; i++) part(bw / 3 - 0.08, 0.36, 0.04, cx + (i - 1) * (bw / 3), 0.38, 0.08, PANEL);
    part(bw, 0.1, 0.16, cx, 0.65, 0.08, BEAM);
    lattice(part, cx, 0.7, bw, h - 0.18 - 0.7, 6, [0.24, 0.5, 0.76]);
  }

  // The door: two leaves, each a frame round the lattice, the panel below.
  const top = h - 0.18, foot = 0.2, lw = door / 2 - 0.02;
  part(door, 0.1, 0.18, 0, 0.17, 0.12, BEAM); // threshold (문지방)
  for (const s of [-1, 1]) {
    const cx = s * (door / 4);
    part(lw - 0.16, 0.38, 0.05, cx, foot + 0.33, 0.085, color); // 궁판
    lattice(part, cx, foot + 0.6, lw - 0.16, top - foot - 0.7, 5, [0.1, 0.16, 0.47, 0.53, 0.84, 0.9]);
    for (const e of [-1, 1]) part(0.08, top - foot, 0.09, cx + e * (lw / 2 - 0.04), (top + foot) / 2, 0.115, WOOD); // stiles
    for (const y of [foot + 0.07, foot + 0.56, top - 0.05]) part(lw - 0.16, 0.1, 0.09, cx, y, 0.115, WOOD); // rails
    part(0.05, 0.12, 0.03, s * 0.1, 1.22, 0.175, IRON); // the ring's plate
    part(0.09, 0.09, 0.03, s * 0.1, 1.12, 0.205, IRON);
  }
  part(1.9, 0.16, 0.5, 0, 0.08, 0.45, STEP); // the step (댓돌)
}

// Paper w × h from y0 up, behind upright bars and a row of bars at each of `rows` (0-1 of its height).
function lattice(part, cx, y0, w, h, bars, rows) {
  part(w, h, 0.03, cx, y0 + h / 2, 0.07, PAPER);
  for (let i = 1; i < bars; i++) part(0.035, h, 0.03, cx - w / 2 + (i * w) / bars, y0 + h / 2, 0.1, BAR);
  for (const r of rows) part(w, 0.035, 0.03, cx, y0 + h * r, 0.104, BAR);
}
