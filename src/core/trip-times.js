// How long a trip takes in the game, and what it costs, by each way to go:
// the map's place card shows them side by side, like a maps app's route
// tabs (Yozi 2026-12-15). Times are the player's own seconds at the game's
// speeds, not real Seoul's; fares are real Seoul's (core/taxi.js,
// core/subway.js). A rough guess, so the card says "about".
import { taxiFare, ROUTE_K } from './taxi.js';
import { FARE as SUBWAY_FARE, HEADWAY, STOP_SECONDS, stopsBetween } from './subway.js';
import { BIKE_BASIC, BIKE_K, ON_FOOT, PACE_K } from './world-scale.js';

export { ROUTE_K }; // streets are about 1.3 × the straight line (as the taxi meter guesses)
export const WALK_MS = ON_FOOT.walk; // m/s
export const BIKE_MS = BIKE_BASIC * BIKE_K * PACE_K; // m/s, the basic bike (main.js passes your own bike's speed)
// The taxi: it drives up, you get in, it pulls away (game/taxi-car.js), the
// ride screen (5.6 s, game/taxi.js), then it pulls in and you get out. The
// same whatever the distance: the ride screen is where the drop-off loads.
export const TAXI_S = 2.4 + 0.5 + 1.6 + 5.6 + 1.4 + 0.5;
// The subway: down the stairs, through the gate to the platform and back up
// at the other end, plus half a train's headway waiting on average.
export const STATION_S = 30;

const walkS = (m) => (m * ROUTE_K) / WALK_MS;

// { walk, bike, taxi, subway } for a trip of straight-line `m` metres from
// (ax, az) to (bx, bz); each { s, won }. subway only when trip is given:
// { a, b, n } = metres to your station, metres from the other station to the
// place, and the stops (from, to, count of stations on the loop).
export function tripTimes(ax, az, bx, bz, { bike = BIKE_MS, trip = null, night = false } = {}) {
  const m = Math.hypot(bx - ax, bz - az);
  const out = {
    walk: { s: walkS(m), won: 0 },
    bike: { s: (m * ROUTE_K) / bike, won: 0 },
    taxi: { s: TAXI_S, won: taxiFare(ax, az, bx, bz, night) },
  };
  if (trip) {
    const { from, to, n } = trip.stops;
    const stops = Math.min(stopsBetween(from, to, 1, n), stopsBetween(from, to, -1, n)); // (the train goes either way round the loop)
    out.subway = { s: walkS(trip.a) + STATION_S + HEADWAY / 2 + stops * STOP_SECONDS + walkS(trip.b), won: SUBWAY_FARE, stops };
  }
  return out;
}

// Seconds as the card says them: { sec } under a minute (to 5 s), then
// { min, sec } to the half minute under ten, then { min }.
export function tripClock(s) {
  if (s < 57.5) return { sec: Math.max(5, Math.round(s / 5) * 5) };
  if (s < 585) { const h = Math.round(s / 30); return { min: Math.floor(h / 2), sec: (h % 2) * 30 }; }
  return { min: Math.round(s / 60) };
}
