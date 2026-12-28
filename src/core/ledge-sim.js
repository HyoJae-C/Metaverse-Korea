// A machine whose floor stops short of the front glass: plushies lie on a
// shelf, pile up against a low lip along its edge, and whatever goes over it
// falls into the prize box (no DOM). Same plushies as core/claw3d.js.
import { ClawSim, PIT } from './claw3d.js';

export const LEDGE = { z: 1.3, lip: 0.35 }; // where the shelf ends, and how high its lip is
const MU_SHELF = 0.6, MU_LIP = 0.2, MU_GLASS = 0.15, LIP_R = 0.08;

export class LedgeSim extends ClawSim {
  constructor(opts) { super({ ...opts, chute: false }); this.ledge = { ...LEDGE, ...opts.ledge }; this.gate = true; }
  // (a gate along the edge until the first round, so nothing falls while the heap settles)
  start() { this.gate = false; return super.start(); }

  // Over the edge, on its way down.
  falling(b) { return b.c[2] > this.ledge.z && b.c[1] < this.ledge.lip; }

  _walls(b) {
    const { p } = b, W = PIT.w / 2, D = PIT.d / 2, { z: edge, lip } = this.ledge;
    for (let i = 0; i < b.n; i++) {
      const I = i * 3, r = b.r[i];
      if (p[I] < r - W) pushOut(b, I, 1, 0, 0, r - W - p[I], MU_GLASS);
      if (p[I] > W - r) pushOut(b, I, -1, 0, 0, p[I] - W + r, MU_GLASS);
      if (p[I + 2] < r - D) pushOut(b, I, 0, 0, 1, r - D - p[I + 2], MU_GLASS);
      if (p[I + 2] > D - r) pushOut(b, I, 0, 0, -1, p[I + 2] - D + r, MU_GLASS);
      if (this.gate && p[I + 2] > edge - r) pushOut(b, I, 0, 0, -1, p[I + 2] - edge + r, MU_GLASS);
      // the shelf, or past the edge its front
      if (b.o[I + 2] <= edge) { if (p[I + 1] < r) pushOut(b, I, 0, 1, 0, r - p[I + 1], MU_SHELF); }
      else if (p[I + 1] < 0 && p[I + 2] < edge + r) pushOut(b, I, 0, 0, 1, edge + r - p[I + 2], MU_GLASS);
      // the lip: a round-topped wall along the edge
      const dz = p[I + 2] - edge, up = p[I + 1] - Math.min(lip, Math.max(0, p[I + 1])), d = Math.hypot(dz, up), pen = r + LIP_R - d;
      if (pen > 0 && d > 1e-6 && p[I + 1] > -r) pushOut(b, I, 0, up / d, dz / d, pen, MU_LIP);
    }
  }
}
// Ball I of a plushie out along n by pen, rubbing on the way (move: how far what it touches has just gone along z).
export function pushOut({ p, o }, I, nx, ny, nz, pen, mu, move = 0) {
  p[I] += nx * pen; p[I + 1] += ny * pen; p[I + 2] += nz * pen;
  let x = p[I] - o[I], y = p[I + 1] - o[I + 1], z = p[I + 2] - o[I + 2] - move;
  const n = x * nx + y * ny + z * nz;
  x -= n * nx; y -= n * ny; z -= n * nz;
  const t = Math.hypot(x, y, z);
  if (t > 1e-9) { const k = Math.min(1, (mu * pen) / t); p[I] -= x * k; p[I + 1] -= y * k; p[I + 2] -= z * k; }
}
