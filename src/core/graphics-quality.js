// Keeping the computer cool. A player said their computer got very hot in
// Bukchon: the game drew as many frames as the screen allowed (144 a second
// on some monitors), at up to twice the screen's resolution, with soft
// shadows, whether the machine could keep up or not.
//
//   const gfx = createGraphicsQuality({ renderer, sun, capable });
//   renderer.setAnimationLoop((now) => { if (!gfx.frame(now)) return; … });
//   gfx.setSaver(true);   // the Battery saver switch in Settings
//
// - The frame rate chosen in Settings (Yozi 2026-12-27; setRate): 30, 60 or,
//   on a computer, no limit but the screen's. 60 to start with (phones since
//   2026-12-30, Yozi: 60 while moving, 30 standing still); 30 with Battery
//   saver.
// - If the frame rate stays low for a while, the picture steps down: first
//   a lower resolution and smaller shadow map, then resolution 1 and no
//   shadows. It doesn't step back up until the page is reloaded (going up and
//   down would flicker).
// - Battery saver: 30 frames, resolution 1, no shadows.
// - Phones at 60 (Yozi, 2026-11-21: phones got hot): standing still with hands off
//   the screen for 2 s, 30 frames; the first touch, key or step is back to
//   60. A phone that can't keep up (under 45 drawn frames a second for 8 s,
//   after the first 20 s, when the city is still coming in) stays at a steady
//   30, also on its next visits that day (a day, not a week: an iPhone in Low
//   Power Mode shows 30 at most and looks slow too): jumping between 40 and 50 looks
//   rougher than an even 30. Only at 30 can its picture step down too, so a
//   phone loses frames before it loses sharpness. Choosing 60 in Settings
//   lets it try again.
// - Phones draw every 1st, 2nd or 3rd frame of their screen, never a mix: 60
//   on a 90 Hz screen was one frame, then two, over and over, which looks like
//   stutter. Such a screen gets an even 45.
// - Computers the same since 2027-01-03, with the nearest even rate to 60: 72
//   on a 144 Hz screen (two frames, then three, before), 75 on 75, 50 on 100.
// - Phones at a board game (Yozi, 2026-11-27: hot playing Find the Skull and
//   Bingo): setCalm(true) holds 30 even while cards are tapped. A turn game
//   taps every few seconds, and each tap had been 60 again for 2 s, so the
//   phone was at 60 the whole game.
// - Big sharp screens (a traveller, 2026-12-21: "a lot of lag" on a top
//   MacBook): resolution 2 on a 16-inch Retina screen is 7.7 million pixels
//   a frame, four times a 1080p monitor. At most MAX_PIXELS are drawn, so
//   such a screen starts near 1.5. And a step down is remembered for a week:
//   reloading the page because it lagged used to start at the top again.

// Quality levels, best first. ratio: the most pixels per CSS pixel; shadow:
// the shadow map's size (0: no shadows).
export const QUALITY = [
  { ratio: 2, shadow: 2048 },
  { ratio: 1.5, shadow: 1024 },
  { ratio: 1, shadow: 0 },
];
// Phones (sharp below): the resolution at each level against the one they start
// at. Never down to 1: at the 1/4 size a person was a staircase of three-pixel
// blocks there (Yozi's iPhone, 2026-12-27).
const PHONE_STEPS = [1, 0.86, 0.72];
export const FPS = 60, SAVER_FPS = 30;
export const IDLE_AFTER = 2000, SLOW_FPS = 45;
export const MAX_PIXELS = 4.2e6, REMEMBER_MS = 7 * 86400000, SLOW_MS = 86400000;

// The most pixels per CSS pixel for a canvas of `area` CSS pixels.
export function pixelCap(area) {
  return area > 0 ? Math.max(1, Math.sqrt(MAX_PIXELS / area)) : Infinity;
}

