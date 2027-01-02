// Foosball (테이블 축구) rules, no drawing: the home table's game
// (ui/foos-ui.js). Two teams of four rods each on a field 1.22 x 0.64 m; you
// slide all your rods together and kick with all your men at once. First to
// GOALS wins. Team 0 (red) kicks towards +x, team 1 (blue) towards -x.
export const FIELD = { x: 0.61, z: 0.32 }; // half sizes, to the walls
export const GOAL = 0.11; // half a goal's width
export const GOALS = 5;
export const BALL_R = 0.02;
// Each rod: where it is, how many men, whose.
export const RODS = [[-0.52, 1, 0], [-0.37, 2, 0], [-0.22, 3, 1], [-0.075, 4, 0], [0.075, 4, 1], [0.22, 3, 0], [0.37, 2, 1], [0.52, 1, 1]];
// Between two men of a rod with n of them, and how far that rod slides each way.
export const MEN = { 1: { gap: 0, slide: 0.13 }, 2: { gap: 0.24, slide: 0.16 }, 3: { gap: 0.19, slide: 0.1 }, 4: { gap: 0.15, slide: 0.066 } };
export const manZ = (n, i, slide = 0) => (i - (n - 1) / 2) * MEN[n].gap + slide * MEN[n].slide;
export const KICK_S = 0.16, KICK_REST = 0.32; // a kick's swing, and how soon the next may come
const MAN = { x: 0.018, z: 0.028 }; // half a man's foot
const REACH = 0.055; // a swinging foot meets the ball this far ahead (and a little behind)
const SLIDE_V = 7; // how fast the rods follow the finger (whole slides a second)
const MAX_V = 1.9, DRAG = 0.55, BOUNCE = 0.72;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function newGame(rand = Math.random) {
  const g = { score: [0, 0], slide: [0, 0], want: [0, 0], kick: [9, 9], lift: [0, 0], ball: null, wait: 0, still: 0, over: null, t: 0, rand };
  serve(g, rand() < 0.5 ? 0 : 1);
  return g;
}
// The ball comes in at the middle, rolling towards `to`'s men.
export function serve(g, to) {
  const a = (g.rand() - 0.5) * 1.2;
  g.ball = { x: 0, z: (g.rand() - 0.5) * 0.3, vx: (to === 0 ? -1 : 1) * 0.35, vz: a * 0.35 };
  g.wait = 0.9; g.still = 0; g.stuck = 0; g.by = null;
}
export function kick(g, team) { if (g.kick[team] > KICK_REST && !g.over) { g.kick[team] = 0; return true; } return false; }

