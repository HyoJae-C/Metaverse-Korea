// Looking up at Modu Tower (core/haneul.js, 278 m to the tip). The usual
// camera can't tilt above level (pitch 0.12 at the lowest), so near the tower
// its top was cut off by the top of the screen, even from 450 m away. Within
// RANGE of it, dragging the view up goes further: the camera sinks to the
// ground behind the character and tilts up, so the whole tower fits on the
// screen from about 160 m away. Elsewhere nothing changes (the drone show's
// -0.12 and the palace courts' -0.03 stay as they were: the tilt-up only
// starts below -0.12).
//   const towerLook = createTowerLook(() => towerPosition);
//   towerLook.min(p)                // the lowest pitch here, or null (the usual)
//   towerLook.lift(cam.pitch, dist) // m to raise the point the camera looks at
//   towerLook.tick(cam, p, dt)      // walked away still looking up: ease back
// more(): other towers [{ x, z, range, gain }] (Namsan's tower on its summit,
// game/namsan-walk.js lookUp: close and short, so it tilts up further).
export const TOWER_LOOK = { range: 700, minPitch: -0.35, from: -0.12, gain: 3 };
// Home (Yozi 2026-12-01: look up at home too). Outside: Modumodu Foret's two
// 50 m towers (core/modu-foret-shape.js FORET_TOWERS, the point between them),
// from the paths round them. Inside a home: up to the ceiling and its lights.
export const HOME_LOOK = { x: -267.6, z: 1, range: 70, gain: 5 };
// The 63 tower (core/yeouido-models.js, 124 m: half the real one), Yozi
// 2026-12-02: from its door and the riverside round it, as Namsan's (#1010).
export const TOWER63_LOOK = { range: 250, gain: 8 };
export const HOME_ROOM_LOOK = { minPitch: -0.2 }; // (further and the screen is all ceiling)

// How far the look-at point rises for a pitch below `from` (0 above it): at
// the lowest pitch and the usual 9 m, about 6 m, so the view tilts up ~32°.
export function towerLift(pitch, dist, gain = TOWER_LOOK.gain) {
  return Math.max(0, TOWER_LOOK.from - pitch) * dist * gain;
}

// also(p): another place that looks up (game/buddha-view.js), its lowest pitch or null.
export function createTowerLook(at, also = () => null, more = () => []) {
  let gain = TOWER_LOOK.gain; // the tower you're by (min() picks it)
  return {
    min(p) {
      const t = at();
      gain = TOWER_LOOK.gain;
      if (t && Math.hypot(p.x - t.x, p.z - t.z) < TOWER_LOOK.range) return TOWER_LOOK.minPitch;
      for (const q of more() || []) if (Math.hypot(p.x - q.x, p.z - q.z) < q.range) { gain = q.gain || gain; return TOWER_LOOK.minPitch; }
      return also(p);
    },
    lift: (pitch, dist) => towerLift(pitch, dist, gain),
    tick(cam, p, dt) {
      if (cam.pitch < TOWER_LOOK.from && this.min(p) == null) cam.pitch += (TOWER_LOOK.from - cam.pitch) * Math.min(1, dt * 2);
    },
  };
}
