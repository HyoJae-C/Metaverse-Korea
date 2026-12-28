// The two-bar machine (no DOM): a present lies across two bars. The claw is
// too weak to carry it off, but each grab shifts or turns it a little; once it
// slips between the bars, or off them, it is opened: inside is a middle-sized
// plushie (Yozi 2026-12-29).
import { ClawSim, PIT } from './claw3d.js';
import { pushOut } from './ledge-sim.js';

export const MID = 1.45; // its plushies next to the claw machine's
// A present and the balls that fill it; its kind says what is in it.
export const BOX = [1.3, 1.0, 2.4];
const BOX_BALLS = [], R = 0.3;
for (const x of [-1, 1]) for (const y of [-1, 1]) for (let i = -3; i <= 3; i++) BOX_BALLS.push([x * (BOX[0] / 2 - R), y * (BOX[1] / 2 - R), (i / 3) * (BOX[2] / 2 - R), R]);
export const boxOf = (kind) => 'box:' + kind;
export const inBox = (box) => box.replace('box:', '');
export const isBox = (kind) => kind.startsWith('box:');
export const boxKinds = (kinds) => Object.fromEntries(Object.keys(kinds).map((k) => [boxOf(k), { balls: BOX_BALLS, mass: 10 }]));
export const BARS = { y: 1.5, z: [-0.85, 0.85], r: 0.15, stop: 0.6 }; // from one stopper to the other (where the claw can still reach); y: their middle
export const BARS_GRIP = { shut: 75, lift: 24, carry: 3, w: 0.5 };
const MU_BAR = 0.9, MU_GLASS = 0.1; // (rubber sleeves)

export const midKinds = (kinds) => Object.fromEntries(Object.entries(kinds).map(([id, k]) => [id, { ...k, balls: k.balls.map((b) => b.map((v) => v * MID)), mass: k.mass * 1.6 }]));

export class BarsSim extends ClawSim {
  constructor(opts) { super({ grip: BARS_GRIP, low: BARS.y + 1.6, home: { x: -2.35, z: 1.9 }, ...opts, chute: false }); this.trap = true; this.bars = { ...BARS, ...opts.bars }; }
  // Laid across the bars, a little askew. kind: what is in it.
  lay(kind, x = 0) {
    const t = (this.rand() - 0.5) * 0.4;
    return this.add(boxOf(kind), x, BARS.y + 0.9, 0, [0, Math.sin(t / 2), 0, Math.cos(t / 2)]);
  }
  // One wedged with most of it below the bars is squeezed through after a moment.
  step(dt, stick) {
    super.step(dt, stick);
    for (const b of this.bodies) {
      b.hung = b.c[1] < this.bars.y - 0.2 ? (b.hung || 0) + dt : 0;
      if (b.hung > 0.8) b.slip = true;
    }
  }
  _walls(b) {
    const { p } = b, W = PIT.w / 2 - BARS.stop, D = PIT.d / 2, { y, z, r: R } = this.bars;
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
