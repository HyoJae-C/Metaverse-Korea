// The 3D claw machine's physics (no DOM, no three.js: unit-tested and tuned by
// a bot). Nothing here decides who wins: a plushie is caught only if the three
// fingers really hold it all the way to the chute.
//
// A plushie is a handful of balls kept in shape by shape matching (Müller et
// al. 2005; the turn by Müller 2016), so it squashes and flops. The claw's
// fingers are hinges with a motor of limited torque: a heavy or badly held
// plushie pushes them open and slides out, like the real thing.
// One unit is about 10 cm.

export const PIT = { w: 7, d: 6, h: 6.6 }; // inside of the glass, centre at x = z = 0, floor y = 0
export const CHUTE = { x: -1.2, z: 0.8, h: 1.7 }; // the hole: x < CHUTE.x and z > CHUTE.z, behind walls h tall
// Slick slopes along the glass, this wide and as high: a plushie at the edge
// slides back to where the claw can get it.
export const SLOPE = 0.7;
export const HOME = { x: -2.35, z: 1.9 };
export const REACH = { x: 2.35, z: 1.9 }; // how far the carriage goes from the middle
export const AIM_SECONDS = 20;

// A finger in its own plane: [out from the claw's middle, up from the hub].
export const FINGER = { pivot: [0.34, -0.12], pts: [[0.34, -0.12], [1.0, -0.78], [0.8, -1.45], [0.26, -1.74]], r: 0.11 };
export const OPEN = 0.55; // how far a finger swings out (radians; 0 = shut)
export const FINGER_TURN = [Math.PI / 2, Math.PI * 7 / 6, Math.PI * 11 / 6];
const HUB_R = 0.42;

const SUB = 1 / 480, GRAV = 30;
const TOP = PIT.h - 0.9; // the hub's height while it travels
const LOW = 1.92; // the hub's lowest: the tips just clear the floor
const SHAPE = 0.16; // how hard a plushie springs back to its shape, each substep
const MU_PLUSH = 0.45, MU_FLOOR = 0.6, MU_WALL = 0.15, MU_FINGER = 0.6; // (the rubber inside a finger; its back and edges are slick)
// The motor: hard while shutting, weak on the way across. By a bot
// (2026-12-29), 240 rounds each: over a free one's centre of mass 24% caught
// and 47% dropped on the way; 6 cm off it 8% and 20%. (lift 36, carry 10 was
// 42% and 12%: Yozi asked for twice as hard.)
export const GRIP = { shut: 75, lift: 32, carry: 3, w: 0.5 };

export class ClawSim {
  // kinds: { id: { balls: [[x, y, z, r]…], mass, stuffing: how heavy each ball is filled (1 = cotton) } }
  // chute: false = a plain floor; `trap` true opens the floor (core/count-game.js).
  // home: where the claw rests and lets go; low: how far down its hub goes.
  constructor({ kinds, rand = Math.random, grip = GRIP, chute = true, home = HOME, low = LOW }) {
    this.chute = chute; this.trap = false; this.home = home; this.low = low;
    this.kinds = kinds; this.rand = rand; this.grip = grip;
    this.bodies = [];
    this.nextId = 1;
    this.t = 0;
    this.left = 0; // time not simulated yet
    this.phase = 'idle'; // idle aim down shut up carry open
    this.phaseT = 0;
    this.claw = {
      cx: home.x, cz: home.z, vx: 0, vz: 0, // the carriage on its rails
      sx: 0, sz: 0, ux: 0, uz: 0, // how far the claw hangs off it, swinging
      x: home.x, y: TOP, z: home.z, px: home.x, py: TOP, pz: home.z,
      th: [OPEN, OPEN, OPEN], pth: [OPEN, OPEN, OPEN], om: [0, 0, 0],
      press: 0,
      R: [1, 0, 0, 0, 1, 0, 0, 0, 1], pR: [1, 0, 0, 0, 1, 0, 0, 0, 1], // how it leans, hanging off the carriage (columns)
    };
    this.events = []; // { type: 'thud' | 'shut' | 'win' | 'lost' | 'lift' | 'done', … } taken by the picture
  }

