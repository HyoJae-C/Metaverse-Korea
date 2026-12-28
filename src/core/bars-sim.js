// The two-bar machine (no DOM): a middle-sized plushie lies across two bars.
// The claw is too weak to carry it off, but each grab shifts or turns it a
// little; once it slips between the bars, or off them, it is yours.
import { ClawSim, PIT } from './claw3d.js';
import { pushOut } from './ledge-sim.js';

export const MID = 1.45; // its plushies next to the claw machine's
export const BARS = { y: 1.5, z: [-0.74, 0.74], r: 0.15 }; // along the whole width; y: their middle
export const BARS_GRIP = { shut: 75, lift: 24, carry: 3, w: 0.5 };
const MU_BAR = 0.7, MU_GLASS = 0.1; // (rubber sleeves)

export const midKinds = (kinds) => Object.fromEntries(Object.entries(kinds).map(([id, k]) => [id, { ...k, balls: k.balls.map((b) => b.map((v) => v * MID)), mass: k.mass * 1.6 }]));

export class BarsSim extends ClawSim {
  constructor(opts) { super({ grip: BARS_GRIP, low: BARS.y + 1.6, home: { x: -2.35, z: 1.9 }, ...opts, chute: false }); this.trap = true; this.bars = { ...BARS, ...opts.bars }; }
  // Laid across the bars, a little askew: tall ones on their backs, wide ones sideways.
  lay(kind, x = 0) {
    const { balls } = this.kinds[kind], span = (a) => Math.max(...balls.map((b) => b[a] + b[3])) - Math.min(...balls.map((b) => b[a] - b[3]));
    const t = (this.rand() - 0.5) * 0.5, wide = span(0) > span(1), a = wide ? 0 : -Math.PI / 4, y = (wide ? Math.PI / 2 : 0) + t;
    const c = Math.cos(y / 2), s = Math.sin(y / 2);
    return this.add(kind, x, BARS.y + 1.2, 0, [c * Math.sin(a), s * Math.cos(a), -s * Math.sin(a), c * Math.cos(a)]);
  }
  // One hanging by its head, most of it below the bars, is squeezed through after a moment.
  step(dt, stick) {
    super.step(dt, stick);
    for (const b of this.bodies) {
      b.hung = b.c[1] < this.bars.y - 0.2 ? (b.hung || 0) + dt : 0;
      if (b.hung > 0.8) b.slip = true;
    }
  }
  _walls(b) {
    const { p } = b, W = PIT.w / 2, D = PIT.d / 2, { y, z, r: R } = this.bars;
    for (let i = 0; i < b.n; i++) {
      const I = i * 3, r = b.r[i];
      if (p[I] < r - W) pushOut(b, I, 1, 0, 0, r - W - p[I], MU_GLASS);
      if (p[I] > W - r) pushOut(b, I, -1, 0, 0, p[I] - W + r, MU_GLASS);
      if (p[I + 2] < r - D) pushOut(b, I, 0, 0, 1, r - D - p[I + 2], MU_GLASS);
      if (p[I + 2] > D - r) pushOut(b, I, 0, 0, -1, p[I + 2] - D + r, MU_GLASS);
      if (!b.slip) for (const at of z) {
        const dy = p[I + 1] - y, dz = p[I + 2] - at, d = Math.hypot(dy, dz), pen = r + R - d;
        if (pen > 0 && d > 1e-6) pushOut(b, I, 0, dy / d, dz / d, pen, MU_BAR);
      }
    }
  }
}