// Lets through at most `fps` frames a second from requestAnimationFrame.
// The time not used carries over, so a 144 Hz screen gets about 60, not 48.
// even: every 1st, 2nd, 3rd... frame of the screen instead; over: it may come
// to a little more than fps if that is nearer (computers, not phones).
export class FramePacer {
  constructor(fps = FPS, { even = false, over = false } = {}) {
    this.setFps(fps); this.over = over;
    this.prev = null; this.acc = 0; this.even = even;
    this.tick = 0; // ms between the screen's frames, once measured
    this.seen = [];
  }
  setFps(fps) { this.fps = fps; this.gap = 1000 / fps; }
  // Of 40 gaps in a row, one of the shortest: a gap we drew in can be long.
  measure(d) {
    this.seen.push(d);
    if (this.seen.length < 40) return;
    this.tick = this.seen.sort((a, b) => a - b)[8];
    this.seen.length = 0;
  }
  // Draw one of how many screen frames (a screen up to 30% faster: all; over: up to 50%).
  get step() { return this.tick ? Math.max(1, Math.ceil(this.gap / this.tick - (this.over ? 0.5 : 0.3))) : 1; }
  // The frames a second this can come to: 45 for 60 on a 90 Hz screen.
  get goal() { const n = this.even ? this.step : 1; return n > 1 ? Math.min(this.fps, 1000 / (n * this.tick)) : this.fps; }
  ready(now) {
    if (this.prev == null) { this.prev = now; return true; }
    const d = now - this.prev;
    this.prev = now;
    if (d > 250 || d < 0) { this.acc = 0; return true; } // after a pause (a hidden tab)
    this.acc += d;
    if (this.even) {
      this.measure(d);
      if (this.tick) {
        if (this.acc < (this.step - 0.5) * this.tick) return false;
        this.acc = 0;
        return true;
      }
    }
    if (this.acc + 1.5 < this.gap) return false; // (a little slack for timer jitter)
    this.acc = Math.min(this.acc - this.gap, this.gap); // (a frame let through early is owed back)
    return true;
  }
}

// Watches the drawn frames. Over each 4 s window, if the frame rate is under
// 3/4 of the target twice in a row, the level goes down one step. The first
// 10 s (the city still loading) and long stalls (a warp, a hidden tab) don't
// count.
export class AutoQuality {
  constructor({ level = 0, max = QUALITY.length - 1, warmup = 10000, window = 4000 } = {}) {
    Object.assign(this, { level, max, warmup, window });
    this.t = 0; this.n = 0; this.want = 0; this.bad = 0; this.age = 0;
  }
  // dt: ms since the last drawn frame; fps: how many are aimed for now. (A phone
  // held at 30 was taken for one that can't reach 45, and lost its sharpness.)
  // Returns true when the level changed.
  frame(dt, fps) {
    if (!(dt > 0) || dt > 250) return false;
    this.age += dt;
    if (this.age < this.warmup || this.level >= this.max) return false;
    this.t += dt; this.n++; this.want += (dt * fps) / 1000;
    if (this.t < this.window) return false;
    const share = this.n / this.want;
    this.t = 0; this.n = 0; this.want = 0;
    if (share >= 0.75) { this.bad = 0; return false; }
    if (++this.bad < 2) return false;
    this.bad = 0;
    this.level++;
    return true;
  }
}

// A phone that can't hold 60: over each 4 s window of frames drawn while
// aiming for 60, under SLOW_FPS twice in a row (under 3/4 of what its screen
// can show evenly, if that is less than 60). The first 20 s
// and long stalls don't count; windows spent at 30 (standing still) are skipped.
export class SlowPhone {
  constructor({ warmup = 20000, window = 4000, slow = false } = {}) {
    Object.assign(this, { warmup, window, slow });
    this.age = 0; this.t = 0; this.n = 0; this.bad = 0;
  }
  // dt: ms since the last drawn frame; full: this frame aimed for 60; goal:
  // what the screen makes of 60 (FramePacer.goal).
  frame(dt, full, goal = FPS) {
    if (this.slow || !(dt > 0) || dt > 250) return false;
    this.age += dt;
    if (this.age < this.warmup) return false;
    if (!full) { this.t = 0; this.n = 0; return false; } // (a window is all at 60 or it doesn't count)
    this.t += dt; this.n++;
    if (this.t < this.window) return false;
    const rate = (this.n * 1000) / this.t;
    this.t = 0; this.n = 0;
    if (rate >= SLOW_FPS * goal / FPS) { this.bad = 0; return false; }
    if (++this.bad < 2) return false;
    this.slow = true;
    return true;
  }
}