  add(kind, x, y, z, q) {
    const k = this.kinds[kind], n = k.balls.length;
    const r3 = k.balls.map((b, i) => b[3] ** 2 * (k.stuffing?.[i] ?? 1)), sum = r3.reduce((a, b) => a + b, 0);
    const m = r3.map((v) => (v / sum) * k.mass);
    const c = [0, 1, 2].map((i) => k.balls.reduce((a, b, j) => a + b[i] * m[j], 0) / k.mass);
    const b = { id: this.nextId++, kind, n, q: q || randQuat(this.rand), c: [x, y, z], middle: c, m, r: k.balls.map((p) => p[3]), rest: new Float64Array(n * 3), p: new Float64Array(n * 3), o: new Float64Array(n * 3), v: new Float64Array(n * 3), far: 0, lifted: false };
    const R = rot(b.q, []);
    k.balls.forEach((p, i) => {
      const a = [p[0] - c[0], p[1] - c[1], p[2] - c[2]];
      for (let j = 0; j < 3; j++) { b.rest[i * 3 + j] = a[j]; b.p[i * 3 + j] = b.c[j] + R[j] * a[0] + R[j + 3] * a[1] + R[j + 6] * a[2]; }
      b.far = Math.max(b.far, Math.hypot(...a) + p[3]);
    });
    b.o.set(b.p);
    this.bodies.push(b);
    return b;
  }

  // Pour plushies in from above, away from the chute.
  pour(list, from = 3) {
    list.forEach((kind, i) => {
      const x = CHUTE.x + 0.9 + this.rand() * (PIT.w / 2 - CHUTE.x - 1.7), back = i % 3 === 0;
      this.add(kind, back ? -PIT.w / 2 + 0.8 + this.rand() * (PIT.w - 1.6) : x, from + i * 0.42, back ? -PIT.d / 2 + 0.8 + this.rand() * 1.4 : -PIT.d / 2 + 0.8 + this.rand() * (PIT.d - 1.6));
    });
  }

  to(phase) { this.phase = phase; this.phaseT = 0; }
  start() { if (this.phase !== 'idle') return false; this.to('aim'); for (const b of this.bodies) b.lifted = false; this.caught = 0; return true; }
  // The button: down it goes; pressed again on the way down, it shuts there.
  press() {
    if (this.phase === 'aim') { this.to('down'); return 'down'; }
    if (this.phase === 'down' && this.phaseT > 0.25) { this.shut(); return 'shut'; }
    return null;
  }
  shut() { this.to('shut'); this.events.push({ type: 'shut' }); }
  get secondsLeft() { return this.phase === 'aim' ? Math.max(0, AIM_SECONDS - this.phaseT) : 0; }

  // dt in seconds; stick: { x, z } each -1..1
  step(dt, stick = { x: 0, z: 0 }) {
    this.left = Math.min(this.left + dt, 0.05);
    while (this.left >= SUB) { this.left -= SUB; this._sub(SUB, stick); }
    // One wedged across the chute's walls slips through after a moment.
    if (this.chute) for (const b of this.bodies) {
      b.hung = this._over(b) && Math.hypot(b.v[0], b.v[1], b.v[2]) < 0.6 ? (b.hung || 0) + dt : 0;
      if (b.hung > 0.8) b.slip = true;
    }
  }
  _over(b) { return b.c[0] < CHUTE.x && b.c[2] > CHUTE.z; }

