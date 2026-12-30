// How far the camera stands behind you, and the player's own choice of it.
// The bar on the left (game/zoom-bar.js), the wheel and the pinch all move
// cam.dist; here is the everyday distance, how near and far it goes, and what
// is remembered.
//
// The street's distance is kept for the next visit. Rides, flights and boats
// step back to show themselves; when they end the street has the player's
// distance again. A room starts at its own distance (the street's comes back at
// the door, main.js doorCam).
const KEY = 'mk.camZoom';
// 1x, on the street and in a room. A wide screen is nearer (Yozi 2026-12-29,
// from two computer screenshots). A phone held upright keeps the distance he
// took from a phone screenshot on 2026-12-27: nearer, the action button covers
// your legs.
export const WIDE_DIST = 4.2, UPRIGHT_DIST = 5.2;
// (Asked for every frame, and reading the window's size makes the browser lay the page out: kept until it changes.)
let tall = null;
globalThis.addEventListener?.('resize', () => { tall = null; });
const isTall = () => (tall ??= globalThis.innerHeight > globalThis.innerWidth);
export const everydayDist = (upright = isTall()) => (upright ? UPRIGHT_DIST : WIDE_DIST);
// As near as you still fit on the screen, head to feet, at the usual tilt (Yozi 2026-12-29 asked to come nearer; it was 3).
// On the street as much further as the people grew (2026-12-30, 25% to 40%).
export const STREET_NEAR = 2.4, STREET_FAR = 28;
export const ROOM_NEAR = 1.5, ROOM_FAR = 9;
// Running or riding on the street at the near view, the camera is this far
// back: the ground rushing by from closer made players dizzy (2026-12-29).
export const FAST_DIST = 5.2;
const FAST_REST = 0.8; // s of slow going before it comes near again

const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);

// Where a distance is on the bar: 0 at the top (nearest), 1 at the bottom
// (furthest). Each equal step is the same change in how big you look.
export const toBar = (dist, { near, far }) => clamp(Math.log(dist / near) / Math.log(far / near), 0, 1);
export const fromBar = (at, { near, far }) => near * (far / near) ** clamp(at, 0, 1);

// The marks beside the bar: 1x, and every step of 1.41 times (√2) both ways.
export function barMarks({ near, far, base }) {
  const out = [];
  for (let k = -8; k <= 8; k++) {
    const d = base * 2 ** (k / 2);
    if (d >= near * 0.999 && d <= far * 1.001) out.push({ at: toBar(d, { near, far }), base: k === 0 });
  }
  return out;
}

const read = () => { try { return parseFloat(localStorage.getItem(KEY)); } catch { return NaN; } };
export function savedStreetDist() {
  const v = read();
  return Number.isFinite(v) ? clamp(v, STREET_NEAR, STREET_FAR) : everydayDist();
}

// cam: { dist }
export function createCamZoom(cam) {
  let street = savedStreetDist(), wasPlain = true, timer = 0, back = 0, rest = 0; // (back: 0 near … 1 at FAST_DIST)
  const keep = () => {
    street = cam.dist;
    clearTimeout(timer); // (a pinch moves it many times a second)
    timer = setTimeout(() => { try { localStorage.setItem(KEY, street.toFixed(2)); } catch { /* storage blocked */ } }, 400);
  };
  return {
    get street() { return street; },
    // Each frame, after the wheel and pinch. onStreet: not in a room; plain: the
    // everyday view behind you (no ride, no close-up); zoomed: the player moved it.
    update({ onStreet, plain, zoomed }) {
      if (onStreet && plain) {
        if (!wasPlain) cam.dist = street;
        else if (zoomed) keep();
      }
      wasPlain = plain;
    },
    // The distance to draw from on the street. A player who chose to be nearer
    // than WIDE_DIST, or further than FAST_DIST, keeps that distance at any speed.
    drawn(dt, fast) {
      if (fast) rest = FAST_REST; else rest -= dt;
      back += ((rest > 0 ? 1 : 0) - back) * Math.min(1, dt * 3);
      return cam.dist < WIDE_DIST || cam.dist >= FAST_DIST ? cam.dist : cam.dist + (FAST_DIST - cam.dist) * back;
    },
  };
}