// capable: false on phones and slow or software graphics (they already start
// at resolution 1 with no shadows).
// sharp: the resolution those start at instead (the 1/4 size's phones: people
// are small there, and at 1 they were a staircase of pixels, Yozi 2026-12-26);
// PHONE_STEPS of it at each step down.
// phone: the 30-when-still and slow-phone rules. Call active(now) on any
// touch, key or movement; setStill(false) keeps 60 (a show in the sky).
// area: the canvas's size in CSS pixels. store: { get(), set(v) } keeps a
// step down between visits (localStorage in the game).
export function createGraphicsQuality({ renderer, sun, capable = true, sharp = 1, saver = false, phone = false, rate = FPS, dpr = () => globalThis.devicePixelRatio || 1, area = () => (globalThis.innerWidth || 0) * (globalThis.innerHeight || 0), store = null, clock = () => Date.now() }) {
  const pacer = new FramePacer(saver ? SAVER_FPS : rate, { even: true, over: !phone });
  const remembered = (() => {
    try {
      const v = JSON.parse(store?.get() || 'null');
      return {
        level: v && clock() - v.at < REMEMBER_MS ? Math.min(QUALITY.length - 1, Math.max(0, v.level | 0)) : 0,
        slowAt: v?.slowAt != null && clock() - v.slowAt < SLOW_MS ? v.slowAt : null,
      };
    } catch { return {}; }
  })();
  const auto = new AutoQuality({ level: remembered.level });
  const slowPhone = new SlowPhone({ slow: phone && remembered.slowAt != null });
  let slowAt = remembered.slowAt ?? null; // when it was found slow
  const keep = () => { try { store?.set(JSON.stringify({ level: auto.level, at: clock(), ...(slowAt != null && { slowAt }) })); } catch { /* ignore */ } };
  let last = null, lastActive = -Infinity, stillOk = true, calm = false;
  const seen = new Float64Array(16);
  const target = (now) => {
    if (saver || (phone && (slowPhone.slow || calm))) return SAVER_FPS;
    if (phone && stillOk && now - lastActive > IDLE_AFTER) return SAVER_FPS;
    return rate;
  };
  const level = () => (saver ? QUALITY.length - 1 : auto.level);
  const apply = () => {
    const q = QUALITY[level()];
    const ratio = Math.min(dpr(), capable ? Math.min(q.ratio, pixelCap(area())) : saver ? 1 : Math.max(1, sharp * PHONE_STEPS[level()]));
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
    const shadows = capable && q.shadow > 0;
    if (shadows && sun.shadow.mapSize.x !== q.shadow) {
      sun.shadow.mapSize.set(q.shadow, q.shadow);
      sun.shadow.map?.dispose(); // made again at the new size
      sun.shadow.map = null;
    }
    sun.castShadow = shadows;
  };
  apply();
  return {
    // Each requestAnimationFrame: true to draw this frame.
    frame(now) {
      const fps = target(now);
      if (fps !== pacer.fps) pacer.setFps(fps);
      if (!pacer.ready(now)) return false;
      if (last != null && !saver) {
        // (a phone trying for 60 goes to 30 first; its picture may step down after)
        if (!(phone && fps === FPS) && auto.frame(now - last, Math.min(pacer.goal, FPS))) { apply(); keep(); }
        if (phone && slowPhone.frame(now - last, fps === FPS, pacer.goal)) { slowAt = clock(); keep(); }
      }
      last = now;
      return true;
    },
    // The window changed size: the pixel cap may too.
    fit() { apply(); },
    // Something moved or was touched: 60 again (phones).
    active(now = globalThis.performance?.now() ?? 0) { lastActive = now; },
    // Each frame, the camera's matrixWorld.elements: a camera that moved
    // (walking, a ride, a turn of the view) counts as active.
    watch(m, now) {
      let moved = false;
      for (let i = 0; i < 16; i++) if (Math.abs(m[i] - seen[i]) > 1e-5) { moved = true; seen[i] = m[i]; }
      if (moved) lastActive = now;
    },
    // false: never drop to 30 for standing still (a show is on).
    setStill(ok) { stillOk = !!ok; },
    // true: phones stay at 30 even when touched (a board game's panel is up).
    setCalm(on) { calm = !!on; },
    setSaver(on) {
      saver = !!on;
      pacer.setFps(target(globalThis.performance?.now() ?? 0));
      apply();
    },
    // 30, 60 or Infinity (as many as the screen shows).
    setRate(fps) {
      rate = fps;
      if (fps === FPS && slowPhone.slow) { Object.assign(slowPhone, new SlowPhone()); slowAt = null; keep(); } // (chosen by hand: try again)
      pacer.setFps(target(globalThis.performance?.now() ?? 0));
    },
    get saver() { return saver; },
    get rate() { return rate; },
    state: () => ({ level: level(), saver, rate, phone, slow: slowPhone.slow, fps: pacer.fps, ratio: renderer.getPixelRatio(), shadows: sun.castShadow, shadowSize: sun.shadow.mapSize.x }),
  };
}
