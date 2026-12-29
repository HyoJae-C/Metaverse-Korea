// 토정비결 (Tojeong Bigyeol), the New Year fortune book: how a birthday picks
// one of its 144 readings (8 × 6 × 3). The sums are the traditional ones:
//   upper  = (Korean age + the year's number) mod 8
//   middle = (days in your birth month that year + that month's number) mod 6
//   lower  = (your lunar birth day + that day's number) mod 3
// (nothing left over counts as 8, 6 or 3). The numbers come from the 60-year
// cycle names of the YEAR BEING READ, by two old tables: 중천수 for the year,
// 선천수 for the month, one of each for the day. (甲子: 20, 18, 18.)
//
// The lunar calendar here is Korea's (it is not always China's): new year's
// day, the long and short months and the leap month of 1925 to 2049, packed
// from the korean_lunar_calendar package (the KASI tables).
const Y0 = 1925;
const PACK = '3dslz,12d63,24r34,4m5cm,29v6w,21vvh,sy7j,1m3hg,2x4yh,1oyzw,12d5u,2adhz,14xm1,3iuhq,1newh,t1d2,1m6xm,1gylp,1s4rn,49jx5,1teln,1reow,45bbp,1ngh4,3ay1o,t2y7,1nzfo,3cbq2,24y7g,24n4y,4kjpz,22o16,45d7i,1nh9t,tzc6,1o61n,1ov1p,12bkz,2aae0,2aa7f,28aao,1ypxx,1nl7r,3bw0t,uf5b,1rrc4,3n1ay,154q5,1455t,3h9g6,1lu09,2wwf2,f19s,ufxh,1s49n,24r3i,248wz,48is8,21usr,43sf4,1m2pe,f8dj,3dspo,12d68,24r38,4m5i2,29v71,21vky,1m2ty,1m3hk,2x53y,1rs4x,12d5y,2b2vv,14xm6,10xsz,3auqf,t1d6,1m6n3,3byxh,j6lj,49kv0,1tels,1rep1,45bh5,1ngh8,t2xt,1m8d2,1nzfs,3dqhq,wpbl,24nxi,4kkm3,22o1a,1nggz,3azh4,tzca,1o5r3,3dq51,12bl4,2aaho,2aa7j,28aat,1yq1m,1ytrf,u2ht,1ov6e,1s3zd,3n1lq,154q9,1qm92,3h9jv,1lu0d,q882,u3iv,uhii,1s3z3,49i8l,248x4,4jrh9,21usv,1lvl0,386e1,f8do,w2e8';
const YEARS = PACK.split(',').map((s) => parseInt(s, 36)); // new year's day (days after 1 January) | leap month << 6 | long months << 10
export const FIRST_YEAR = Y0 + 1, LAST_YEAR = Y0 + YEARS.length - 1;

const DAY = 864e5;
const dayNo = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / DAY); // days since 1970
// A lunar year's months in order: { m, leap, days, start } (start: a day number).
export function lunarMonths(y) {
  const v = YEARS[y - Y0];
  if (v == null) return null;
  const leapM = (v >> 6) & 15, bits = Math.floor(v / 1024);
  let start = dayNo(y, 1, 1) + (v & 63);
  return Array.from({ length: leapM ? 13 : 12 }, (_, i) => {
    const leap = !!leapM && i === leapM, m = leapM && i >= leapM ? i : i + 1;
    const days = (bits >> i) & 1 ? 30 : 29, o = { m, leap, days, start };
    start += days;
    return o;
  });
}
export const leapMonthOf = (y) => (YEARS[y - Y0] >> 6) & 15;
/** A date of ours → its lunar date { y, m, d, leap }, or null outside the table. */
export function toLunar(y, m, d) {
  const n = dayNo(y, m, d);
  for (const ly of [y, y - 1]) {
    const ms = lunarMonths(ly);
    if (!ms || n < ms[0].start) continue;
    const at = ms.find((o) => n >= o.start && n < o.start + o.days);
    if (at) return { y: ly, m: at.m, d: n - at.start + 1, leap: at.leap };
  }
  return null;
}

