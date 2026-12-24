// The sauna and the ice hole in Rovaniemi (Yozi 2026-12-24): how hot you get on
// the benches, how long you last in the water. Rules only, no three.js.
//
// Sauna: heat 0-100 climbs while you sit, quicker on the upper bench, and every
// ladle of water on the stones (löyly, by anyone in the room) adds a wave.
// Outside it fades. Avanto: you go in with 6 seconds of warmth, and up to 14
// more from your heat. A calm breath on time wins some back, a little less each
// time, a gasp loses one: so everybody climbs out in the end.
export const LOWER = 3.2, UPPER = 4.6, WAVE = 11, LADLE = 4; // heat a second on each bench, of a ladle; seconds between ladles
export const FADE = 1.6; // heat lost a second outside
export const BREATH = 4, ON_TIME = 0.42; // seconds a breath takes (in, then out); how near its top counts
export const GOOD_DIP = 10, HOT = 60; // seconds in the water, and heat before it, that make a proper avanto (XP)

export const heatUp = (heat, dt, upper) => Math.min(100, heat + dt * (upper ? UPPER : LOWER));
export const heatDown = (heat, dt) => Math.max(0, heat - dt * FADE);
export const wave = (heat) => Math.min(100, heat + WAVE);

export class Dip {
  constructor(heat) { this.heat = Math.max(0, Math.min(100, heat || 0)); this.full = this.warm = 6 + this.heat * 0.14; this.t = 0; this.good = 0; this.tapped = -1; }
  // 0 … 1 … 0 through a breath.
  get lungs() { return (1 - Math.cos((this.t / BREATH) * Math.PI * 2)) / 2; }
  tick(dt) { if (this.over) return; this.t += dt; this.warm = Math.max(0, this.warm - dt); }
  get over() { return this.warm <= 0; }
  // Once a breath: 'good' at its top, else 'gasp'; null: this breath is taken already.
  breathe() {
    const n = Math.floor(this.t / BREATH);
    if (this.over || n === this.tapped) return null;
    this.tapped = n;
    if (Math.abs(this.t - (n + 0.5) * BREATH) > ON_TIME) { this.warm = Math.max(0, this.warm - 1); return 'gasp'; }
    this.warm = Math.min(this.full, this.warm + 2.8 * 0.9 ** this.good++);
    return 'good';
  }
  get proper() { return this.heat >= HOT && this.t >= GOOD_DIP; }
}
