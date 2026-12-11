// Umbrellas you can carry (game/umbrella.js): the convenience stores' plain
// blue one, and the patterned ones (Yozi 2026-12-11: a rainbow, black with
// white dots). net: the number other players get (players' `um`), never
// reused. The looks are drawn in core/held.js UMBRELLA_STYLES.
export const UMBRELLAS = {
  blue: { net: 1, emoji: '☂️', name: { en: 'Umbrella', ko: '우산', ja: '傘', zh: '雨伞' } },
  rainbow: { net: 2, emoji: '🌈', name: { en: 'Rainbow umbrella', ko: '무지개 우산', ja: '虹色の傘', zh: '彩虹伞' } },
  dots: { net: 3, emoji: '⚫', name: { en: 'Polka-dot umbrella', ko: '땡땡이 우산', ja: '水玉の傘', zh: '波点伞' } },
};
export const umbrellaId = (id) => (Object.hasOwn(UMBRELLAS, id) ? id : 'blue');
export const umbrellaByNet = (n) => Object.keys(UMBRELLAS).find((id) => UMBRELLAS[id].net === n) || null;
