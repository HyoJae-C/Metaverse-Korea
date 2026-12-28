// The pusher (no DOM): a plate slides in and out of the back wall. You drop
// balls on it; they crowd what lies on the shelf, and plushies go over the
// edge. Balls that fall are gone.
import { LedgeSim, pushOut } from './ledge-sim.js';
import { PIT, AIM_SECONDS } from './claw3d.js';

export const BALL = { r: 0.34, mass: 0.7 };
export const PUSH = { edge: 1.9, top: 0.9, mid: -0.75, swing: 0.75, beat: 3.2, drop: 5.2, reach: 2.9 }; // the plate: its top, how far it comes, seconds a turn
export const BALLS = 3; // a round
export const PUSH_FULL = 13;
const MU = 0.55;

export class PushSim extends LedgeSim {
  constructor(opts) {
    super({ ledge: { z: PUSH.edge, lip: 0 }, ...opts, kinds: { ...opts.kinds, ball: { balls: [[0, BALL.r, 0, BALL.r]], mass: BALL.mass } } });
    this.trap = true; this.run = 0; this.x = 0; this.balls = 0; this.wait = 0;
    this.plate = this.oldPlate = this._plateAt();
  }
  _plateAt() { return PUSH.mid - PUSH.swing * Math.cos((this.run / PUSH.beat) * Math.PI * 2); }
  start() { if (this.phase !== 'idle') return false; this.gate = false; this.to('aim'); this.balls = BALLS; this.wait = 0; this.caught = 0; return true; }
  press() {
    if (this.phase !== 'aim' || !this.balls || this.wait > 0) return null;
    this.balls--; this.wait = this.balls ? 0.5 : PUSH.beat * 2.2;
    this.add('ball', this.x, PUSH.drop, -PIT.d / 2 + 0.55, [0, 0, 0, 1]);
    this.events.push({ type: 'ball' });
    if (!this.balls) this.to('open');
    return 'ball';
  }
  _claw(h, stick) {
    this.oldPlate = this.plate;
    if (this.phase === 'idle') return;
    this.phaseT += h; this.run += h; this.plate = this._plateAt();
    this.x = Math.max(-PUSH.reach, Math.min(PUSH.reach, this.x + stick.x * 3 * h));
    if (this.wait > 0) this.wait -= h;
    if (this.phase === 'aim' && this.phaseT >= AIM_SECONDS) this.press();
    if (this.phase === 'open' && this.wait <= 0) { this.to('idle'); this.events.push({ type: 'done', caught: this.caught }); }
  }
  _fingers() { /* no claw here */ }
  _walls(b) {
    const { p, o } = b, move = this.plate - this.oldPlate;
    for (let i = 0; i < b.n; i++) {
      const I = i * 3, r = b.r[i], dy = p[I + 1] - PUSH.top, dz = p[I + 2] - this.plate;
      // the plate: on its top, against its front, or round its edge between them
      if (dy < r && dz < r) {
        if (dz <= 0 && (o[I + 1] >= PUSH.top || dy > dz)) pushOut(b, I, 0, 1, 0, r - dy, MU, move);
        else if (dy <= 0) pushOut(b, I, 0, 0, 1, r - dz, MU, move);
        else { const d = Math.hypot(dy, dz); if (d < r && d > 1e-6) pushOut(b, I, 0, dy / d, dz / d, r - d, MU, move); }
      }
    }
    super._walls(b);
  }
  _judge() {
    for (let i = this.bodies.length - 1; i >= 0; i--) if (this.bodies[i].kind === 'ball' && this.bodies[i].c[1] < -2.2) { this.bodies.splice(i, 1); this.events.push({ type: 'gone' }); }
    super._judge();
  }
  // Plushies on the shelf and on the plate, with a few balls among them.
  heap(list) {
    list.forEach((kind, i) => {
      const front = i < 6;
      this.add(kind, front ? -2.75 + i * 1.1 : (this.rand() - 0.5) * 5.4, front ? 0.9 : PUSH.top + 0.6 + (i - 6) * 0.35, front ? 0.9 : -2.2 + this.rand() * 0.5);
    });
  }
}
