// Fine-tuning where a piece of furniture stands (Yozi 2026-12-02: "placing
// things is hard: let me adjust by the square"). Four arrows move the chosen
// piece a quarter metre (half a floor square) the way they point on screen.
export const NUDGE = 0.25; // m: the carry snap's own step (game/decor.js SNAP)
// (fx, fz): the way the camera looks along the floor. arrow: 'up' (away from
// the camera), 'down', 'left' or 'right'. Returns [dx, dz] along one room axis.
export function nudgeStep(fx, fz, arrow, step = NUDGE) {
  const f = Math.abs(fx) > Math.abs(fz) ? [Math.sign(fx) || 1, 0] : [0, Math.sign(fz) || -1];
  const r = [-f[1], f[0]]; // (to the right of that, seen from above with y up)
  const [dx, dz] = { up: f, down: [-f[0], -f[1]], right: r, left: [-r[0], -r[1]] }[arrow] || [0, 0];
  return [dx * step || 0, dz * step || 0];
}
// Where a piece lands: on the quarter-metre marks, so nudged and carried pieces line up.
export const nudged = (v, d, step = NUDGE) => Math.round((v + d) / step) * step;
// One axis of a nudge: v moves by d onto the marks, but never past the wall
// (lo..hi: where the piece's middle may be). Only the axis that moves is
// touched: a piece set against the back wall stands off the marks there, and
// re-snapping that axis too pushed it into the wall, so it could not be moved
// sideways at all (Yozi 2026-12-03: "up and down is fine, sideways isn't").
export function nudgeTo(v, d, lo, hi, step = NUDGE) {
  if (!d) return v;
  const to = nudged(v, d, step);
  return lo > hi ? v : Math.min(hi, Math.max(lo, to));
}
