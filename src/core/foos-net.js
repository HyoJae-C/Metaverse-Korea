// A foosball match with a friend, as short messages (ui/foos-ui.js): red's
// 's' (the ball, red's rods and kicks, the score) and blue's 'g' (rods and
// kicks). Anything out of bounds is dropped.
import { FIELD, GOALS } from './foos.js';
const i = Math.round;
export const packState = (g, kicks) => 's' + [i(g.ball.x * 1000), i(g.ball.z * 1000), i(g.ball.vx * 100), i(g.ball.vz * 100), i(g.slide[0] * 100), kicks, ...g.score].join(',');
export const packMine = (want, kicks) => 'g' + [i(want * 100), kicks].join(',');
const nums = (msg, n) => (new RegExp(`^[sg]-?\\d{1,4}(,-?\\d{1,4}){${n - 1}}$`).test(msg) ? msg.slice(1).split(',').map(Number) : null);
export function readState(msg) {
  const v = nums(msg, 8);
  if (!v || v[6] < 0 || v[7] < 0 || v[6] > GOALS || v[7] > GOALS) return null;
  const [x, z, vx, vz, slide] = [v[0] / 1000, v[1] / 1000, v[2] / 100, v[3] / 100, v[4] / 100];
  if (Math.abs(x) > FIELD.x + 0.1 || Math.abs(z) > FIELD.z || Math.abs(vx) > 3 || Math.abs(vz) > 3 || Math.abs(slide) > 1) return null;
  return { x, z, vx, vz, slide, kicks: v[5], score: [v[6], v[7]] };
}
export function readMine(msg) {
  const v = nums(msg, 2);
  return v && Math.abs(v[0]) <= 100 ? { want: v[0] / 100, kicks: v[1] } : null;
}