// On by dt seconds. Returns what happened: 'kick', 'wall', 'block', 'goal0' / 'goal1' (who scored).
export function step(g, dt) {
  const out = [];
  while (dt > 0) { tick(g, Math.min(dt, 1 / 240), out); dt -= 1 / 240; }
  return out;
}
function tick(g, dt, out) {
  g.t += dt;
  const v = [0, 0];
  for (const k of [0, 1]) {
    const was = g.slide[k], to = clamp(g.want[k], -1, 1);
    g.slide[k] += clamp(to - was, -SLIDE_V * dt, SLIDE_V * dt);
    v[k] = (g.slide[k] - was) / dt;
    g.kick[k] += dt;
    g.lift[k] = Math.max(0, g.lift[k] - dt);
  }
  if (g.over) return;
  if (g.wait > 0) { g.wait -= dt; return; }
  const b = g.ball;
  b.x += b.vx * dt; b.z += b.vz * dt;
  const f = Math.exp(-DRAG * dt); b.vx *= f; b.vz *= f;
  // The walls, and the two goals in the end ones.
  if (Math.abs(b.z) > FIELD.z - BALL_R) { b.z = Math.sign(b.z) * (FIELD.z - BALL_R); if (Math.abs(b.vz) > 0.1) out.push('wall'); b.vz *= -BOUNCE; }
  if (Math.abs(b.x) > FIELD.x - BALL_R) {
    if (Math.abs(b.z) < GOAL) {
      if (Math.abs(b.x) > FIELD.x + BALL_R) {
        const who = b.x > 0 ? 0 : 1;
        g.score[who]++; out.push('goal' + who);
        if (g.score[who] >= GOALS) { g.over = { won: who }; g.ball = { x: Math.sign(b.x) * (FIELD.x + 0.03), z: b.z, vx: 0, vz: 0 }; } else serve(g, 1 - who);
        return;
      }
    } else { b.x = Math.sign(b.x) * (FIELD.x - BALL_R); if (Math.abs(b.vx) > 0.1) out.push('wall'); b.vx *= -BOUNCE; }
  }
  for (const [rx, n, team] of RODS) {
    const ahead = team ? -1 : 1, swing = g.kick[team] < KICK_S, dx = b.x - rx;
    if (Math.abs(dx) > REACH + 0.02) continue;
    for (let i = 0; i < n; i++) {
      const dz = b.z - manZ(n, i, g.slide[team]);
      if (Math.abs(dz) > MAN.z + BALL_R) continue;
      if (swing && dx * ahead > -0.045 && dx * ahead < REACH) { // kicked: off the side of the foot it goes that way
        const s = 1.25 + 0.45 * g.rand(), aim = clamp(dz / (MAN.z + BALL_R), -1, 1);
        b.vx = ahead * s; b.vz = aim * 0.75 + v[team] * MEN[n].slide * 0.25;
        b.x = rx + ahead * (MAN.x + BALL_R + 0.004);
        g.lift[team] = 0.3; g.by = team; // (my men in front lift their feet and let it through)
        out.push('kick');
        return;
      }
      if (g.lift[team] > 0 || swing || Math.abs(dx) > MAN.x + BALL_R) continue;
      // Blocked: stopped by the face it came at, or pushed along by the side of a foot.
      if (Math.abs(dz) < MAN.z + BALL_R * 0.4) {
        const side = dx >= 0 ? 1 : -1;
        b.x = rx + side * (MAN.x + BALL_R);
        if (b.vx * side < 0) { if (Math.abs(b.vx) > 0.25) out.push('block'); b.vx *= -0.35; b.vz = b.vz * 0.6 + v[team] * MEN[n].slide * 0.3; }
      } else { const side = dz >= 0 ? 1 : -1; b.z += side * 0.002; b.vz = side * Math.max(Math.abs(b.vz) * 0.5, 0.12); }
    }
  }
  b.vx = clamp(b.vx, -MAX_V, MAX_V); b.vz = clamp(b.vz, -1.2, 1.2);
  // Nobody can reach a ball that has stopped between rods: the table is given a knock.
  if (Math.hypot(b.x - (g.at?.x ?? 9), b.z - (g.at?.z ?? 9)) > 0.05) { g.at = { x: b.x, z: b.z }; g.still = 0; } else g.still += dt;
  // ...and one that rattles about between the same two rods comes in again, as at a real table.
  if (Math.abs(b.x - (g.zone ?? 9)) > 0.16) { g.zone = b.x; g.stuck = 0; } else g.stuck += dt;
  if (g.stuck > 9) { g.stuck = 0; out.push('dead'); serve(g, g.rand() < 0.5 ? 0 : 1); return; }
  if (g.still > 1.6) { g.still = 0; g.lift = [0.35, 0.35]; b.vx = (g.rand() < 0.5 ? -1 : 1) * 0.45; b.vz = (g.rand() - 0.5) * 0.6; }
}

// The computer player: follows the ball with the rod it is nearest to, a
// little late and a little off, and kicks when the ball is at its feet.
// level: 0 easy, 1 normal.
export const BOTS = [{ every: 0.3, off: 0.05, sure: 0.5, speed: 2.2 }, { every: 0.16, off: 0.024, sure: 0.8, speed: 4 }];
export function bot(g, team, level, mind, dt) {
  const L = BOTS[level], b = g.ball, ahead = team ? -1 : 1;
  mind.t = (mind.t || 0) - dt;
  if (mind.t <= 0) {
    mind.t = L.every;
    // The rod the ball gets to next (or is at).
    const mine = RODS.filter((r) => r[2] === team).map(([x, n]) => ({ x, n, d: (b.x - x) * ahead })).filter((r) => r.d > -0.05).sort((p, q) => p.d - q.d)[0] || { n: 1 };
    const z = b.z + b.vz * 0.12 + (g.rand() - 0.5) * 2 * L.off;
    let best = 0, bd = 9;
    for (let i = 0; i < mine.n; i++) { const s = clamp((z - manZ(mine.n, i)) / MEN[mine.n].slide, -1, 1), d = Math.abs(manZ(mine.n, i, s) - z) + Math.abs(s - g.slide[team]) * 0.01; if (d < bd) { bd = d; best = s; } }
    mind.to = best;
    const at = RODS.some(([x, n, k]) => k === team && (b.x - x) * ahead > -0.035 && (b.x - x) * ahead < REACH - 0.005 && [...Array(n).keys()].some((i) => Math.abs(b.z - manZ(n, i, g.slide[team])) < MAN.z + BALL_R));
    if (at && g.wait <= 0 && g.rand() < L.sure) kick(g, team);
  }
  g.want[team] += clamp((mind.to ?? 0) - g.want[team], -L.speed * dt, L.speed * dt);
}
