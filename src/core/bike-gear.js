// The bike's three gears on the street (Yozi 2026-12-30: 5.5, 6.5 and 7.5 m/s
// on the basic bike; the faster bikes, boards and scooters go up by the same
// share). Second is what BIKE_K is set at (core/world-scale.js), and where a
// new rider starts; the gear is remembered.
export const GEAR_MS = [5.5, 6.5, 7.5];
const KEY = 'mk.bikeGear';

export function createGear(storage = globalThis.localStorage) {
  let n = 2;
  try { const v = +storage?.getItem(KEY); if (v >= 1 && v <= GEAR_MS.length) n = Math.round(v); } catch { /* storage blocked */ }
  return {
    get n() { return n; },
    // times the second gear's speed
    get k() { return GEAR_MS[n - 1] / GEAR_MS[1]; },
    next() {
      n = (n % GEAR_MS.length) + 1;
      try { storage?.setItem(KEY, String(n)); } catch { /* storage blocked */ }
      return n;
    },
  };
}
