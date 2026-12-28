// The ten-second machine's rules (no DOM): the clock runs in full view and
// only 10.00 on it wins (Yozi 2026-12-28), a hundredth of a second wide.
export const TARGET = 10, LIMIT = 12; // seconds
export const NEAR = 0.1;
export const BIG = 2.05; // its plushies are giants

// Whole hundredths, cut off as a stopwatch does: what the clock shows is what counts.
const hundredths = (t) => Math.floor(t * 100 + 1e-6);
export function judge(t) {
  const off = hundredths(t) - TARGET * 100, gap = Math.abs(off) / 100;
  return { gap, win: off === 0, near: gap <= NEAR, side: off < 0 ? 'early' : 'late' };
}
export const clockText = (t) => (hundredths(t) / 100).toFixed(2);
