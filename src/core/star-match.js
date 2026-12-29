// Star Match: the twelve star signs, and how two of them go together. The
// match goes by the old rule of thumb: how far apart the signs stand on the
// circle (four apart share an element and get on best, three apart rub, six
// apart face each other and pull). Just for fun.
//
// Signs run 0 Aries … 11 Pisces. Dates are the usual ones; on the first or last
// day of a sign it can be the neighbour, by the year.
const STARTS = [[3, 21], [4, 20], [5, 21], [6, 22], [7, 23], [8, 23], [9, 23], [10, 23], [11, 22], [12, 22], [1, 20], [2, 19]];
export const SIGN_ICON = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'];
export const signOf = (m, d) => {
  const v = m * 100 + d;
  const at = STARTS.map(([a, b], i) => [a * 100 + b, i]).sort((a, b) => b[0] - a[0]).find(([s]) => v >= s);
  return at ? at[1] : 9; // (1 to 19 January: still Capricorn)
};
export const signDates = (i) => { const [m, d] = STARTS[i], [n, e] = STARTS[(i + 1) % 12]; return `${m}/${d}–${n}/${e - 1}`; };
export const elementOf = (i) => i % 4; // 0 fire, 1 earth, 2 air, 3 water
export const apart = (a, b) => { const d = Math.abs(a - b) % 12; return Math.min(d, 12 - d); };
// The two elements as one of ten pairs: 0 fire-fire, 1 fire-earth … 9 water-water.
export const elementPair = (a, b) => { const [x, y] = [elementOf(a), elementOf(b)].sort((p, q) => p - q); return [0, 4, 7, 9][x] + y - x; };

//             talk, spark, trust — by how far apart
const BASE = [[86, 74, 84], [72, 76, 73], [90, 82, 80], [62, 88, 58], [92, 93, 90], [67, 84, 72], [74, 95, 70]];
// Two people of the same signs still differ a little by their birthdays: the
// day gives a small number (0 to 4) that moves the scores, the tip and the
// place. Six days or so of a sign share one, so it doesn't give the day away.
export const dayMark = (d) => d % 5;
export function matchOf(a, b, markA = 0, markB = 0) {
  const swap = a > b || (a === b && markA > markB), [lo, hi, p, q] = swap ? [b, a, markB, markA] : [a, b, markA, markB];
  const h = (lo * 7 + hi * 11) % 13, t = p * 5 + q; // (each pair its own, the same whoever asks)
  const [talk, spark, trust] = BASE[apart(a, b)].map((v, i) => Math.min(99, v + ((h * (i + 2)) % 7) - 3 + ((t * (i * 2 + 3) + h) % 11) - 5));
  const total = Math.round(talk * 0.35 + spark * 0.3 + trust * 0.35);
  return { talk, spark, trust, total, tier: total >= 88 ? 0 : total >= 78 ? 1 : total >= 70 ? 2 : 3, apart: apart(a, b), pair: elementPair(a, b), place: (h + t) % 13, tip: (h + t * 3) % 8 };
}

// The twelve figures: real stars at [right ascension h, declination °], and the
// lines between them (by index).
const F = [
  [[[2.83, 27.3], [2.12, 23.5], [1.91, 20.8], [1.89, 19.3]], '0-1-2-3'],
  [[[5.44, 28.6], [4.48, 19.2], [4.38, 17.5], [4.33, 15.6], [4.48, 15.9], [4.6, 16.5], [5.63, 21.1], [4.01, 12.5]], '0-1-2-3-4-5-6 3-7'],
  [[[7.58, 31.9], [7.76, 28], [7.34, 22], [7.07, 20.6], [6.63, 16.4], [7.19, 30.2], [6.73, 25.1], [6.38, 22.5], [6.25, 22.5]], '0-1-2-3-4 0-5-6-7-8'],
  [[[8.78, 28.8], [8.72, 21.5], [8.74, 18.2], [8.97, 11.9], [8.28, 9.2]], '0-1-2-3 2-4'],
  [[[9.76, 23.8], [9.88, 26], [10.28, 23.4], [10.33, 19.8], [10.12, 16.8], [10.14, 12], [11.24, 15.4], [11.82, 14.6], [11.24, 20.5]], '0-1-2-3-4-5-6-7-8-3 6-8'],
  [[[11.84, 1.8], [12.33, -0.7], [12.69, -1.4], [12.93, 3.4], [13.04, 11], [13.17, -5.5], [13.42, -11.2], [13.58, -0.6]], '0-1-2-3-4 2-5-6 3-7'],
  [[[14.85, -16], [15.28, -9.4], [15.59, -14.8], [15.07, -25.3]], '0-1-2 0-2 0-3'],
  [[[16.09, -19.8], [16.01, -22.6], [15.98, -26.1], [16.35, -25.6], [16.49, -26.4], [16.6, -28.2], [16.84, -34.3], [16.87, -38], [16.91, -42.4], [17.2, -43.2], [17.62, -43], [17.79, -40.1], [17.71, -39], [17.56, -37.1]], '0-1-2 1-3-4-5-6-7-8-9-10-11-12-13'],
  [[[18.1, -30.4], [18.35, -29.8], [18.4, -34.4], [18.47, -25.4], [18.76, -27], [18.92, -26.3], [19.12, -27.7], [19.04, -29.9]], '0-1-2-0 1-3-4-1 4-5-6-7-4 7-2'],
  [[[20.3, -12.5], [20.35, -14.8], [20.77, -25.3], [20.86, -26.9], [21.44, -22.4], [21.78, -16.1], [21.67, -16.7], [21.37, -16.8], [21.1, -17.2]], '0-1-2-3-4-5-6-7-8-1'],
  [[[20.79, -9.5], [21.53, -5.6], [22.1, -0.3], [22.36, -1.4], [22.48, 0], [22.59, -0.1], [22.88, -7.6], [22.91, -15.8], [22.28, -7.8]], '0-1-2-3-4-5-6-7 2-8'],
  [[[25.19, 30.1], [25.23, 24.6], [25.52, 15.3], [25.76, 9.2], [26.03, 2.8], [25.05, 7.9], [24.81, 7.6], [23.99, 6.9], [23.67, 5.6], [23.47, 6.4], [23.29, 3.3], [23.45, 1.3], [23.7, 1.8]], '0-1-2-3-4-5-6-7-8-9-10-11-12-8'],
];
/** A sign's figure in a 1 × 1 box round its middle, y down, east on the left as
 * in the sky: { stars: [[x, y]…], lines: [[i, j]…] }. */
export function figureOf(sign) {
  const [pts, path] = F[sign];
  const dec = pts.reduce((s, p) => s + p[1], 0) / pts.length, k = 15 * Math.cos((dec * Math.PI) / 180);
  const q = pts.map(([ra, de]) => [-ra * k, -de]);
  const xs = q.map((p) => p[0]), ys = q.map((p) => p[1]);
  const x0 = (Math.min(...xs) + Math.max(...xs)) / 2, y0 = (Math.min(...ys) + Math.max(...ys)) / 2;
  const size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const lines = path.split(' ').flatMap((s) => { const n = s.split('-').map(Number); return n.slice(1).map((v, i) => [n[i], v]); });
  return { stars: q.map(([x, y]) => [(x - x0) / size, (y - y0) / size]), lines };
}
