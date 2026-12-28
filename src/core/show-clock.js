// Shared clock helpers for the timed shows (drone-show.js, fireworks-show.js,
// rainbow-fountain.js) and the game's day (weather.js). Pure, no DOM.
//
// The game's day is four hours long, the same for everyone (worked out
// from the clock, like the weather): 22.5 minutes of morning, 155 of day,
// 22.5 of sunset and 40 of night. Most nights are quiet now (the night
// market, the sunset): a show is rare, so it feels special (Yozi
// 2026-11-13: a show every night, eight a day, and people lost interest).
// Two nights a day have one, at Japan's, China's and Taiwan's evening:
// 20:10 KST the lantern parade to Jogyesa's every day, and 23:10 KST the
// Yeouido fireworks and the Ttukseom drone show taking turns day by day
// (PLAN). (2026-11-11: three hours, a longer night for the shows and
// Myeongdong's night carts; was two hours with a show every other night.)
// (2026-12-09, Yozi: too much night. Four hours with the same 60-minute
// night: night 33% → 25%, the day 75 → 135 minutes, six nights a day.
// Nights four hours apart can't land on both 20:10 and 23:10, so the
// lantern parade moved to 19:10 and the fireworks / drones kept 23:10.)
// (2026-12-28, Yozi: a longer day still. 155 minutes of day, 40 of night.
// Cycles start 20 minutes earlier, so nights and shows begin when they did;
// the longest show, landing included, is over 7 minutes before the morning.)

// 0 → 1 with soft ends (smoothstep), clamped.
export const smooth = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };

const MIN = 60e3;
export const CYCLE = { morning: 22.5, day: 155, sunset: 22.5, night: 40 }; // minutes, in this order
export const CYCLE_MS = (CYCLE.morning + CYCLE.day + CYCLE.sunset + CYCLE.night) * MIN;
export const NIGHT_FROM = (CYCLE.morning + CYCLE.day + CYCLE.sunset) * MIN; // into the cycle
export const SHOW_FROM = NIGHT_FROM + 10 * MIN; // a show starts 10 minutes into the night (its notice comes at nightfall)
export const FIREWORKS = 0, DRONES = 1, LANTERNS = 2; // which show a cycle has (showOf)

// Cycles start at 6:40 UTC (15:40 KST) and every four hours after, so
// their nights start at 19:00 and 23:00 KST (then 3:00, 7:00, 11:00, 15:00).
export const CYCLE_FROM = (6 * 60 + 40) * MIN;
export const cycleNumber = (t) => Math.floor((t - CYCLE_FROM) / CYCLE_MS);
export const cycleStart = (n) => n * CYCLE_MS + CYCLE_FROM; // when cycle n starts (ms)
export const cycleMs = (t) => (((t - CYCLE_FROM) % CYCLE_MS) + CYCLE_MS) % CYCLE_MS; // how far into its cycle
export const DAY_CYCLES = (24 * 60 * MIN) / CYCLE_MS; // 6
export const NONE = -1; // a quiet night
// Which night of a day has which show, for PLAN_DAYS days in turn (days of
// cycles from 15:40 KST; its show nights are on the same KST and UTC day as
// before, so fireworks and drones keep taking turns in the same order).
// Night k of a day starts its show at 19:10 + 4k hours KST: 0 → 19:10,
// 1 → 23:10.
const PLAN = [
  { 0: LANTERNS, 1: FIREWORKS }, // 2026-11-13 (KST) and every other day
  { 0: LANTERNS, 1: DRONES },
];
export const PLAN_DAYS = PLAN.length;
export const PERIOD = PLAN_DAYS * DAY_CYCLES; // cycles before the plan repeats
const mod = (a, b) => ((a % b) + b) % b;
export const showOf = (n) => PLAN[mod(Math.floor(n / DAY_CYCLES), PLAN_DAYS)][mod(n, DAY_CYCLES)] ?? NONE;
// The drone shows counted one by one, for their changing parts.
const DRONE_SLOTS = [...Array(PERIOD).keys()].filter((r) => showOf(r) === DRONES);
// An extra show (an operator's "/드론쇼") in a cycle without one counts as
// the regular show before it, so it plays that show once more (hello,
// pattern, act 3) and the next regular show still gets its own turn.
export const droneNumber = (n) => Math.floor(n / PERIOD) * DRONE_SLOTS.length + DRONE_SLOTS.filter((r) => r <= mod(n, PERIOD)).length - 1;

// Is it the game's night (the last CYCLE.night minutes of each cycle)?
export const isGameNight = (now) => cycleMs(now) >= (CYCLE.morning + CYCLE.day + CYCLE.sunset) * MIN;

// The game's clock as an hour of a 24-hour day (sunrise 6:00, sunset
// 18:00, the sky's colours in weather.js): morning runs 5:18–8:00, day
// 8:00–16:30, sunset 16:30–18:42, night 18:42–5:18.
export const SKY_SUN = { rise: 6, set: 18 };
const SKY_HOURS = [5.3, 8, 16.5, 18.7, 29.3];
export function gameHour(now) {
  let m = cycleMs(now) / MIN, i = 0;
  const lens = [CYCLE.morning, CYCLE.day, CYCLE.sunset, CYCLE.night];
  while (i < 3 && m >= lens[i]) m -= lens[i++];
  return (SKY_HOURS[i] + ((SKY_HOURS[i + 1] - SKY_HOURS[i]) * m) / lens[i]) % 24;
}

// Start times (ms) of one show (FIREWORKS, DRONES or LANTERNS) around
// `now`: a whole plan back to a whole plan ahead, in order.
// Includes an extra show an operator started (setExtraShow).
export function showStarts(now, which) {
  const n = cycleNumber(now), out = [];
  for (let k = n - PERIOD; k <= n + PERIOD; k++) if (showOf(k) === which) out.push(cycleStart(k) + SHOW_FROM);
  const x = extra[which];
  if (x != null && Math.abs(cycleNumber(x) - n) <= PERIOD) {
    out.push(x);
    out.sort((a, b) => a - b);
  }
  return out;
}

// One extra show on top of the plan (operators' "/드론쇼", core/show-now.js):
// its start in ms, or null for none. The same on every screen, from the server.
const extra = {};
export function setExtraShow(which, start) {
  if (Number.isFinite(start)) extra[which] = start;
  else delete extra[which];
}