// The 60-year cycle: 0 = 甲子.
const mod = (a, b) => ((a % b) + b) % b;
export const yearCycle = (y) => mod(y - 4, 60);
export const monthCycle = (y, m) => { const stem = mod((yearCycle(y) % 5) * 2 + 2 + m - 1, 10), branch = mod(m + 1, 12); return mod(6 * stem - 5 * branch, 60); };
export const dayCycle = (n) => mod(n + 17, 60); // (1970-01-01 was 辛巳, the 18th)
export const cycleHanja = (c) => '甲乙丙丁戊己庚辛壬癸'[c % 10] + '子丑寅卯辰巳午未申酉戌亥'[c % 12];
export const cycleHangul = (c) => '갑을병정무기경신임계'[c % 10] + '자축인묘진사오미신유술해'[c % 12];

// 중천수 (JUNG) and 선천수 (SEON), by stem 甲… and by branch 子….
const JUNG_S = [11, 10, 9, 8, 7, 11, 10, 9, 8, 7], JUNG_B = [9, 11, 8, 8, 11, 7, 7, 11, 10, 10, 11, 9];
const SEON_S = [9, 8, 7, 6, 5, 9, 8, 7, 6, 5], SEON_B = [9, 8, 7, 6, 5, 4, 9, 8, 7, 6, 5, 4];
export const yearNumber = (c) => JUNG_S[c % 10] + JUNG_B[c % 12];
export const monthNumber = (c) => SEON_S[c % 10] + SEON_B[c % 12];
export const dayNumber = (c) => SEON_S[c % 10] + JUNG_B[c % 12];

/** The reading of lunar year `year` for a lunar birthday. A leap month counts as
 * the plain one, and the 30th as the 29th in a year that month is short. */
export function castTojeong({ y, m, d }, year) {
  const month = lunarMonths(year).find((o) => o.m === m && !o.leap);
  const day = Math.min(d, month.days);
  const part = (a, b, n) => ({ a, b, n, r: mod(a + b, n) || n });
  const upper = part(year - y + 1, yearNumber(yearCycle(year)), 8);
  const middle = part(month.days, monthNumber(monthCycle(year, m)), 6);
  const lower = part(day, dayNumber(dayCycle(month.start + day - 1)), 3);
  return { year, upper, middle, lower, code: `${upper.r}${middle.r}${lower.r}` };
}

// Which lunar year people ask about: the one we are in, and from December the
// next (토정비결 is read around New Year). Korea's date.
export function readingYear(now = Date.now()) {
  const k = new Date(now + 9 * 36e5), y = k.getUTCFullYear(), m = k.getUTCMonth() + 1;
  return m === 12 ? y + 1 : toLunar(y, m, k.getUTCDate()).y;
}

// The twelve months of a reading (the game's own, not the book's): 2 bright,
// 1 fair, 0 slow. Brighter where the lower number says the year opens up
// (1: spring, 2: summer into autumn, 3: the last months), never gloomy: 3 slow
// months at most, 4 bright ones at least.
// Which line each month gets goes by the birthday (birthSeed), so two people
// with the same code don't read the very same page.
export const birthSeed = ({ y, m, d }, year) => Math.imul((y * 13 + m) * 31 + d, 0x9e3779b1) ^ Math.imul(year, 0x85ebca6b);
const dice = (seed) => { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
// The birthday's own luck: a colour (0 to 7), a number (1 to 9), a lunar day.
export function luckOf(seed) { const r = dice(seed ^ 0x51f15e); return { color: Math.floor(r() * 8), n: 1 + Math.floor(r() * 9), d: 1 + Math.floor(r() * 29) }; }
export function monthsOf({ upper, middle, lower }, seed = 0) {
  let s = (upper.r * 97 + middle.r * 13 + lower.r) >>> 0;
  const rnd = () => ((s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0) / 4294967296);
  const mine = dice(seed), used = [0, 0, 0];
  // (each level's four lines in an order of one's own, so none comes twice in a row)
  const lines = used.map(() => [0, 1, 2, 3].map((i) => [mine(), i]).sort((a, b) => a[0] - b[0]).map(([, i]) => i));
  const peak = [3, 7, 11][lower.r - 1];
  const score = Array.from({ length: 12 }, (_, i) => rnd() * 1.4 - Math.abs(i + 1 - peak) * 0.13);
  const order = score.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).map(([, i]) => i);
  const out = new Array(12).fill(1);
  for (const i of order.slice(0, 4 + (upper.r % 2))) out[i] = 2;
  for (const i of order.slice(12 - 2 - (middle.r % 2))) out[i] = 0;
  return { levels: out, best: order[0] + 1, words: out.map((v) => v * 4 + lines[v][used[v]++ % 4]) }; // (words: which month line, 4 to a level)
}
