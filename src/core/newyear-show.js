// The New Year's countdown at Modu Tower, midnight 1 January 2027 KST (Yozi
// 2026-12-31): when, and the program of bursts. Pure, no DOM; it is drawn by
// game/newyear-tower.js. Times are seconds from midnight, negative before.
//
// Midnight is a sunny morning in the game's four-hour day (7:42), so that
// night goes on (Yozi: "그 시간은 밤이어야겠네"), and on until the real morning
// (Yozi: "2027년 첫 아침은 실제 아침시간이어야지"): the clock of all Seoul is held
// in the evening for the show and then goes slowly to midnight by 7:20 KST,
// when the game's own night (7:00-7:40) takes it from there. Its own sunrise
// then comes at 7:46, a minute from the real one in Seoul on 1 January (7:47):
// the first sun of 2027, to be seen from Baegundae.
//
// Short (3½ minutes) and once only: a show is rare (Yozi 2026-11-12). What is
// its own is the tower: it fills with light for a minute, and the fireworks
// come out of its walls, on six levels, and from the lake beside it, as at the
// real tower in Jamsil, whose wall also turns red, counts down from 60 and
// carries greetings (looked up 2026-12-31). No rings, no pictures (his taste, fireworks-show.js).
import { gameHour } from './show-clock.js';
import { COLORS, GOLD } from './fireworks-show.js';

export const MIDNIGHT = Date.UTC(2026, 11, 31, 15); // 2027-01-01 0:00 KST
export const NIGHT = -1380, HANDOVER = 26400; // 23:37, 7:20: the city's clock is held between them
export const SUNRISE = 27960; // 7:46: the sun on the horizon
export const ALERT = 600, LIT = 240, FILL = 60, COUNT = 10; // seconds before midnight: the notice, the wall lights up, the light climbs, the numbers
export const OPENING = [-150, -122]; // a send-off to 2026 over the lake
export const SHOW = 210; // the last shell
export const LIGHTS_OUT = 1680, TOWER_END = 1805; // 0:28: till then the tower stays lit in gold
export const PHOTO = [105, 135], FINALE = 185;
export const END = 29100; // 8:05: the sun is up, all of it is over

// The hour of the game's day all over Seoul, or null: the clock's own. Dark
// all the while, so only the windows show it (core/night-lights.js): they come
// back on for the show, and go out one by one through the night.
const EVENING = 20;
export function hourAt(t) {
  if (t <= NIGHT || t >= END) return null;
  const k = (a, b) => Math.min(1, Math.max(0, (t - a) / (b - a))), own = gameHour(MIDNIGHT + NIGHT * 1000) + 24;
  if (t < 0) return (own + (EVENING - own) * k(NIGHT, -ALERT)) % 24;
  return t < HANDOVER ? EVENING + (24 - EVENING) * k(LIGHTS_OUT, HANDOVER) : gameHour(MIDNIGHT + t * 1000);
}
// The tower's show again at 3:40 and 4:30 KST (Yozi: hardly anyone saw the first): the start
// (seconds from midnight) of the one on now, from its notice until the next one's.
export const SHOWS = [0, 13200, 16200];
export const showStart = (t) => SHOWS.findLast((s) => t >= s - ALERT) ?? 0;
// How high the light stands in the tower (0 the foot, 1 the tip).
export const fillAt = (t) => Math.min(1, Math.max(0, (t + FILL) / FILL));
// What the tower's wall shows: { words } (each character stacked up the wall),
// { number } or { sheep } (2027 is the year of the red sheep), or null.
const GREETINGS = ['2027', '新年快乐', 'HAPPY NEW YEAR', 'あけましておめでとう', '새해복많이받으세요'];
export function wallAt(t) {
  if (t < -LIT || t >= LIGHTS_OUT + 40) return null;
  if (t < OPENING[0]) return { words: 'SEOUL' };
  if (t < -FILL) return { words: 'ADIEU 2026' };
  if (t < 0) return { number: Math.ceil(-t) };
  if (t < 16) return { words: '2027' };
  if (t < 38) return { words: 'HAPPY NEW YEAR' };
  if (t < 60) return { words: '새해복많이받으세요' };
  if (t < PHOTO[0]) return { sheep: true };
  if (t < PHOTO[1]) return { words: '2027' };
  if (t < FINALE) return { words: GREETINGS[Math.floor((t - PHOTO[1]) / 10) % GREETINGS.length] };
  return { words: '2027' };
}
// The number to call out (10 … 1), 0 for the first seconds of the year, or null.
export const countAt = (t) => (t >= -COUNT && t < 0 ? Math.ceil(-t) : t >= 0 && t < 7 ? 0 : null);

