// The traveler level (여행자 레벨, supabase/150_player_level.sql): rules only,
// no DOM, unit-tested. The server keeps the XP (xp_log, one line a finished
// action) and says my level (my_level()); these are the same numbers, for
// showing them.
//
// Points from level L to L + 1: 20 + 4 x L^1.6 rounded to tens below level
// 60, then that of 60 plus 45 a level. About Lv 8 in the first 45 minutes of
// play, Lv 17 in four hours, Lv 36 in thirty, Lv 200 (the top) after 1,500.

export const TOP_LEVEL = 200;

export function xpNeed(l) {
  const base = (n) => Math.max(10, Math.round((20 + 4 * n ** 1.6) / 10) * 10);
  return l < 60 ? base(l) : base(60) + 45 * (l - 60);
}

// LEVEL_XP[lv] = total XP to reach that level (LEVEL_XP[1] = 0).
export const LEVEL_XP = (() => {
  const a = [0, 0];
  for (let l = 1; l < TOP_LEVEL; l++) a.push(a[l] + xpNeed(l));
  return a;
})();

// { lv, xp, into (points into this level), need (to the next; 0 at the top) }
export function levelOf(xp) {
  const x = Math.max(0, Math.floor(Number(xp) || 0));
  let lv = 1;
  while (lv < TOP_LEVEL && LEVEL_XP[lv + 1] <= x) lv++;
  return { lv, xp: x, into: x - LEVEL_XP[lv], need: lv < TOP_LEVEL ? LEVEL_XP[lv + 1] - LEVEL_XP[lv] : 0 };
}

// The server's answer, checked: null when it isn't one.
export function readLevel(d) {
  if (!d || typeof d !== 'object') return null;
  const lv = Math.floor(Number(d.lv));
  if (!(lv >= 1 && lv <= 1000)) return null;
  const n = (v) => Math.max(0, Math.floor(Number(v) || 0));
  return { lv, xp: n(d.xp), into: n(d.into), need: n(d.need) };
}

// The badge's colour band: changes at the title levels.
export const BANDS = [
  { lv: 1, c: '#ffffff', ink: '#3a3a3a' },
  { lv: 10, c: '#7bd88f', ink: '#12391d' },
  { lv: 30, c: '#6fb6ff', ink: '#0e2e52' },
  { lv: 50, c: '#b18cff', ink: '#2c1557' },
  { lv: 80, c: '#ffa94d', ink: '#4a2400' },
  { lv: 120, c: '#ff6b6b', ink: '#4d0b0b' },
  { lv: 160, c: 'linear-gradient(90deg,#ff6b6b,#ffd43b,#69db7c,#4dabf7,#b197fc)', ink: '#222' },
  { lv: 200, c: 'linear-gradient(135deg,#fff3bf,#fcc419,#f08c00)', ink: '#3d2600' },
];
// The hopae (name plate) on the profile card: one picture per post, 21 in all
// (Yozi 2026-12-17: "호패마다 디자인 다르면 좋겠네", then "패 모양이 적은 거
// 아냐?" and Yozi's own 21 drawings, "레벨은 아니고 단계로"). Step 1 is 나그네
// (Lv 1), step 2 유생 (Lv 10), step 3 Lv 20 … step 21 영의정 (Lv 200).
// Pictures: public/assets/hopae/01…21.webp, 372×96 (Yozi's cleaner set of
// 2026-12-20, the sample writing on them taken off): seven colours, three
// plates each, every plate with its own mark on the right. `dark` plates take light letters.
export const HOPAE_STEPS = 21;
// ?v=2: the service worker keeps anything under /assets/ for good (public/sw.js
// cacheFirst), so phones that saw the first set kept showing it, cut by the
// new set's sizes (Yozi 2026-12-20: "된 사람도 있고 아닌 사람도 있고"). Raise
// the number whenever the pictures change.
// Where the writing goes on each plate, in % of the picture from its left,
// right, top and bottom: inside the inner frame, left of the mark, and on
// the plate itself (the picture's lower part is shadow). Measured from the
// pictures, so the name sits in the middle of what is seen (Yozi
// 2026-12-19: "글자가 정중앙도 아니고").
const HOPAE_BOX = [[17, 19, 12, 23], [17, 22, 10, 25], [16, 19, 10, 25], [18, 19, 9, 22], [16, 22, 10, 21], [17, 21, 10, 21], [17, 21, 9, 17],
  [17, 21, 8, 18], [16, 18, 9, 16], [18, 20, 9, 19], [17, 21, 10, 18], [16, 21, 11, 17], [19, 20, 11, 20], [18, 22, 11, 20], [16, 21, 10, 20],
  [17, 18, 11, 19], [17, 22, 10, 19], [16, 26, 12, 16], [18, 24, 7, 18], [17, 25, 8, 17], [16, 24, 9, 15]];
export const hopaeOf = (lv) => {
  const step = Math.max(1, Math.min(HOPAE_STEPS, lv >= 10 ? Math.floor(lv / 10) + 1 : 1));
  const row = Math.ceil(step / 3);
  const [l, r, t, b] = HOPAE_BOX[step - 1];
  return { step, src: '/assets/hopae/' + String(step).padStart(2, '0') + '.webp?v=2', dark: row === 2 || (row >= 4 && row <= 6), l, r, t, b, inset: `${t}% ${r}% ${b}% ${l}%` };
};
// How big the name is written on the plate (share of the plate's width, in
// cqw) so any name up to 16 letters fits beside the mark; Latin letters are narrower.
export function hopaeFont(name) {
  const w = [...String(name)].reduce((n, c) => n + (c.codePointAt(0) < 0x2e80 ? 0.62 : 1.05), 0) || 1;
  return Math.max(3.2, Math.min(7, Math.floor((56 / w) * 10) / 10));
}
export const bandOf = (lv) => BANDS.reduce((b, x) => (lv >= x.lv ? x : b), BANDS[0]);

// The title of each level: a material and its step, Ⅰ Ⅱ Ⅲ, one every ten
// levels and so one for each hopae picture (Yozi 2026-12-24: the Joseon posts
// were strange even to Koreans; "보석등급으로", then the table: 동 Ⅰ at Lv 1,
// Ⅱ 10, Ⅲ 20, 은 Ⅰ 30 … 홍금강석 Ⅲ 200). Words: i18n 'level.rank.<id>'.
export const MARKS = ['bronze', 'silver', 'gold', 'platinum', 'jade', 'diamond', 'reddiamond'];
export const LEVEL_TITLES = MARKS.flatMap((m) => [1, 2, 3].map((n) => m + n))
  .map((id, i) => ({ lv: i ? i * 10 : 1, id }));
// The material's mark (0 bronze … 6 red diamond) in front of the name on
// name tags (Yozi: "이걸로 닉네임 앞에 로고 달아줘"), drawn from one picture
// of seven, public/assets/level-marks.webp (Yozi's drawings, 64 px each).
export const markOf = (lv) => Math.floor((LEVEL_TITLES.indexOf(titleOf(lv))) / 3);
export const MARKS_SRC = '/assets/level-marks.webp?v=1';
export const OPERATOR_TITLE = 'eosa';
export const titleOf = (lv) => LEVEL_TITLES.reduce((b, x) => (lv >= x.lv ? x : b), LEVEL_TITLES[0]);
export const nextTitle = (lv) => LEVEL_TITLES.find((x) => x.lv > lv) || null;
