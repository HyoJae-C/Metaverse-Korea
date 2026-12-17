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
// The hopae (name tag) on the profile card changes with the post (Yozi
// 2026-12-17: "호패마다 디자인 다르면 좋겠네"): 0 plain wood (나그네), 1 boxwood
// (유생), 2~4 black horn with a green, blue or red cord (9~7품, 6~종3품, 정3품),
// 5 ivory (2~1품), 6 ivory with a gold rim (영의정). Looks: style.css .hopae.hp-N.
export const hopaeOf = (lv) => (lv >= 200 ? 6 : lv >= 160 ? 5 : lv >= 150 ? 4 : lv >= 80 ? 3 : lv >= 20 ? 2 : lv >= 10 ? 1 : 0);
// How big the name is written down the hopae so any name (up to 16 letters)
// fits its 84 px: one column up to four Hangul, two columns past that. Latin
// letters are narrower.
export function hopaeFont(name) {
  const w = [...String(name)].reduce((n, c) => n + (c.codePointAt(0) < 0x2e80 ? 0.6 : 1.05), 0) || 1;
  return Math.max(8, Math.min(22, Math.floor(84 / (w <= 4.2 ? w : w / 2 + 1.05))));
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
