// Fine-tuning where a piece of furniture stands (Yozi 2026-12-02: "placing
// things is hard: let me adjust by the square"). Four arrows move the chosen
// piece a quarter metre (half a floor square) the way they point on screen.
export const NUDGE = 0.25; // m: half a floor square (a carried piece goes a whole one: cellSnap below)
// (fx, fz): the way the camera looks along the floor. arrow: 'up' (away from
// the camera), 'down', 'left' or 'right'. Returns [dx, dz] along one room axis.
export function nudgeStep(fx, fz, arrow, step = NUDGE) {
  const f = Math.abs(fx) > Math.abs(fz) ? [Math.sign(fx) || 1, 0] : [0, Math.sign(fz) || -1];
  const r = [-f[1], f[0]]; // (to the right of that, seen from above with y up)
  const [dx, dz] = { up: f, down: [-f[0], -f[1]], right: r, left: [-r[0], -r[1]] }[arrow] || [0, 0];
  return [dx * step || 0, dz * step || 0];
}
// Where a piece lands: its edge on the marks (off: where the marks start for
// this piece, the wall plus half the piece), so nudged and carried pieces line up.
export const nudged = (v, d, step = NUDGE, off = 0) => Math.round((v + d - off) / step) * step + off;
// One axis of a nudge: v moves by exactly d, but never past the wall (lo..hi:
// where the piece's middle may be). A piece standing a finger off the marks
// (set against a wall, 3 cm clear of it) comes back onto them. Only the axis
// that moves is touched: re-snapping the other one pushed a piece at the back
// wall into it, so it could not be moved sideways at all (Yozi 2026-12-03:
// "up and down is fine, sideways isn't").
export function nudgeTo(v, d, lo, hi, step = NUDGE, off = 0) {
  if (!d) return v;
  const mark = nudged(v, d, step, off), to = Math.abs(v + d - mark) < 0.04 ? mark : v + d;
  return lo > hi ? v : Math.min(hi, Math.max(lo, to));
}
// A carried piece goes one floor square at a time (Yozi 2026-12-05: "a square
// or half a square for each move would be easier to adjust"): its edge sits on
// the floor's lines, so it fills whole squares, and it only jumps to the next
// square once I am well into it (it doesn't flicker on a line). want: where it
// would float; half: half the room it takes on this axis; wall: the room's low
// wall on this axis (the lines start there); prev: where it is now, or null.
export const CELL = 0.5;
export function cellSnap(want, half, wall, prev = null, cell = CELL) {
  const off = wall + half;
  if (prev != null && Math.abs(want - prev) < cell * 0.7) return prev;
  return Math.round((want - off) / cell) * cell + off;
}

// The side of you a carried piece keeps: straight ahead as you faced when
// you picked it up, to the nearest of the room's four directions.
export function carrySide(ry) {
  const sx = Math.sin(ry), sz = Math.cos(ry);
  return Math.abs(sx) > Math.abs(sz) ? { ux: Math.sign(sx), uz: 0 } : { ux: 0, uz: Math.sign(sz) || 1 };
}
