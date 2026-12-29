// The rules of dalgona ppopgi (달고나 뽑기): scratch the stamped shape out of
// a thin sugar candy with a needle before the cracks go through. No DOM and
// no three.js. Units: the candy is a disc of radius 100. The numbers come from
// a made-up hand playing 100 rounds a shape (12-28), not from people yet.
import { SHAPES, SHAPE_IDS } from './dalgona-shapes.js';

export const PRICE = 1000; // won ...
export const ROUNDS = 3; // ... for this many
export const PIN = 'acc-dalgona-pin'; // all five shapes out whole: the hairpin
export const RULE = {
  tol: 6, // this close to the line still counts as on it
  dig: 5.5, // the needle wears the groove this far either side
  digRate: 2.2, // groove depth per second under the needle
  safe: 42, // units a second: faster than this strains the candy
  fast: 34, // strain a second for each 100% over the safe speed
  off: 30, // strain a second when just off the line (more further off)
  press: 30, // strain a second when leaning on a groove that is already through
  heal: 10, // strain that eases a second with the needle up
  cool: 35, // seconds until the candy has gone cold ...
  coolMax: 1, // ... and brittle: up to this much more strain
  hard: { circle: 1.2, heart: 1.25, star: 0.77, umbrella: 0.77, tower: 1.3 },
  wet: 6, // seconds a wet needle halves the strain
};
const SCAR = 100 / 3; // strain for each crack; the third goes through

// The line as points `step` apart: { x, y, d (how deep, 0..1), weak }.
export function outline(id, step = 2.4) {
  const p = SHAPES[id](), out = [];
  let left = 0;
  for (let i = 1; i < p.length; i++) {
    const [ax, ay] = p[i - 1], [bx, by] = p[i], d = Math.hypot(bx - ax, by - ay);
    if (!d) continue;
    let s = left;
    for (; s < d; s += step) out.push({ x: ax + (bx - ax) * s / d, y: ay + (by - ay) * s / d, d: 0, weak: 1 });
    left = s - d;
  }
  // Thin parts (another stretch of the line close by) and sharp corners are weak.
  const n = out.length;
  out.forEach((a, i) => {
    let near = 99;
    for (let j = 0; j < n; j++) {
      const gap = Math.min(Math.abs(i - j), n - Math.abs(i - j)) * step;
      if (gap >= 34) near = Math.min(near, Math.hypot(a.x - out[j].x, a.y - out[j].y));
    }
    const b = out[(i + n - 3) % n], c = out[(i + 3) % n];
    const ux = a.x - b.x, uy = a.y - b.y, vx = c.x - a.x, vy = c.y - a.y;
    if (near < 20) a.weak = 1.6;
    else if (Math.abs(Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy)) > 0.9) a.weak = 1.4;
  });
  return out;
}

export class Dalgona {
  constructor(id) {
    this.id = id; this.pts = outline(id);
    this.strain = 0; this.scar = 0; this.t = 0; this.speed = 0;
    this.wetLeft = 0; this.wetUsed = false;
    this.over = null; // 'won' or 'broke' (why: 'fast', 'off' or 'press')
    this.why = null; this.last = null;
  }
  get done() { return this.pts.reduce((s, p) => s + (p.d >= 1), 0) / this.pts.length; }
  // Dip the needle in water: once a round.
  wet() { if (this.wetUsed || this.over) return false; this.wetUsed = true; this.wetLeft = RULE.wet; return true; }
  _ease(k, dt) { this.strain = Math.max(this.scar * SCAR, this.strain - RULE.heal * k * dt); }
  // x, y: the needle; down: scratching. What happened: { near (to the line),
  // deep (how far through there), cut (points just gone through), crack, why, max (the worst strain) }.
  step(dt, x, y, down) {
    const ev = { near: 99, deep: 0, cut: 0, crack: false, why: null, max: 0 };
    if (this.over || !(dt > 0)) return ev;
    if (this.last || down) this.t += dt;
    this.wetLeft = Math.max(0, this.wetLeft - dt);
    if (!down) { this.last = null; this.speed = 0; this._ease(1, dt); return ev; }
    const from = this.last || [x, y], dx = x - from[0], dy = y - from[1], l2 = dx * dx + dy * dy, v = Math.sqrt(l2) / dt;
    this.speed += (v - this.speed) * Math.min(1, dt * 10);
    let best = null, through = 0, under = 0;
    // (along the way it came, so a quick hand doesn't skip over the line; a
    // fast sweep barely marks it: the time spent over it is what counts)
    const bite = RULE.digRate * dt * Math.min(1, 2 * RULE.dig / Math.max(2 * RULE.dig, v * dt));
    for (const p of this.pts) {
      const e = Math.hypot(p.x - x, p.y - y);
      if (e < ev.near) { ev.near = e; best = p; }
      const u = l2 ? Math.max(0, Math.min(1, ((p.x - from[0]) * dx + (p.y - from[1]) * dy) / l2)) : 0;
      if (Math.hypot(p.x - from[0] - dx * u, p.y - from[1] - dy * u) >= RULE.dig) continue;
      under++;
      if (p.d >= 1) through++;
      else if ((p.d = Math.min(1, p.d + bite)) >= 1) ev.cut++;
    }
    ev.deep = best.d;
    this.last = [x, y];
    let add = 0;
    const load = (n, why) => { if (n > 0) { add += n; if (n > ev.max) { ev.max = n; ev.why = why; } } };
    load((this.speed / RULE.safe - 1) * RULE.fast, 'fast');
    if (ev.near > RULE.tol) load(RULE.off * (1 + (ev.near - RULE.tol) / 8), 'off');
    else if (under && through === under && this.speed < 12) load(RULE.press, 'press');
    if (add > 0) this.strain += add * dt * RULE.hard[this.id] * best.weak * (1 + RULE.coolMax * Math.min(1, this.t / RULE.cool)) * (this.wetLeft ? 0.5 : 1);
    else this._ease(0.25, dt);
    const s = Math.min(3, Math.floor(this.strain / SCAR + 1e-6));
    if (s > this.scar) { this.scar = s; ev.crack = true; this.why = ev.why; }
    if (this.scar >= 3) this.over = 'broke';
    else if (this.done >= 0.985) this.over = 'won';
    return ev;
  }
}

