// 사주 (saju, the four pillars): a birthday and hour as eight characters, two
// each for the year, month, day and hour.
//   year  : changes at 입춘 (the sun at 315°), not at New Year;
//   month : changes at the twelve 절기 (every 30° of the sun from there), its
//           stem by the year's (甲己 years begin with 丙寅);
//   day   : the running 60-day count;
//   hour  : twelve double hours, their stem by the day's (甲己 days begin with
//           甲子). As in Korea they change at half past (23:30, 01:30 …), as
//           the clock runs about half an hour ahead of the sun there, and from
//           23:30 it is already the next day (정자시).
// The clock is taken as Korea's when a birthday falls on the very day a 절기
// begins. Checked against another almanac: tests/saju.test.mjs.
const DAY = 864e5, mod = (a, b) => ((a % b) + b) % b;

// The sun's place in the sky (apparent, degrees, good to about 0.01°: a
// quarter of an hour). Meeus, Astronomical Algorithms, chapter 25.
export function sunLongitude(ms) {
  const T = (ms / DAY + 2440587.5 + 69 / 86400 - 2451545) / 36525, r = Math.PI / 180;
  const L = 280.46646 + 36000.76983 * T + 0.0003032 * T * T, M = (357.52911 + 35999.05029 * T - 0.0001537 * T * T) * r;
  const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M) + (0.019993 - 0.000101 * T) * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M);
  return mod(L + C - 0.00569 - 0.00478 * Math.sin((125.04 - 1934.136 * T) * r), 360);
}

const cycle = (stem, branch) => mod(6 * stem - 5 * branch, 60);
/** { y, m, d } of our calendar, hour: 0 (子, from 00:00) … 11 (亥), 12 (子 from
 *  23:30 to midnight) or null when not known.
 *  → { year, month, day, hour } as numbers in the 60 cycle (0 = 甲子). */
export function fourPillars({ y, m, d }, hour = null) {
  const at = Date.UTC(y, m - 1, d) + (hour == null ? 12 : hour === 12 ? 23.75 : hour === 0 ? 0.75 : hour * 2 + 0.5) * 36e5 - 9 * 36e5;
  const sun = sunLongitude(at), k = Math.floor(mod(sun - 315, 360) / 30); // 0: the 寅 month
  const yy = m <= 2 && k >= 10 ? y - 1 : y; // (before 입춘: still last year)
  const year = mod(yy - 4, 60);
  const month = cycle(mod((year % 5) * 2 + 2 + k, 10), mod(k + 2, 12));
  const day = mod(Date.UTC(y, m - 1, d) / DAY + 17 + (hour === 12 ? 1 : 0), 60);
  const branch = hour == null ? null : hour % 12;
  return { year, month, day, hour: branch == null ? null : cycle(mod((day % 5) * 2 + branch, 10), branch) };
}

export const STEMS = '甲乙丙丁戊己庚辛壬癸', BRANCHES = '子丑寅卯辰巳午未申酉戌亥';
export const STEMS_KO = '갑을병정무기경신임계', BRANCHES_KO = '자축인묘진사오미신유술해';
export const stemOf = (c) => c % 10, branchOf = (c) => c % 12;
// Elements: 0 wood, 1 fire, 2 earth, 3 metal, 4 water.
export const stemElement = (s) => s >> 1;
export const branchElement = (b) => [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4][b];

// How another element stands to your own (the day's stem): 0 the same
// (비겁, company), 1 what you feed (식상, expression), 2 what you rule (재성,
// wealth), 3 what rules you (관성, duty), 4 what feeds you (인성, support).
export const relation = (mine, other) => mod(other - mine, 5);

