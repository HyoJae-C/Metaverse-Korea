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
export const STREET_DIST = 5.2; // 1x on the street (Yozi 2026-12-27, from a phone screenshot; it was 9)
export const ROOM_DIST = 9; // 1x in a room
export const STREET_NEAR = 3, STREET_FAR = 28;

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
  return Number.isFinite(v) ? clamp(v, STREET_NEAR, STREET_FAR) : STREET_DIST;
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
