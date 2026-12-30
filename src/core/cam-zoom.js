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
// 1x in a room, where people have their full size. A wide screen is nearer (Yozi
// 2026-12-29, from two computer screenshots). A phone held upright keeps the
// distance he took from a phone screenshot on 2026-12-27: nearer, the action
// button covers your legs.
export const WIDE_DIST = 4.2, UPRIGHT_DIST = 5.2;
// (Asked for every frame, and reading the window's size makes the browser lay the page out: kept until it changes.)
let tall = null;
globalThis.addEventListener?.('resize', () => { tall = null; });
const isTall = () => (tall ??= globalThis.innerHeight > globalThis.innerWidth);
export const everydayDist = (upright = isTall()) => (upright ? UPRIGHT_DIST : WIDE_DIST);
// 1x on the street: as much further back as the people there grew (25% to 40% of
// real, 2026-12-30), so that you are about as big on the screen as in those
// screenshots. From here the ground is slow enough to run and ride over, too:
// from 4.2 it made players dizzy (2026-12-29).
export const STREET_K = 1.6;
export const streetDist = (upright) => everydayDist(upright) * STREET_K;
// As near as you still fit on the screen, head to feet, at the usual tilt (Yozi 2026-12-29 asked to come nearer; it was 3).
// On the street as much further as the people grew (2026-12-30, 25% to 40%).
export const STREET_NEAR = 2.4, STREET_FAR = 28;
export const ROOM_NEAR = 1.5, ROOM_FAR = 9;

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
  return Number.isFinite(v) ? clamp(v, STREET_NEAR, STREET_FAR) : streetDist();
}

// cam: { dist }
export function createCamZoom(cam) {
  let street = savedStreetDist(), wasPlain = true, timer = 0;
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
  };
}
