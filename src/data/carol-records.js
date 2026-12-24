// The Christmas carol season and its records (Yozi 2026-12-07). Small on
// purpose: the street and the shop need only this; the songs themselves
// (data/carols.js) load in the season.
//
// - Until the end of 30 December (Seoul time), with Pop-up C, the street
//   music plays the carols in turn instead of the lo-fi (game/carol-season.js).
// - Pan Records in Seongsu sells one record per carol, ₩10,000, limited-time
//   like the other Christmas goods: gone 7 days after buying ("크리스마스용은
//   기간으로 팔아야 해"). On a record player at home (the record player
//   cabinet or the jukebox) it plays there, for visitors too (game/carol-music.js).

export const CAROL_UNTIL = Date.parse('2026-12-31T00:00:00+09:00');
export const inCarolSeason = (now = Date.now()) => now < CAROL_UNTIL;
// On the street the carols join the everyday songs' shuffle (game/street-music.js)
// until the end of 26 December, then leave it (Yozi 2026-12-24). The records
// still sell and play at home until CAROL_UNTIL.
export const STREET_CAROLS_UNTIL = Date.parse('2026-12-27T00:00:00+09:00');
export const carolsOnStreet = (now = Date.now()) => now < STREET_CAROLS_UNTIL;
export const RECORD_PRICE = 10000;
export const RECORD_SECS = 7 * 24 * 3600;
// Home pieces that play a record (core/furniture-shop.js).
export const RECORD_PLAYERS = ['f-record', 'f-jukebox'];

// [item id, song (data/carols.js), name]
export const CAROL_RECORDS = [
  ['lp-carol-jingle', 'carol-jingle', { en: 'LP · Jingle Bells', ko: 'LP · 징글벨', ja: 'LP · ジングルベル', zh: '黑胶 · 铃儿响叮当' }],
  ['lp-carol-wish', 'carol-wish', { en: 'LP · We Wish You a Merry Christmas', ko: 'LP · 위 위시 유 어 메리 크리스마스', ja: 'LP · おめでとうクリスマス', zh: '黑胶 · 我们祝你圣诞快乐' }],
  ['lp-carol-deck', 'carol-deck', { en: 'LP · Deck the Halls', ko: 'LP · 덱 더 홀스', ja: 'LP · ひいらぎかざろう', zh: '黑胶 · 装饰大厅' }],
  ['lp-carol-silent', 'carol-silent', { en: 'LP · Silent Night', ko: 'LP · 고요한 밤 거룩한 밤', ja: 'LP · きよしこの夜', zh: '黑胶 · 平安夜' }],
];
export const recordSong = (id) => CAROL_RECORDS.find(([item]) => item === id)?.[1] || null;