// ---- the candy as pieces ----
// How far out the candy goes at an angle: pressed by hand, not quite round.
export const rimAt = (a) => 100 * (1 + 0.012 * Math.sin(3 * a + 1) + 0.007 * Math.sin(7 * a));
export const area = (p) => p.reduce((s, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - u * y; }, 0) / 2;

// What is round the shape, in about `count` pieces: [{ from, to (points of the
// line they hang on by, `to` past `from`, both may pass the end), mid (its
// angle), poly }]. Each cut runs straight out from a point of the line with
// nothing of the shape beyond it, so no piece crosses the shape or another.
export function rimPieces(pts, count = 10) {
  const n = pts.length, turn = Math.sign(area(pts.map((p) => [p.x, p.y])));
  const clear = [];
  pts.forEach((p, i) => {
    const r = Math.hypot(p.x, p.y), cx = p.x / r, cy = p.y / r;
    for (let j = 0; j < n; j++) {
      const a = pts[j], b = pts[(j + 1) % n];
      if (j === i || (j + 1) % n === i) continue;
      const sa = cx * a.y - cy * a.x, sb = cx * b.y - cy * b.x;
      if ((sa > 0) === (sb > 0)) continue;
      const u = sa / (sa - sb);
      if ((a.x + (b.x - a.x) * u) * cx + (a.y + (b.y - a.y) * u) * cy > r) return;
    }
    clear.push({ i, a: Math.atan2(p.y, p.x) });
  });
  const off = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  const cuts = new Set();
  for (let k = 0; k < count; k++) { const at = 0.3 + k * Math.PI * 2 / count; cuts.add(clear.reduce((m, c) => (off(c.a, at) < off(m.a, at) ? c : m)).i); }
  const at = [...cuts].sort((a, b) => a - b);
  return at.map((from, k) => {
    const to = at[k + 1] ?? at[0] + n, poly = [];
    for (let i = from; i <= to; i++) poly.push([pts[i % n].x, pts[i % n].y]);
    const a0 = Math.atan2(pts[from].y, pts[from].x), a1 = Math.atan2(pts[to % n].y, pts[to % n].x);
    const span = (((a1 - a0) * turn) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    const m = Math.max(3, Math.ceil(span / 0.09));
    for (let i = m; i >= 0; i--) { const a = a0 + turn * span * i / m; poly.push([rimAt(a) * Math.cos(a), rimAt(a) * Math.sin(a)]); }
    return { from, to, mid: a0 + turn * span / 2, poly };
  });
}

// A piece snapped in two along the line through (x, y) in direction (dx, dy).
export function snap(poly, x, y, dx, dy) {
  const side = ([px, py]) => (px - x) * -dy + (py - y) * dx;
  return [1, -1].map((s) => {
    const out = [];
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length], sa = side(a) * s, sb = side(b) * s;
      if (sa >= 0) out.push(a);
      if ((sa > 0 && sb < 0) || (sa < 0 && sb > 0)) { const u = sa / (sa - sb); out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]); }
    });
    return out;
  }).filter((p) => p.length > 2 && Math.abs(area(p)) > 1);
}

// ---- what is kept ----
// Rounds paid for and not played yet, and how often each shape came out whole
// (saved with the rest of the game: the key starts with "mk."). Nothing here
// is worth money, so the browser may keep it.
export function createTab(storage = globalThis.localStorage, key = 'mk.dalgona') {
  let s = {};
  try { s = JSON.parse(storage.getItem(key)) || {}; } catch { /* new, or broken */ }
  const whole = (n) => Math.max(0, Math.min(999, n | 0));
  const tab = { left: whole(s.left), won: Object.fromEntries(SHAPE_IDS.map((id) => [id, whole(s.won?.[id])])), op: typeof s.op === 'string' ? s.op : null };
  const save = () => { try { storage.setItem(key, JSON.stringify(tab)); } catch { /* private window */ } };
  return {
    get left() { return tab.left; }, get op() { return tab.op; },
    has: (id) => tab.won[id] > 0,
    get all() { return SHAPE_IDS.every((id) => tab.won[id]); },
    paid(op) { tab.left = whole(tab.left + ROUNDS); tab.op = op || null; save(); },
    use() { if (!tab.left) return false; tab.left--; save(); return true; },
    win(id) { tab.won[id] = whole(tab.won[id] + 1); tab.left = whole(tab.left + 1); save(); }, // (one more round, the old street rule)
  };
}