  _sub(h, stick) {
    this.t += h;
    this._claw(h, stick);
    const { bodies } = this, damp = 1 - 0.7 * h;
    for (const b of bodies) {
      const { p, o, v } = b;
      for (let i = 0; i < p.length; i += 3) {
        v[i + 1] -= GRAV * h;
        for (let j = i; j < i + 3; j++) { o[j] = p[j]; v[j] *= damp; p[j] += v[j] * h; }
      }
    }
    for (const b of bodies) this._shape(b);
    for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) this._touch(bodies[i], bodies[j]);
    for (const b of bodies) { this._fingers(b); this._walls(b); }
    const cl = this.claw;
    for (let f = 0; f < 3; f++) {
      if (cl.th[f] < 0) cl.th[f] = 0;
      if (cl.th[f] > OPEN + 0.12) cl.th[f] = OPEN + 0.12;
      cl.om[f] = (cl.th[f] - cl.pth[f]) / h;
    }
    for (const b of bodies) {
      const { p, o, v } = b;
      for (let i = 0; i < p.length; i += 3) {
        let x = (p[i] - o[i]) / h, y = (p[i + 1] - o[i + 1]) / h, z = (p[i + 2] - o[i + 2]) / h;
        const s = Math.hypot(x, y, z);
        if (s > 16) { x *= 16 / s; y *= 16 / s; z *= 16 / s; }
        v[i] = x; v[i + 1] = y; v[i + 2] = z;
      }
    }
    this._judge();
  }

  _claw(h, stick) {
    const c = this.claw, g = this.grip;
    c.px = c.x; c.py = c.y; c.pz = c.z;
    this.phaseT += h;
    let tx = 0, tz = 0, open = true, motor = 60;
    const go = (x, z, v) => { const dx = x - c.cx, dz = z - c.cz, d = Math.hypot(dx, dz); if (d > 0.01) { const s = Math.min(v, d * 5) / d; tx = dx * s; tz = dz * s; } return d; };
    switch (this.phase) {
      case 'aim': {
        const l = Math.max(1, Math.hypot(stick.x, stick.z));
        tx = (stick.x / l) * 2.7; tz = (stick.z / l) * 2.7;
        if (this.phaseT >= AIM_SECONDS) this.to('down');
        break;
      }
      case 'down':
        c.y -= 3.1 * h * (c.press > 0.5 ? 0.45 : 1);
        if (c.y <= this.low || c.press > 1) { c.y = Math.max(c.y, this.low); this.shut(); }
        break;
      case 'shut':
        open = false; motor = g.shut;
        if (this.phaseT > 0.75) this.to('up');
        break;
      case 'up':
        open = false; motor = g.lift + (g.shut - g.lift) * Math.max(0, 1 - this.phaseT / 0.4);
        c.y += 2.5 * h * Math.min(1, this.phaseT * 3);
        if (c.y >= TOP) { c.y = TOP; c.ux += (this.rand() - 0.5) * 2; c.uz += (this.rand() - 0.5) * 2; this.to('carry'); /* (it stops with a jolt) */ this.events.push({ type: 'top' }); }
        break;
      case 'carry':
        open = false; motor = g.carry;
        if (go(this.home.x, this.home.z, 2.3) < 0.04 && this.phaseT > 0.5 && Math.hypot(c.sx, c.sz) < 0.12) this.to('open');
        break;
      case 'open':
        // (one still on its way down the chute is waited for: it is won)
        if (this.phaseT > 1.7 && !(this.chute && this.phaseT < 5 && this.bodies.some((b) => this._over(b)))) { this.to('idle'); this.events.push({ type: 'done', caught: this.caught, lifted: this.bodies.some((b) => b.lifted) }); }
        break;
      default: go(this.home.x, this.home.z, 2);
    }
    // the carriage: quick to start and stop, and the claw swings under it
    const ax = clamp((tx - c.vx) / h, 11), az = clamp((tz - c.vz) / h, 11);
    const ox = c.vx, oz = c.vz;
    c.vx += ax * h; c.vz += az * h;
    c.cx += c.vx * h; c.cz += c.vz * h;
    if (Math.abs(c.cx) > REACH.x) { c.cx = Math.sign(c.cx) * REACH.x; c.vx = 0; }
    if (Math.abs(c.cz) > REACH.z) { c.cz = Math.sign(c.cz) * REACH.z; c.vz = 0; }
    const L = PIT.h + 0.4 - c.y, k = GRAV / Math.max(1.2, L), held = this.phase === 'shut' ? 9 : 1.5;
    c.ux += (-k * c.sx - held * c.ux) * h - (c.vx - ox) * 0.55;
    c.uz += (-k * c.sz - held * c.uz) * h - (c.vz - oz) * 0.55;
    c.sx += c.ux * h; c.sz += c.uz * h;
    c.x = c.cx + c.sx; c.z = c.cz + c.sz;
    // it leans along its cable: up = towards the carriage
    const l = Math.hypot(c.sx, L, c.sz), ux = -c.sx / l, uy = L / l, uz = -c.sz / l, e = 1 / (1 + uy), P = c.pR;
    c.pR = c.R; c.R = P;
    P[0] = 1 - ux * ux * e; P[1] = -ux; P[2] = -ux * uz * e;
    P[3] = ux; P[4] = uy; P[5] = uz;
    P[6] = -ux * uz * e; P[7] = -uz; P[8] = 1 - uz * uz * e;
    for (let f = 0; f < 3; f++) {
      c.pth[f] = c.th[f];
      if (open) c.om[f] += ((OPEN - c.th[f]) * 220 - c.om[f] * 24) * h;
      else c.om[f] -= (motor * g.w + c.om[f] * 9) * h;
      c.th[f] += c.om[f] * h;
    }
    c.press *= 1 - 12 * h;
  }

  _shape(b) {
    const { p, rest, m, n, q, c } = b;
    let cx = 0, cy = 0, cz = 0, M = 0;
    for (let i = 0; i < n; i++) { cx += p[i * 3] * m[i]; cy += p[i * 3 + 1] * m[i]; cz += p[i * 3 + 2] * m[i]; M += m[i]; }
    cx /= M; cy /= M; cz /= M;
    c[0] = cx; c[1] = cy; c[2] = cz;
    const A = TMP_A.fill(0);
    for (let i = 0; i < n; i++) {
      const x = (p[i * 3] - cx) * m[i], y = (p[i * 3 + 1] - cy) * m[i], z = (p[i * 3 + 2] - cz) * m[i];
      for (let j = 0; j < 3; j++) { const r = rest[i * 3 + j]; A[j * 3] += x * r; A[j * 3 + 1] += y * r; A[j * 3 + 2] += z * r; }
    }
    const R = TMP_R;
    for (let it = 0; it < 2; it++) {
      rot(q, R);
      let wx = 0, wy = 0, wz = 0, d = 1e-9;
      for (let j = 0; j < 9; j += 3) {
        wx += R[j + 1] * A[j + 2] - R[j + 2] * A[j + 1];
        wy += R[j + 2] * A[j] - R[j] * A[j + 2];
        wz += R[j] * A[j + 1] - R[j + 1] * A[j];
        d += R[j] * A[j] + R[j + 1] * A[j + 1] + R[j + 2] * A[j + 2];
      }
      d = Math.abs(d); wx /= d; wy /= d; wz /= d;
      const w = Math.hypot(wx, wy, wz);
      if (w < 1e-9) break;
      const s = Math.sin(w / 2) / w, a = Math.cos(w / 2), x = wx * s, y = wy * s, z = wz * s;
      const [X, Y, Z, W] = q;
      q[0] = a * X + x * W + y * Z - z * Y; q[1] = a * Y - x * Z + y * W + z * X; q[2] = a * Z + x * Y - y * X + z * W; q[3] = a * W - x * X - y * Y - z * Z;
      const l = 1 / Math.hypot(q[0], q[1], q[2], q[3]);
      for (let j = 0; j < 4; j++) q[j] *= l;
    }
    rot(q, R);
    for (let i = 0; i < n * 3; i += 3) {
      const x = rest[i], y = rest[i + 1], z = rest[i + 2];
      p[i] += (cx + R[0] * x + R[3] * y + R[6] * z - p[i]) * SHAPE;
      p[i + 1] += (cy + R[1] * x + R[4] * y + R[7] * z - p[i + 1]) * SHAPE;
      p[i + 2] += (cz + R[2] * x + R[5] * y + R[8] * z - p[i + 2]) * SHAPE;
    }
  }

  _touch(a, b) {
    const far = a.far + b.far;
    if (Math.abs(a.c[0] - b.c[0]) > far || Math.abs(a.c[1] - b.c[1]) > far || Math.abs(a.c[2] - b.c[2]) > far) return;
    for (let i = 0; i < a.n; i++) for (let j = 0; j < b.n; j++) {
      const I = i * 3, J = j * 3, r = a.r[i] + b.r[j];
      let x = a.p[I] - b.p[J], y = a.p[I + 1] - b.p[J + 1], z = a.p[I + 2] - b.p[J + 2];
      const d2 = x * x + y * y + z * z;
      if (d2 >= r * r || d2 < 1e-9) continue;
      const d = Math.sqrt(d2), wa = 1 / a.m[i], wb = 1 / b.m[j], w = wa + wb;
      x /= d; y /= d; z /= d;
      const pen = (r - d) * 0.6, ka = (pen * wa) / w, kb = (pen * wb) / w; // (soft: cloth on cloth)
      a.p[I] += x * ka; a.p[I + 1] += y * ka; a.p[I + 2] += z * ka;
      b.p[J] -= x * kb; b.p[J + 1] -= y * kb; b.p[J + 2] -= z * kb;
      let tx = a.p[I] - a.o[I] - b.p[J] + b.o[J], ty = a.p[I + 1] - a.o[I + 1] - b.p[J + 1] + b.o[J + 1], tz = a.p[I + 2] - a.o[I + 2] - b.p[J + 2] + b.o[J + 2];
      const tn = tx * x + ty * y + tz * z;
      tx -= tn * x; ty -= tn * y; tz -= tn * z;
      const t = Math.hypot(tx, ty, tz);
      if (t < 1e-9) continue;
      const s = Math.min(1, (MU_PLUSH * pen) / t), sa = (s * wa) / w, sb = (s * wb) / w;
      a.p[I] -= tx * sa; a.p[I + 1] -= ty * sa; a.p[I + 2] -= tz * sa;
      b.p[J] += tx * sb; b.p[J + 1] += ty * sb; b.p[J + 2] += tz * sb;
    }
  }

  _fingers(b) {
    const c = this.claw;
    if (Math.abs(b.c[0] - c.x) > b.far + 1.7 || Math.abs(b.c[2] - c.z) > b.far + 1.7 || b.c[1] - b.far > c.y + HUB_R || b.c[1] + b.far < c.y - 2) return;
    const wf = this.grip.w;
    for (let i = 0; i < b.n; i++) {
      const I = i * 3, r = b.r[i], wp = 1 / b.m[i];
      // the hub
      {
        const x = b.p[I] - c.x, y = b.p[I + 1] - c.y, z = b.p[I + 2] - c.z, d = Math.hypot(x, y, z), pen = r + HUB_R - d;
        if (pen > 0 && d > 1e-6) {
          b.p[I] += (x / d) * pen; b.p[I + 1] += (y / d) * pen; b.p[I + 2] += (z / d) * pen;
          if (y < 0 && this.phase === 'down') c.press += (0.3 * -y) / d;
        }
      }
      // the ball as the leaning claw sees it
      const R = c.R, P = c.pR, wx = b.p[I] - c.x, wy = b.p[I + 1] - c.y, wz = b.p[I + 2] - c.z;
      const dx = R[0] * wx + R[1] * wy + R[2] * wz, v = R[3] * wx + R[4] * wy + R[5] * wz, dz = R[6] * wx + R[7] * wy + R[8] * wz;
      for (let f = 0; f < 3; f++) {
        const ca = Math.cos(FINGER_TURN[f]), sa = Math.sin(FINGER_TURN[f]);
        // in the finger's plane: u out, v up, s sideways
        const u = dx * ca + dz * sa, s = -dx * sa + dz * ca;
        if (Math.abs(s) > r + FINGER.r) continue;
        const C = Math.cos(c.th[f]), S = Math.sin(c.th[f]), [pu, pv] = FINGER.pivot;
        // nearest point of the finger (three straight bits), as it hangs now
        let bd = 1e9, bu = 0, bv = 0, lu = 0, lv = 0, au = 0, av = 0, eu0 = 0, ev0 = 0;
        for (let k = 0; k < FINGER.pts.length; k++) {
          const lx = FINGER.pts[k][0] - pu, ly = FINGER.pts[k][1] - pv, wu = pu + lx * C - ly * S, wv = pv + lx * S + ly * C;
          if (k) {
            const eu = wu - au, ev = wv - av, t = Math.min(1, Math.max(0, ((u - au) * eu + (v - av) * ev) / (eu * eu + ev * ev)));
            const qu = au + eu * t, qv = av + ev * t, d2 = (u - qu) ** 2 + (v - qv) ** 2;
            if (d2 < bd) { bd = d2; bu = qu; bv = qv; eu0 = eu; ev0 = ev; const p0 = FINGER.pts[k - 1], p1 = FINGER.pts[k]; lu = p0[0] + (p1[0] - p0[0]) * t - pu; lv = p0[1] + (p1[1] - p0[1]) * t - pv; }
          }
          au = wu; av = wv;
        }
        const d = Math.sqrt(bd + s * s), pen = r + FINGER.r - d;
        if (pen <= 0 || d < 1e-6) continue;
        const nu = (u - bu) / d, nv = (v - bv) / d, ns = s / d;
        const jac = nu * -(bv - pv) + nv * (bu - pu); // how the touching point moves as the finger opens
        const lam = pen / (wp + jac * jac * wf);
        c.th[f] -= jac * wf * lam;
        const push = wp * lam;
        // back to the world
        const ax = nu * ca - ns * sa, az = nu * sa + ns * ca;
        const nx = R[0] * ax + R[3] * nv + R[6] * az, ny = R[1] * ax + R[4] * nv + R[7] * az, nz = R[2] * ax + R[5] * nv + R[8] * az;
        b.p[I] += nx * push; b.p[I + 1] += ny * push; b.p[I + 2] += nz * push;
        if (nv < -0.6 && this.phase === 'down') c.press += Math.min(0.02, push * 2);
        // rubbing against the finger, which moves too. Only its inside grips: a
        // plushie caught by a finger's back or edge slides off
        const el = Math.hypot(eu0, ev0) || 1, inside = Math.max(0, (nu * ev0 - nv * eu0) / el);
        if (inside < 0.35) continue;
        const C0 = Math.cos(c.pth[f]), S0 = Math.sin(c.pth[f]), u0 = pu + lu * C0 - lv * S0, v0 = pv + lu * S0 + lv * C0;
        const tip = (M, U, V, k) => M[k] * U * ca + M[3 + k] * V + M[6 + k] * U * sa;
        let tx = b.p[I] - b.o[I] - (c.x - c.px + tip(R, bu, bv, 0) - tip(P, u0, v0, 0)), ty = b.p[I + 1] - b.o[I + 1] - (c.y - c.py + tip(R, bu, bv, 1) - tip(P, u0, v0, 1)), tz = b.p[I + 2] - b.o[I + 2] - (c.z - c.pz + tip(R, bu, bv, 2) - tip(P, u0, v0, 2));
        const tn = tx * nx + ty * ny + tz * nz;
        tx -= tn * nx; ty -= tn * ny; tz -= tn * nz;
        const t = Math.hypot(tx, ty, tz);
        if (t > 1e-9) { const k = Math.min(1, (MU_FINGER * inside * push) / t); b.p[I] -= tx * k; b.p[I + 1] -= ty * k; b.p[I + 2] -= tz * k; }
      }
    }
  }

  _walls(b) {
    const { p, o } = b;
    const W = PIT.w / 2, D = PIT.d / 2;
    for (let i = 0; i < b.n; i++) {
      const I = i * 3, r = b.r[i];
      const rub = (a, k, mu, pen) => { // slide along the two other ways
        const d1 = p[a] - o[a], d2 = p[k] - o[k], t = Math.hypot(d1, d2);
        if (t > 1e-9) { const s = Math.min(1, (mu * pen) / t); p[a] -= d1 * s; p[k] -= d2 * s; }
      };
      const flat = (a, at, sign, mu) => { const pen = (at - p[I + a]) * sign + r; if (pen <= 0) return; p[I + a] += pen * sign; rub(I + ((a + 1) % 3), I + ((a + 2) % 3), mu, pen); };
      flat(0, -W, 1, MU_WALL); flat(0, W, -1, MU_WALL);
      flat(2, -D, 1, MU_WALL); flat(2, D, -1, MU_WALL);
      if (b.slip) continue;
      if (this.chute) {
        // (45°, towards the middle; not over the chute)
        const lean = (a, at, sign) => { const pen = r - ((p[I + a] - at) * sign + p[I + 1]) * Math.SQRT1_2; if (pen > 0) { p[I + a] += pen * sign * Math.SQRT1_2; p[I + 1] += pen * Math.SQRT1_2; } };
        lean(0, W - SLOPE, -1); lean(2, -D + SLOPE, 1);
        if (p[I + 2] < CHUTE.z) lean(0, -W + SLOPE, 1);
        if (p[I] > CHUTE.x) lean(2, D - SLOPE, -1);
      }
      const x = p[I], y = p[I + 1], z = p[I + 2], inX = x < CHUTE.x, inZ = z > CHUTE.z;
      if (!this.trap && !(this.chute && inX && inZ)) flat(1, 0, 1, MU_FLOOR);
      // the chute's two thin walls (round tops): each a slab standing on the floor
      if (this.chute && y < CHUTE.h + r) {
        if (z > CHUTE.z - r) this._slab(b, I, r, 0, CHUTE.x, 2, CHUTE.z);
        if (x < CHUTE.x + r) this._slab(b, I, r, 2, CHUTE.z, 0, CHUTE.x);
      }
    }
  }
  // A wall across axis a at `at`, h tall, there where the other axis is inside the chute's edge.
  _slab(b, I, r, a, at, e, edge) {
    const { p, o } = b, T = 0.05;
    let along = 0;
    if (e === 2 && p[I + 2] < edge) along = p[I + 2] - edge;
    if (e === 0 && p[I] > edge) along = p[I] - edge;
    const up = Math.max(0, p[I + 1] - CHUTE.h), off = p[I + a] - at;
    // (which side it came from: a fast ball must not pass through)
    const side = Math.sign(o[I + a] - at) || 1, out = up > 0 ? off : off * side;
    const d = up > 0 || along ? Math.hypot(off, up, along) : out, pen = r + T - d;
    if (pen <= 0) return;
    let nx = 0, ny = 0, nz = 0;
    if (up > 0 || along) { const l = d || 1; ny = up / l; const na = off / l, ne = along / l; if (a === 0) { nx = na; nz = ne; } else { nz = na; nx = ne; } } else if (a === 0) nx = side; else nz = side;
    p[I] += nx * pen; p[I + 1] += ny * pen; p[I + 2] += nz * pen;
    let tx = p[I] - o[I], ty = p[I + 1] - o[I + 1], tz = p[I + 2] - o[I + 2];
    const tn = tx * nx + ty * ny + tz * nz;
    tx -= tn * nx; ty -= tn * ny; tz -= tn * nz;
    const t = Math.hypot(tx, ty, tz);
    if (t > 1e-9) { const k = Math.min(1, (MU_WALL * pen) / t); p[I] -= tx * k; p[I + 1] -= ty * k; p[I + 2] -= tz * k; }
  }

  _judge() {
    const c = this.claw, up = this.phase === 'up' || this.phase === 'carry';
    for (let i = this.bodies.length - 1; i >= 0; i--) {
      const b = this.bodies[i];
      const near = Math.hypot(b.c[0] - c.x, b.c[2] - c.z) < 1.1 && b.c[1] > c.y - 2.3;
      if (up && !b.lifted && near && b.c[1] > 2.6) { b.lifted = true; this.events.push({ type: 'lift', kind: b.kind }); }
      if (up && b.lifted && !b.gone && !near) { b.gone = true; this.events.push({ type: 'lost', kind: b.kind }); }
      if (b.c[1] < -2.2) {
        this.bodies.splice(i, 1);
        // (rolled in by itself while the machine was filling up: nobody's prize, back on the pile)
        if (!this.trap && (this.phase === 'idle' || this.phase === 'aim')) { this.pour([b.kind], 4.5); continue; }
        this.caught = (this.caught || 0) + 1;
        this.events.push({ type: 'win', kind: b.kind, id: b.id });
      }
    }
    if (this.phase === 'aim') for (const b of this.bodies) b.gone = false;
  }

}

const TMP_A = new Float64Array(9), TMP_R = new Float64Array(9);
const clamp = (v, m) => Math.max(-m, Math.min(m, v));
// Quaternion → 3x3, column by column.
function rot([x, y, z, w], R) {
  R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y + w * z); R[2] = 2 * (x * z - w * y);
  R[3] = 2 * (x * y - w * z); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z + w * x);
  R[6] = 2 * (x * z + w * y); R[7] = 2 * (y * z - w * x); R[8] = 1 - 2 * (x * x + y * y);
  return R;
}
function randQuat(rand) {
  const a = rand(), b = rand() * 2 * Math.PI, c = rand() * 2 * Math.PI, s = Math.sqrt(1 - a), t = Math.sqrt(a);
  return [s * Math.sin(b), s * Math.cos(b), t * Math.sin(c), t * Math.cos(c)];
}