/** The reading: what to say, as indexes into the words (i18n/saju). */
export function readSaju(pillars, year) {
  const list = [pillars.year, pillars.month, pillars.day, pillars.hour];
  const me = stemOf(pillars.day), mine = stemElement(me), count = [0, 0, 0, 0, 0];
  for (const c of list) if (c != null) { count[stemElement(stemOf(c))]++; count[branchElement(branchOf(c))]++; }
  // The strongest and the weakest; on a tie the month's element, the season you
  // were born in, counts as stronger.
  const season = branchElement(branchOf(pillars.month)), weight = count.map((n, i) => n * 10 + (i === season ? 3 : 0) - i * 0.1);
  const most = weight.indexOf(Math.max(...weight)), least = weight.indexOf(Math.min(...weight));
  // Four times of life: childhood by the year's stem, youth by the month's, the
  // middle years by the day's branch, later years by the hour's stem.
  const life = [stemElement(stemOf(pillars.year)), stemElement(stemOf(pillars.month)), branchElement(branchOf(pillars.day)), pillars.hour == null ? null : stemElement(stemOf(pillars.hour))].map((e) => (e == null ? null : relation(mine, e)));
  // How much there is of each relation, yourself left out: 0 none, 1 some, 2 plenty (three letters or more).
  const near = count.map((_, r) => count[(mine + r) % 5] - (r === 0 ? 1 : 0)), areas = near.map((n) => (n === 0 ? 0 : n < 3 ? 1 : 2));
  // Strong or gentle (신강·신약): how much of the rest is like you or feeds you, the month's branch counted twice.
  const own = [0, 4].includes(relation(mine, season)) ? 1 : 0, share = (near[0] + near[4] + own) / (near.reduce((a, b) => a + b) + 1);
  const strength = share < 0.36 ? 0 : share <= 0.56 ? 1 : 2, day = branchOf(pillars.day), turn = mod(year - 4, 60);
  return {
    me, count, most, least, life, areas, strength, animal: day, love: life[2], stars: specialStars(pillars),
    year: relation(mine, stemElement(stemOf(turn))), harmony: branchBond(day, branchOf(turn)), months: monthLuck(pillars.day, strength, year),
  };
}

/** Two branches: 0 they clash (충), 2 they get on (육합 or 삼합), 1 neither. */
export function branchBond(a, b) {
  if (mod(a - b, 12) === 6) return 0;
  return a !== b && ((a + b) % 12 === 1 || (a - b) % 4 === 0) ? 2 : 1;
}

// The special stars (신살) somebody has, of: 0 도화, 1 역마, 2 천을귀인, 3 화개.
// Three of them go by the day's and the year's branch, looked for in the other
// pillars; the noble helper goes by the day's stem.
const NOBLE = [[1, 7], [0, 8], [11, 9], [11, 9], [1, 7], [0, 8], [1, 7], [2, 6], [3, 5], [3, 5]];
export function specialStars(pillars) {
  const at = ['year', 'month', 'day', 'hour'].filter((k) => pillars[k] != null).map((k) => [k, branchOf(pillars[k])]);
  const from = (table) => ['day', 'year'].some((k) => at.some(([o, b]) => o !== k && b === table[branchOf(pillars[k]) % 4]));
  const has = [from([9, 6, 3, 0]), from([2, 11, 8, 5]), at.some(([, b]) => NOBLE[stemOf(pillars.day)].includes(b)), from([4, 1, 10, 7])];
  return has.flatMap((v, i) => (v ? [i] : []));
}

/** The twelve months of a year from 입춘 (February … next January), for a day
 *  pillar: { rel: how the month's stem stands to you, luck: 1 … 5 }. A gentle
 *  chart likes company and support, a strong one work to do. */
export function monthLuck(day, strength, year) {
  const mine = stemElement(stemOf(day)), good = [[0, 4], [0, 1, 2, 4], [1, 2, 3]][strength];
  return Array.from({ length: 12 }, (_, k) => {
    const stem = mod((mod(year - 4, 10) % 5) * 2 + 2 + k, 10), branch = mod(k + 2, 12), rel = relation(mine, stemElement(stem));
    const luck = 2 + (good.includes(rel) ? 1 : 0) + (good.includes(relation(mine, branchElement(branch))) ? 1 : 0) + branchBond(branchOf(day), branch) - 1;
    return { rel, luck: Math.max(1, Math.min(5, luck)) };
  });
}
