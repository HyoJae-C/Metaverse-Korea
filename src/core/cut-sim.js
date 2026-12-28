// The scissors machine (no DOM): middle-sized plushies hang on ribbons and a
// pair of scissors runs along its rail. It cuts just what lies between the
// blades, so a near miss leaves a strip for the next try.
import { ClawSim, PIT, AIM_SECONDS } from './claw3d.js';
import { pushOut } from './ledge-sim.js';

export const RIBBON = { w: 0.3, y: 6.1, cut: 5.05, len: 1.7 }; // width; where it is tied, where it is cut
export const MOUTH = 0.24; // between the open blades
export const THIN = 0.25; // a strip thinner than this part of the ribbon tears
export const HANGERS = [-2.1, 0, 2.1];
export const RUN = { reach: 3, speed: 4.2 };

export class CutSim extends ClawSim {
  constructor(opts) { super({ ...opts, chute: false }); this.trap = true; this.ribbons = []; this.x = -RUN.reach; this.way = 1; this.snip = 0; }
  // parts: what is left of the ribbon, [from, to] across it.
  hang(kind, at, parts = [[-RIBBON.w / 2, RIBBON.w / 2]]) {
    const top = Math.max(...this.kinds[kind].balls.map((b) => b[1] + b[3]));
    const b = this.add(kind, at, 0, 0, [0, 0, 0, 1]);
    // tied at the top of its head
    let k = 0;
    this.kinds[kind].balls.forEach((q, i) => { const g = this.kinds[kind].balls[k]; if (Math.abs(q[0]) < 0.2 && q[1] + q[3] > (Math.abs(g[0]) < 0.2 ? g[1] + g[3] : 0)) k = i; });
    const y = RIBBON.y - RIBBON.len - top + this.kinds[kind].balls[k][1] + this.kinds[kind].balls[k][3] - b.p[k * 3 + 1] - b.r[k];
    for (let i = 0; i < b.p.length; i += 3) { b.p[i + 1] += y; b.o[i + 1] += y; }
    b.c[1] += y;
    const r = { at, body: b, ball: k, len: RIBBON.y - b.p[k * 3 + 1] - b.r[k], parts, kind };
    this.ribbons.push(r);
    return r;
  }
  start() { if (this.phase !== 'idle') return false; this.to('aim'); this.caught = 0; return true; }
  press() {
    if (this.phase !== 'aim' || this.phaseT < 0.25) return null;
    this.to('shut'); return 'shut';
  }
  _claw(h) {
    this.phaseT += h;
    if (this.phase === 'aim') {
      this.x += this.way * RUN.speed * h;
      if (this.phaseT >= AIM_SECONDS) this.press();
      if (Math.abs(this.x) > RUN.reach) { this.x = Math.sign(this.x) * RUN.reach; this.way = -Math.sign(this.x); }
    } else if (this.phase === 'shut' && this.phaseT > 0.45) { this._cut(); this.to('open'); } else if (this.phase === 'open' && this.phaseT > (this.fell ? 3 : 1)) { this.to('idle'); this.events.push({ type: 'done', caught: this.caught, near: this.near }); }
    this.snip = this.phase === 'shut' ? Math.min(1, this.phaseT / 0.45) : this.phase === 'open' ? Math.max(0, 1 - this.phaseT / 0.5) : 0;
  }
  _cut() {
    this.near = false; this.fell = false;
    const a = this.x - MOUTH / 2, z = this.x + MOUTH / 2;
    for (const r of this.ribbons) {
      if (!r.body) continue;
      const was = width(r);
      r.parts = r.parts.flatMap(([f, t]) => [[f, Math.min(t, a - r.at)], [Math.max(f, z - r.at), t]].filter(([p, q]) => q - p > 1e-4));
      if (width(r) < was) { this.near = true; for (const b of [r.body]) for (let i = 0; i < b.v.length; i += 3) b.v[i] += 0.8; }
      if (width(r) < RIBBON.w * THIN) { r.parts = []; r.body = null; this.fell = true; }
    }
    this.events.push({ type: this.near ? 'cut' : 'shut' });
  }
  _fingers() { /* no claw here */ }
  _walls(b) {
    const { p } = b, W = PIT.w / 2, D = PIT.d / 2;
    for (let i = 0; i < b.n; i++) {
      const I = i * 3, r = b.r[i];
      if (p[I] < r - W) pushOut(b, I, 1, 0, 0, r - W - p[I], 0.1);
      if (p[I] > W - r) pushOut(b, I, -1, 0, 0, p[I] - W + r, 0.1);
      if (p[I + 2] < r - D) pushOut(b, I, 0, 0, 1, r - D - p[I + 2], 0.1);
      if (p[I + 2] > D - r) pushOut(b, I, 0, 0, -1, p[I + 2] - D + r, 0.1);
    }
    const r = this.ribbons.find((q) => q.body === b);
    if (!r) return;
    const I = r.ball * 3, x = p[I] - r.at, y = p[I + 1] + b.r[r.ball] - RIBBON.y, z = p[I + 2], d = Math.hypot(x, y, z);
    if (d > r.len) { const k = (r.len - d) / d; p[I] += x * k; p[I + 1] += y * k; p[I + 2] += z * k; }
  }
}
export const width = (r) => r.parts.reduce((s, [f, t]) => s + t - f, 0);
