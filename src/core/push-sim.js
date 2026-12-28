// The pusher (no DOM): a plate slides in and out of the back wall. You drop
// tiny plushies on it (Yozi 2026-12-29: plushies, not balls); they crowd what
// lies on the shelf, and the bigger ones go over the edge. Tiny ones that fall
// go back into the dropper: only the bigger ones are prizes.
import { LedgeSim, pushOut } from './ledge-sim.js';
import { PIT, AIM_SECONDS } from './claw3d.js';

export const MINI = 0.62; // the tiny ones next to the prizes
export const isMini = (kind) => kind.startsWith('mini:');
export const miniLook = (kind) => kind.replace('mini:', '');
// (two or three balls each: dozens of them lie about)
const minis = (kinds) => Object.fromEntries(Object.entries(kinds).filter(([, k]) => !k.rare).map(([id, k]) => ['mini:' + id, { balls: k.balls.slice(0, k.balls[1][1] > 1 ? 2 : 3).map((b) => b.map((v) => v * MINI)), mass: 0.7 }]));
export const PUSH = { edge: 1.9, top: 0.9, mid: -0.75, swing: 0.75, beat: 3.2, drop: 5.2, reach: 2.9 }; // the plate: its top, how far it comes, seconds a turn
export const DROPS = 3; // a round
export const PUSH_FULL = 13;
export const PRIME = 8; // tiny ones already in it
const MU = 0.55;

export class PushSim extends LedgeSim {
  constructor(opts) {
    super({ ledge: { z: PUSH.edge, lip: 0 }, ...opts, kinds: { ...opts.kinds, ...minis(opts.kinds) } });
    this.tiny = Object.keys(this.kinds).filter(isMini);
    this.next = this._pick();
    this.trap = true; this.run = 0; this.x = 0; this.drops = 0; this.wait = 0;
    this.plate = this.oldPlate = this._plateAt();
  }
  _pick() { return this.tiny[Math.floor(this.rand() * this.tiny.length)]; }
  _plateAt() { return PUSH.mid - PUSH.swing * Math.cos((this.run / PUSH.beat) * Math.PI * 2); }
  start() { if (this.phase !== 'idle') return false; this.gate = false; this.to('aim'); this.drops = DROPS; this.wait = 0; this.caught = 0; return true; }
  press() {
    if (this.phase !== 'aim' || !this.drops || this.wait > 0) return null;
    this.drops--; this.wait = this.drops ? 0.5 : PUSH.beat * 2.2;
    this.add(this.next, this.x, PUSH.drop, -PIT.d / 2 + 0.6, [0, 0, 0, 1]);
    this.next = this._pick();
    this.events.push({ type: 'drop' });
    if (!this.drops) this.to('open');
    return 'drop';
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
    for (let i = this.bodies.length - 1; i >= 0; i--) if (isMini(this.bodies[i].kind) && this.bodies[i].c[1] < -2.2) { this.bodies.splice(i, 1); this.events.push({ type: 'gone' }); }
    super._judge();
  }
  // Prizes on the shelf and on the plate, with a few tiny ones on top.
  heap(list) {
    list.forEach((kind, i) => {
      const front = i < 6;
      this.add(kind, front ? -2.75 + i * 1.1 : (this.rand() - 0.5) * 5.4, front ? 0.9 : PUSH.top + 0.6 + (i - 6) * 0.35, front ? 0.9 : -2.2 + this.rand() * 0.5);
    });
    for (let i = 0; i < PRIME; i++) this.add(this._pick(), (this.rand() - 0.5) * 6, 3 + i * 0.3, -2.2);
  }
}
