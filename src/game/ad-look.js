// Looking up at ads (Yozi 2026-12-25: "광고가 있는 쪽 건물들은 올려다보기").
// Big wall screens, the square's billboard and the photo ads on building
// walls stand higher than the usual camera shows from close by (it can't
// tilt above level), so their tops were cut off. Near one, dragging the view
// up goes further, the way it does by the towers (game/tower-look.js): no
// button and nothing automatic, so walking feels the same as anywhere else.
// Unlike the towers, walking on puts the view back level at once (`back`):
// an ad is looked at standing still, and walking on with the sky on screen
// is hard to steer.
//
//   const spots = adLookSpots(ads)  // ads: [{ x, z, top }] (top: m above the ground)
//   createTowerLook(..., () => [...towers, ...spots])
//   const hint = createAdLookHint({ toast, text })
//   hint.tick(near)                 // near: an ad spot is in range (shows once per device)

// How far from the ad (m, at 1/4 scale) and how much further the view tilts,
// by how high its top is. Further than about 2.4x its height the whole ad
// already fits on the screen. The tilt is gentler than the towers': at the
// lowest pitch the middle of the ad sits mid-screen from a few metres in
// front of it, not the sky above it (gain 3 overshot a 4-storey poster).
export function adLook(top) {
  return {
    range: Math.min(70, Math.max(16, top * 2.4)),
    gain: Math.min(7, Math.max(1.2, top / 6.5)),
  };
}

// Only ads that are up high: one that ends below this already fits.
export const AD_LOOK_MIN_TOP = 7;

export function adLookSpots(ads) {
  const out = [];
  for (const a of ads || []) {
    if (!a || !(a.top >= AD_LOOK_MIN_TOP) || !Number.isFinite(a.x) || !Number.isFinite(a.z)) continue;
    out.push({ x: a.x, z: a.z, ...adLook(a.top), back: true });
  }
  return out;
}

// The first time you're by an ad: how to look up at it (a toast, once per
// device, never while something else has the screen).
const KEY = 'mk.adLookHint';
export function createAdLookHint({ toast, text, busy = () => false, store = globalThis.localStorage }) {
  let shown = false;
  try { shown = store?.getItem(KEY) === '1'; } catch { /* ignore */ }
  let near = 0;
  return {
    tick(inRange, dt = 0) {
      if (shown) return false;
      near = inRange ? near + dt : 0;
      if (near < 1.5 || busy()) return false; // (stood by it a moment, not walking past)
      shown = true;
      try { store?.setItem(KEY, '1'); } catch { /* ignore */ }
      toast(text());
      return true;
    },
  };
}
