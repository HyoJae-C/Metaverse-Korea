// The cutter machine (no DOM): middle-sized plushies hang on thin threads and
// a very thin blade runs along its rail (Yozi 2026-12-29: a cutter and a
// thread, not scissors). Stopped just there, it cuts; a hair off, it doesn't.
import { ClawSim, PIT, AIM_SECONDS } from './claw3d.js';
import { pushOut } from './ledge-sim.js';

export const THREAD = { w: 0.03, y: 6.1, cut: 5.05, len: 1.7 }; // how thick; where it is tied, where it is cut
export const BLADE = 0.015; // how thin
export const HIT = (THREAD.w + BLADE) / 2; // they touch
export const NEAR = 0.15; // brushed past it: the plushie swings
export const HANGERS = [-2.1, 0, 2.1];
// Fast, and never at one pace for long: at a steady 3 it was too easy (Yozi 2026-12-29).
export const RUN = { reach: 3, slow: 4, fast: 7.5, hold: [0.3, 0.8] };

export class ThreadSim extends ClawSim {
  constructor(opts) { super({ ...opts, chute: false }); this.trap = true; this.threads = []; this.x = -RUN.reach; this.way = 1; this.stab = 0; this.v = this.goal = RUN.slow; this.keep = 0; }
  hang(kind, at) {
    const top = Math.max(...this.kinds[kind].balls.map((b) => b[1] + b[3]));
    const b = this.add(kind, at, 0, 0, [0, 0, 0, 1]);
    // tied at the top of its head
    let k = 0;
    this.kinds[kind].balls.forEach((q, i) => { const g = this.kinds[kind].balls[k]; if (Math.abs(q[0]) < 0.2 && q[1] + q[3] > (Math.abs(g[0]) < 0.2 ? g[1] + g[3] : 0)) k = i; });
    const y = THREAD.y - THREAD.len - top + this.kinds[kind].balls[k][1] + this.kinds[kind].balls[k][3] - b.p[k * 3 + 1] - b.r[k];
    for (let i = 0; i < b.p.length; i += 3) { b.p[i + 1] += y; b.o[i + 1] += y; }
    b.c[1] += y;
    const r = { at, body: b, ball: k, len: THREAD.y - b.p[k * 3 + 1] - b.r[k], kind };
    this.threads.push(r);
    return r;
  }
  start() { if (this.phase !== 'idle') return false; this.to('aim'); this.caught = 0; return true; }
  // since: seconds from the last picture to the finger, which the blade has moved on by.
  press(since = 0) {
    if (this.phase !== 'aim' || this.phaseT < 0.25) return null;
    this.x = Math.max(-RUN.reach, Math.min(RUN.reach, this.x + this.way * this.v * since));
    this.to('shut'); return 'shut';
  }
  _claw(h) {
    this.phaseT += h;
    if (this.phase === 'aim') {
      if ((this.keep -= h) <= 0) { this.goal = RUN.slow + this.rand() * (RUN.fast - RUN.slow); this.keep = RUN.hold[0] + this.rand() * (RUN.hold[1] - RUN.hold[0]); }
      this.v += (this.goal - this.v) * 10 * h;
      this.x += this.way * this.v * h;
      if (this.phaseT >= AIM_SECONDS) this.press();
      if (Math.abs(this.x) > RUN.reach) { this.x = Math.sign(this.x) * RUN.reach; this.way = -Math.sign(this.x); }
    } else if (this.phase === 'shut' && this.phaseT > 0.45) { this._cut(); this.to('open'); } else if (this.phase === 'open' && this.phaseT > (this.fell ? 3 : 1)) { this.to('idle'); this.events.push({ type: 'done', caught: this.caught, near: this.near }); }
    this.stab = this.phase === 'shut' ? Math.min(1, this.phaseT / 0.45) : this.phase === 'open' ? Math.max(0, 1 - this.phaseT / 0.5) : 0;
  }
  _cut() {
    this.near = false; this.fell = false;
    for (const r of this.threads) {
      const off = Math.abs(this.x - r.at);
      if (!r.body || off > NEAR) continue;
      this.near = true;
      if (off <= HIT) { r.body = null; this.fell = true; } else for (let i = 0; i < r.body.v.length; i += 3) r.body.v[i] += 0.8;
    }
    this.events.push({ type: this.fell ? 'cut' : 'shut' });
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
    const r = this.threads.find((q) => q.body === b);
    if (!r) return;
    const I = r.ball * 3, x = p[I] - r.at, y = p[I + 1] + b.r[r.ball] - THREAD.y, z = p[I + 2], d = Math.hypot(x, y, z);
    if (d > r.len) { const k = (r.len - d) / d; p[I] += x * k; p[I + 1] += y * k; p[I + 2] += z * k; }
  }
}
