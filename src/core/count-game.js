// The ten-second machine's rules (no DOM): the clock shows only its first
// seconds, then you count in your head and stop it at ten.
export const TARGET = 10, SHOWN = 3, LIMIT = 15; // seconds
export const WIN = 0.1, NEAR = 0.5;
export const BIG = 2.05; // its plushies are giants

// How a stop at `t` seconds went. Rounded as the clock shows it, so what you see is what counts.
export function judge(t) {
  const off = Math.round(t * 100) / 100 - TARGET, gap = Math.round(Math.abs(off) * 100) / 100;
  return { off, gap, win: gap <= WIN, near: gap <= NEAR, side: off < 0 ? 'early' : 'late' };
}
export const clockText = (t) => (t > SHOWN ? '?.??' : t.toFixed(2));
