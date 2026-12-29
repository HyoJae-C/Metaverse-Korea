// The street camera steps back while you run or ride. Up close the street
// flies past: how fast it looks goes by speed over the camera's distance, and
// the closer everyday view (core/cam-zoom.js, 5.2 where it was 9) made running
// and the bike look far faster than the speed they were tuned at (Yozi
// 2026-12-29: many players feel dizzy). Walking keeps the player's own view.
//
// The step is slow both ways, so the view doesn't pump at every stop, and
// someone already far back stays where they are.
const STEPS = [[2.25, 1], [4.5, 1.5], [9, 1.73], [22, 2]]; // [m/s on the street, times as far]
const ENOUGH = 12; // from here on (cam.dist) it is never moved further back
const RATE = 1.6; // how fast it closes the gap (per second)

export function backFor(speed) {
  if (!(speed > STEPS[0][0])) return 1;
  for (let i = 1; i < STEPS.length; i++) {
    const [s0, k0] = STEPS[i - 1], [s1, k1] = STEPS[i];
    if (speed <= s1) return k0 + ((k1 - k0) * (speed - s0)) / (s1 - s0);
  }
  return STEPS.at(-1)[1];
}

export function createPaceCam() {
  let k = 1;
  return {
    // moved: metres gone this frame; can: the everyday street view, on foot or
    // riding. Returns the distance to stand at, for the player's own (dist).
    update(dt, { moved, can, dist }) {
      const want = can && dt > 0 ? backFor(moved / dt) : 1;
      k += (want - k) * (1 - Math.exp(-dt * RATE));
      return Math.max(dist, Math.min(dist * k, ENOUGH));
    },
  };
}
