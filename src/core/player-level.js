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
// 아냐?" and his own 21 drawings, "레벨은 아니고 단계로"). Step 1 is 나그네
// (Lv 1), step 2 유생 (Lv 10), step 3 Lv 20 … step 21 영의정 (Lv 200).
// Pictures: public/assets/hopae/01…21.webp (seven colours, three plates each,
// every plate with its own mark on the right). `dark` plates take light letters.
export const HOPAE_STEPS = 21;
// Where the writing goes on each plate, in % of the picture from its left,
// right, top and bottom: inside the inner frame, left of the mark, and on
// the plate itself (the picture's lower part is shadow). Measured from the
// pictures, so the name sits in the middle of what is seen (Yozi
// 2026-12-19: "글자가 정중앙도 아니고").
const HOPAE_BOX = [[18, 17, 9, 22], [19, 18, 7, 19], [16, 18, 8, 19], [18, 17, 6, 19], [20, 18, 6, 19], [16, 21, 3, 17], [18, 18, 10, 11],
  [18, 18, 10, 11], [16, 17, 10, 11], [18, 19, 2, 18], [18, 18, 2, 18], [16, 20, 2, 17], [18, 18, 5, 18], [18, 20, 6, 18], [15, 20, 6, 18],
  [16, 18, 3, 19], [16, 21, 3, 17], [15, 26, 3, 17], [16, 24, 3, 16], [17, 24, 2, 14], [16, 23, 0, 15]];
export const hopaeOf = (lv) => {
  const step = Math.max(1, Math.min(HOPAE_STEPS, lv >= 10 ? Math.floor(lv / 10) + 1 : 1));
  const row = Math.ceil(step / 3);
  const [l, r, t, b] = HOPAE_BOX[step - 1];
  return { step, src: '/assets/hopae/' + String(step).padStart(2, '0') + '.webp', dark: row === 2 || (row >= 4 && row <= 6), l, r, t, b, inset: `${t}% ${r}% ${b}% ${l}%` };
};
// How big the name is written on the plate (share of the plate's width, in
// cqw) so any name up to 16 letters fits beside the mark; Latin letters are narrower.
export function hopaeFont(name) {
  const w = [...String(name)].reduce((n, c) => n + (c.codePointAt(0) < 0x2e80 ? 0.62 : 1.05), 0) || 1;
  return Math.max(3.2, Math.min(7, Math.floor((56 / w) * 10) / 10));
}
export const bandOf = (lv) => BANDS.reduce((b, x) => (lv >= x.lv ? x : b), BANDS[0]);

// The title of each level: a Joseon government post, one step every ten
// levels, the king left out (Yozi 2026-12-17: "레벨에 따라서 임금을 제외하고
// 이걸 부여하는 건 어때?"). Lv 1 and 10 are before any post (나그네, 유생);
// Lv 20 the lowest rank (종9품 참봉) up to 정1품 영의정 at Lv 200. Each rank
// shows a typical post of it (the same post could sit at another rank in
// another office or age); checked against the Encyclopedia of Korean Culture.
// Words: i18n 'level.rank.<id>'.
export const LEVEL_TITLES = [
  'wanderer', 'scholar', 'chambong', 'bubongsa', 'bongsa', 'jeojak', 'jikjang', 'baksa', 'hyeongam', 'jwarang', 'hyeollyeong',
  'jeongnang', 'gunsu', 'sain', 'dohobusa', 'chamui', 'champan', 'panseo', 'jwachanseong', 'uuijeong', 'yeonguijeong',
].map((id, i) => ({ lv: i ? i * 10 : 1, id }));
export const titleOf = (lv) => LEVEL_TITLES.reduce((b, x) => (lv >= x.lv ? x : b), LEVEL_TITLES[0]);
export const nextTitle = (lv) => LEVEL_TITLES.find((x) => x.lv > lv) || null;