const WARM = ['#ff4d5e', '#ff9a3c', '#ffd34d', '#ff7ae0', '#ff7a5c', '#ffffff'];
const COOL = ['#4dd2ff', '#b07bff', '#3df0c8', '#5b8cff', '#ffffff', '#c8ff5a'];

const LAKE = { a: 0.72, r: 72 }; // (the east lake's near end, from the tower)

// Every burst, in time order, in the form core/fireworks-sky.js draws. A spot
// is an angle round the tower (a), metres out from its middle (r) and a height
// (h); r null: on the tower's wall at that height.
//   jet: sparks shot out of the wall along a, no climbing shell
//   fall: sparks spilling down the wall
// out: the shell is shot from the tower. The rest climb from the lake: the real
// show fires from six levels of the tower and the lake, nowhere else.
// tip: the tower's height in metres.
export function newYearProgram(tip) {
  let s = 20270101;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647), pick = (l) => l[Math.floor(r() * l.length)];
  const out = [], add = (t, kind, a, rad, h, color, color2 = color, more = {}) => out.push({ t, kind, a, r: rad, h, color, color2, scale: 1, seed: 1 + Math.floor(r() * 1e9), trail: 1.8, ...more });
  const turn = Math.PI * 2;
  // The whole tower at once, from the foot up (up: seconds from foot to tip).
  const blast = (t, colors, { rows = 6, round = 8, up = 0.9, down = false } = {}) => {
    for (let i = 0; i < rows; i++) for (let k = 0; k < round; k++) {
      const f = i / (rows - 1);
      add(t + (down ? 1 - f : f) * up, 'jet', ((k + (i % 2) / 2) / round) * turn, null, tip * (0.14 + 0.82 * f), colors[(i + k) % colors.length], '#ffffff');
    }
  };
  // One to three shells beside the tower, stacked.
  const flowers = (t, colors, kinds, n, low, high) => {
    const a = r() * turn;
    for (let i = 0; i < n; i++) {
      const kind = pick(kinds), gold = kind === 'willow' || kind === 'kamuro';
      add(t + i * 0.12, kind, a + (i % 2 ? Math.PI : 0) + (r() - 0.5) * 0.7, 28 + r() * 24, tip * (low + (high - low) * ((i + r()) / n)), gold ? GOLD : pick(colors), gold ? GOLD : pick(colors), { scale: 0.85 + r() * 0.35, out: true });
    }
  };
  // Shells sent up from the lake, south-east of the tower.
  const lake = (t, colors, kinds, n) => { for (let i = 0; i < n; i++) { const kind = pick(kinds), gold = kind === 'willow' || kind === 'kamuro'; add(t + i * 0.15, kind, LAKE.a + (r() - 0.5) * 0.7, LAKE.r + (r() - 0.5) * 34, tip * (0.32 + 0.6 * r()), gold ? GOLD : pick(colors), gold ? GOLD : pick(colors), { scale: 0.8 + r() * 0.3 }); } };
  // Goodbye 2026, over the lake, before the minute begins.
  for (let t = OPENING[0]; t < OPENING[1]; t += 1.3 + r() * 0.5) lake(t, COLORS, ['peony', 'pistil', 'willow', 'peony'], pick([1, 2, 2]));
  // 0:00: the new year.
  blast(0, [GOLD, '#ffffff', '#ff4d5e'], { round: 10, up: 1.1 });
  for (let k = 0; k < 3; k++) add(1.6, 'kamuro', (k / 3) * turn, 12, tip * 1.12, GOLD, GOLD, { scale: 1.4, out: true });
  for (const t of [4.5, 7.5, 10.5, 13]) { blast(t, t % 2 ? WARM : COOL, { up: 0.5 }); flowers(t + 0.6, COLORS, ['peony', 'pistil'], 3, 0.6, 1.15); }
  // Act 1: big warm flowers either side of it, high and low.
  for (let t = 16; t < 59; t += 1 + r() * 0.5) (r() < 0.3 ? lake(t, WARM, ['peony', 'pistil', 'dahlia'], 2) : flowers(t, WARM, ['peony', 'peony', 'pistil', 'dahlia', 'kamuro'], pick([1, 2, 2, 3]), 0.4, 1.1));
  for (const t of [27, 38, 49]) blast(t, WARM, { up: 1.4 });
  // Act 2: a spiral winding up the tower, then two winding down.
  for (let round = 0; round < 3; round++) for (let i = 0; i < 64; i++) {
    const f = i / 63, y = round % 2 ? 1 - f : f, t = 60.5 + round * 14.5 + f * 9;
    for (let k = 0; k < (round ? 2 : 1); k++) add(t, 'jet', f * turn * 4 + k * Math.PI, null, tip * (0.1 + 0.86 * y), COOL[(Math.floor(i / 8) + k) % 5], '#ffffff');
  }
  for (let t = 63; t < 104.5; t += 1.4 + r() * 0.6) flowers(t, COOL, ['peony', 'pistil', 'dahlia'], pick([1, 2, 2]), 0.7, 1.25);
  // Photo time: golden willows from the crown, nothing else.
  for (let t = PHOTO[0] + 1; t < PHOTO[1] - 2; t += 1.3) for (let k = 0; k < 3; k++) add(t + k * 0.2, 'willow', ((k + r() * 0.8) / 3) * turn, 14 + r() * 34, tip * (1 + r() * 0.2), GOLD, GOLD, { scale: 1.35, out: true });
  // Build-up: every colour, faster and faster.
  for (let t = PHOTO[1]; t < FINALE - 0.5;) { const k = (t - PHOTO[1]) / (FINALE - PHOTO[1]); flowers(t, COLORS, ['peony', 'pistil', 'dahlia', 'rainbow', 'kamuro', 'small'], pick([1, 2, 3]), 0.4, 1.2); t += 1.1 - 0.65 * k; }
  for (const t of [143, 153, 162, 170, 177]) blast(t, COLORS, { up: 0.8, down: t % 2 === 0 });
  // Finale: the sky full, then gold pouring down the tower from top to foot.
  for (let t = FINALE; t < 198; t += 0.5) flowers(t, COLORS, ['peony', 'rainbow', 'pistil', 'peony', 'willow'], 2, 0.5, 1.25);
  for (let t = FINALE + 0.4; t < 198; t += 1.1) lake(t, COLORS, ['peony', 'rainbow', 'pistil'], 2);
  for (const t of [FINALE, 189, 193, 197]) blast(t, COLORS, { up: 0.5 });
  for (let t = 199; t < 207; t += 0.8) for (let k = 0; k < 12; k++) add(t, 'fall', ((k + (Math.round(t / 0.8) % 2) / 2) / 12) * turn, null, tip * (0.97 - 0.2 * (k % 3)), GOLD, '#fff1c9');
  for (let k = 0; k < 5; k++) add(200 + k * 0.25, 'kamuro', (k / 5) * turn, 26, tip * 1.15, GOLD, GOLD, { scale: 1.5, out: true });
  return out.sort((x, y) => x.t - y.t);
}
