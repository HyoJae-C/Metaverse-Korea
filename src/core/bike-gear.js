// The bike's three speeds on the street (Yozi 2027-01-01: 20, 25 and 30 km/h
// on the basic bike, 5.5, 6.5 and 7.5 m/s before; the faster bikes, boards and
// scooters go up by the same share). Second is what BIKE_K is set at
// (core/world-scale.js), and where a new rider starts; the gear is remembered.
import { BIKE_BASIC } from './world-scale.js';

export const GEAR_MS = [20 / 3.6, 25 / 3.6, 30 / 3.6];
// What a ride of this garage speed (core/bike-garage.js) does in gear n, in
// km/h: the button's number. And all its gears, for the bag and the ride shops.
export const kmh = (speed, n) => (speed / BIKE_BASIC) * GEAR_MS[n - 1] * 3.6;
export const kmhRange = (speed) => `${Math.round(kmh(speed, 1))}–${Math.round(kmh(speed, GEAR_MS.length))} km/h`;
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
