// Carol remixes for the clubs at Christmas (Yozi 2026-12-25: "all kinds of
// carol EDM remixes, exciting ones"): eight carols, a mix of its own in every
// club: big-room house in CLUB ORBIT, hard bounce in BASEMENT 808, future
// bass in HEARTBEAT. Played live by core/club-music.js like the other club
// songs (no audio files); only the season downloads them (game/clubs.js).
//
// The tunes are old and in the public domain: Jingle Bells (1857), We Wish You
// a Merry Christmas and Jolly Old Saint Nicholas (traditional), Deck the Halls
// (an old Welsh air), Joy to the World (1848), Hark! The Herald (Mendelssohn,
// 1840), Good King Wenceslas (a 13th century tune), Shchedryk (Leontovych,
// 1916: "Carol of the Bells", without its later English words). The
// arrangements are our own.
//
// The tune is the song (Yozi 12-08): it leads in every section, louder than
// what plays under it, and nothing else plays a melody.
import { CAROLS } from '../data/carols.js';
import { CLUB_GENRES, CLUB_TRACKS, sectionAt } from '../data/club-tracks.js';

const tuneOf = (id) => CAROLS.find((c) => c.id === id).tune;
// A tune in three, [note, eighths], made to dance in four: the first note of
// each bar is held a beat longer.
export function inFour(tune) {
  let at = 0;
  return tune.map(([n, d]) => { const first = at % 6 === 0; at += d; return [n, first ? d + 2 : d]; });
}
const wish = inFour(tuneOf('carol-wish').slice(2)); // (its pick-up note goes to the end of the loop)
wish.splice(-1, 1, [67, 6], [62, 2]);

const q = (...notes) => notes.map((n) => [n, 2]); // quarter notes
const bell = (a, b, c, d) => [[a, 2], [b, 1], [c, 1], [d, 4]];
const four = (x) => [...x, ...x, ...x, ...x];
const LOOK = [...q(67, 67, 67, 69), ...q(67, 67), [62, 4], ...q(64, 62, 64, 66), [67, 4], [67, 4]];
const HOST = [[72, 2], [71, 2], [72, 4], [69, 2], [71, 1], [72, 1], [74, 3], [67, 1]];

// tune: MIDI notes and eighths, eight to a bar; chords: one a bar, or two
// ("G D"). verse, drop: [first bar, bars] of the tune in those sections.
export const REMIXES = [
  { id: 'jingle', name: ['Jingle Bells', '징글벨', 'ジングルベル', '铃儿响叮当'], tune: tuneOf('carol-jingle'), verse: [0, 16], drop: [16, 16],
    chords: 'G|G|G|C|Am|D|D|G|G|G|G|C|Am|D|D|G|G|G|G|G|C|G|A|D|G|G|G|G|C|G|D|G' },
  { id: 'bells', name: ['Shchedryk (Bells Carol)', '종소리 캐럴 (셰드리크)', 'シチェドリック（鐘のキャロル）', '钟声颂歌（Shchedryk）'], verse: [0, 16], drop: [0, 16],
    tune: [...four(bell(67, 66, 67, 64)), ...four(bell(71, 69, 71, 67)), ...[0, 0].flatMap(() => [[76, 2], [76, 1], [74, 1], [72, 4], [71, 2], [71, 1], [69, 1], [67, 4]]), ...four(bell(67, 66, 67, 64))],
    chords: 'Em|G|C|Em|Em|G|G|G|Am|Em|C|Em|Em|G|C|G' },
  { id: 'joy', name: ['Joy to the World', '기쁘다 구주 오셨네', 'もろびとこぞりて', '普世欢腾'], verse: [0, 20], drop: [0, 20],
    tune: [[74, 4], [73, 3], [71, 1], [69, 6], [67, 2], [66, 4], [64, 4], [62, 6], [69, 2], [71, 6], [71, 2], [73, 6], [73, 2], [74, 6], [74, 2],
      ...q(74, 73, 71, 69), [69, 3], [67, 1], [66, 2], [74, 2], ...q(74, 73, 71, 69), [69, 3], [67, 1], [66, 2], [66, 2],
      ...q(66, 66, 66), [66, 1], [67, 1], [69, 6], [67, 1], [66, 1], ...q(64, 64, 64), [64, 1], [66, 1], [67, 6], [66, 1], [64, 1],
      [62, 2], [74, 4], [71, 2], [69, 3], [67, 1], [66, 2], [67, 2], [66, 4], [64, 4], [62, 16]],
    chords: 'D|D|D A|D|G|A|D|D|D|D|D|D|D|A|A|D G|D|D A|D|D' },
  { id: 'deck', name: ['Deck the Halls', '덱 더 홀스', 'ひいらぎかざろう', '装饰大厅'], tune: tuneOf('carol-deck'), verse: [0, 16], drop: [0, 16],
    chords: 'G|G|D|G|G|G|D|G|D|G|G|D|G|G|C|G' },
  { id: 'king', name: ['Good King Wenceslas', '선한 왕 바츨라프', 'ウェンセスラスはよい王様', '好国王温塞斯拉斯'], verse: [0, 16], drop: [0, 16],
    tune: [...LOOK, ...LOOK, ...q(74, 72, 71, 69), ...q(71, 69), [67, 4], ...q(64, 62, 64, 66), [67, 4], [67, 4], ...q(62, 62, 64, 66), ...q(67, 67), [69, 4], ...q(74, 72, 71, 69), ...q(67, 72), [67, 4]],
    chords: 'G|G D|C D|G|G|G D|C D|G|G D|G Em|C D|G|G C|Em D|G D|C G' },
  { id: 'wish', name: ['We Wish You a Merry Christmas', '위 위시 유 어 메리 크리스마스', 'おめでとうクリスマス', '我们祝你圣诞快乐'], tune: wish, verse: [0, 16], drop: [0, 16],
    chords: 'G|C|A|D|B|Em|D|G|G|D|Em|D|G|D|D|G' },
  { id: 'hark', name: ['Hark! The Herald', '천사 찬송하기를', '天には栄え', '听啊，天使高声唱'], verse: [0, 20], drop: [0, 20],
    tune: [...q(62, 67), [67, 3], [66, 1], ...q(67, 71, 71, 69), ...q(74, 74), [74, 3], [72, 1], ...q(71, 69), [71, 4],
      ...q(62, 67), [67, 3], [66, 1], ...q(67, 71, 71, 69), ...q(74, 69), [69, 3], [66, 1], ...q(66, 64), [62, 4],
      ...q(74, 74, 74, 67, 72, 71, 71, 69, 74, 74, 74, 67, 72, 71, 71, 69),
      ...q(76, 76, 76, 74), ...HOST, ...q(67, 69), [71, 4], [76, 3], [76, 1], ...q(76, 74), ...HOST, ...q(67, 69), [67, 4]],
    chords: 'G|G D|G|G|G|G D|D|A D|G|C D|G|C D|C|Am|D G|G|C|Am|D G|D G' },
  { id: 'jolly', name: ['Jolly Old Saint Nicholas', '졸리 올드 세인트 니콜라스', 'ジョリー・オールド・セント・ニコラス', '快乐的圣尼古拉斯'], verse: [0, 16], drop: [0, 16],
    tune: [0, 1].flatMap((end) => [...q(71, 71, 71, 71, 69, 69), [69, 4], ...q(67, 67, 67, 67), [71, 8], ...q(64, 64, 64, 64, 62, 62), [67, 4], ...q(69, 67, 69, 71), [end ? 67 : 69, 8]]),
    chords: 'G|D|Em|G|C|G|Am|D|G|D|Em|G|C|G|D|G' },
];

const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
// "Em" → { root: a bass note 36–47, triad: three notes round middle C }.
export function chordOf(name) {
  const pc = PC[name[0]], third = name[1] === 'm' ? 3 : 4;
  return { root: 36 + pc, triad: [0, third, 7].map((k) => { const n = 60 + pc + k; return n > 67 ? n - 12 : n; }) };
}
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

// What each club makes of them. up: the key, in half tones.
const MIXES = {
  edm: { icon: '❄️', bpm: 128, up: 0, order: [0, 2, 1, 3, 6, 4, 5, 7], tag: { en: 'Big Room Mix', ko: '빅룸 믹스', ja: 'ビッグルーム・ミックス', zh: '大房间混音' },
    name: { en: 'Carol EDM', ko: '캐럴 EDM', ja: 'キャロルEDM', zh: '圣诞颂歌 EDM' },
    desc: { en: 'Christmas carols as big-room house: builds, drops and sleigh bells.', ko: '크리스마스 캐럴을 빅룸 하우스로: 빌드업, 드롭, 썰매 방울!', ja: 'クリスマスキャロルをビッグルームに：ビルドアップ、ドロップ、そりの鈴！', zh: '圣诞颂歌变身大房间浩室：铺垫、Drop 和雪橇铃！' } },
  hiphop: { icon: '🥁', bpm: 132, up: -2, order: [1, 4, 0, 7, 3, 5, 2, 6], tag: { en: 'Bounce Mix', ko: '바운스 믹스', ja: 'バウンス・ミックス', zh: '弹跳混音' },
    name: { en: 'Carol Bounce', ko: '캐럴 바운스', ja: 'キャロル・バウンス', zh: '圣诞颂歌 Bounce' },
    desc: { en: 'Christmas carols with a hard, bouncing bass.', ko: '크리스마스 캐럴을 묵직하게 튀는 베이스로!', ja: 'クリスマスキャロルを重く跳ねるベースで！', zh: '圣诞颂歌配上沉重弹跳的低音！' } },
  kpop: { icon: '🍭', bpm: 126, up: 1, order: [5, 3, 0, 6, 1, 7, 2, 4], tag: { en: 'Candy Mix', ko: '캔디 믹스', ja: 'キャンディ・ミックス', zh: '糖果混音' },
    name: { en: 'Carol Future Bass', ko: '캐럴 퓨처베이스', ja: 'キャロル・フューチャーベース', zh: '圣诞颂歌 Future Bass' },
    desc: { en: 'Christmas carols in sweet, swelling future-bass chords.', ko: '크리스마스 캐럴을 달콤하게 부푸는 퓨처베이스로!', ja: 'クリスマスキャロルを甘く膨らむフューチャーベースで！', zh: '圣诞颂歌化作甜美起伏的 Future Bass！' } },
};
const SWELLS = [0, 3, 6, 10, 12]; // the future-bass chords' rhythm

/** The list a club plays in the season ('xmas-edm' …), by its own genre. */
export const xmasGenre = (genre) => 'xmas-' + genre;
for (const [genre, mix] of Object.entries(MIXES)) {
  const key = xmasGenre(genre);
  CLUB_GENRES[key] = { icon: mix.icon, name: mix.name, desc: mix.desc };
  CLUB_TRACKS[key] = mix.order.map((i) => {
    const song = REMIXES[i], name = {};
    ['en', 'ko', 'ja', 'zh'].forEach((l, k) => { name[l] = `${song.name[k]} (${mix.tag[l]})`; });
    const notes = new Map(); // sixteenth → [note, sixteenths]
    let at = 0;
    for (const [n, d] of song.tune) { if (n) notes.set(at, [n + mix.up, d * 2]); at += d * 2; }
    return {
      id: `${key}-${song.id}`, name, bpm: mix.bpm, mix: genre, song, notes, bars: at / 16, chords: song.chords.split('|').map((b) => b.split(' ').map(chordOf)), up: mix.up,
      form: [['intro', 8], ['verse', song.verse[1]], ['build', 8], ['drop', song.drop[1]], ['break', 8], ['build', 4], ['drop', song.drop[1]], ['outro', 4]],
      play: playCarol,
    };
  });
}

/** Where a section is in the tune: the bar of the tune it plays. */
export function tuneBar(track, sec) {
  const { verse, drop } = track.song;
  if (sec.name === 'verse') return verse[0] + sec.bar;
  if (sec.name === 'drop' || sec.name === 'break') return drop[0] + sec.bar;
  if (sec.name === 'outro') return drop[0] + drop[1] - sec.bars + sec.bar; // its last line
  if (sec.name === 'build' && sec.bars === 4) return drop[0] + 8 + sec.bar; // on from the break
  return verse[0] + sec.bar; // intro, build: its first lines
}

// One sixteenth of a remix, by the club's player m (core/club-music.js).
// m.part: 'tune' or 'rest' plays only that (tools that measure the two).
function playCarol(m, s, t) {
  const tr = m.track, d = m.stepDur, e = s % 16, sec = sectionAt(m.genre, Math.floor(s / 16), tr), n = sec.name;
  const p = (sec.bar * 16 + e) / (sec.bars * 16), at = tuneBar(tr, sec);
  const two = tr.chords[at], ch = two[two.length > 1 && e >= 8 ? 1 : 0];
  const root = ch.root + tr.up, triad = ch.triad.map((k) => k + tr.up), onChord = e === 0 || (two.length > 1 && e === 8), held = 16 / two.length;
  const last = sec.bar === sec.bars - 1, drop = n === 'drop', gap = n === 'build' && last && e >= 12; // (the breath before the drop)

  if (m.part !== 'rest') {
    const note = tr.notes.get(at * 16 + e);
    if (note && !gap) {
      const [k, long] = note, f = hz(k + 12), len = Math.min(long, 8) * d;
      if (drop) {
        if (tr.mix === 'kpop') { m._supersaw([f], t, len * 1.05, 0.1, 5200); m._chop(f, t, Math.min(len, d * 3), 0.07, (at + e) % 2); m._bell(f * 2, t, len, 0.05); }
        else if (tr.mix === 'hiphop') { m._supersaw([f], t, len * 0.95, 0.115, 6000); m._pluck(f, t, Math.max(len, d * 3), 0.09, 4200); }
        else { m._supersaw([f], t, len, 0.15, 6400); m._bell(f * 2, t, len * 1.2, 0.06); }
      } else if (n === 'build') { m._pluck(f, t, Math.max(len, d * 3), 0.12, 1600 + p * 3400); if (p > 0.5) m._supersaw([f], t, len, 0.05 * p, 1500 + p * 3500); }
      else if (n === 'verse') { m._pluck(f, t, Math.max(len, d * 3), 0.13, 3200); m._bell(f, t, Math.max(len, d * 4), 0.09); }
      else { m._bell(f, t, Math.max(len, d * 5), n === 'break' ? 0.15 : 0.13); m._bell(f * 2, t, Math.max(len, d * 4), 0.04); }
    }
    if (m.part === 'tune') return;
  }

  if (e === 0 && sec.bar === 0 && drop) m._crash(t);
  if (gap) { if (e === 14 && tr.mix === 'kpop') m._hey(t); return; }
  // Sleigh bells all through, softer when it is quiet.
  if (e % 2 === 0) m._sleigh(t, (e % 4 === 0 ? 1 : 0.55) * (drop ? 0.09 : 0.06));
  // Drums.
  const beat = e % 4 === 0, steady = drop || n === 'outro' || (n === 'verse' && sec.bar >= sec.bars / 2) || (n === 'intro' && sec.bar >= 4) || (n === 'build' && p < 0.5);
  if (beat && steady) m._kick(t, drop ? 1 : 0.8, drop && tr.mix === 'hiphop');
  if ((drop || n === 'verse') && (e === 4 || e === 12)) m._clap(t, drop ? 0.9 : 0.5);
  if ((drop || (n === 'verse' && steady)) && e % 4 === 2) m._hat(t, drop ? 0.08 : 0.05, true);
  if (drop && tr.mix === 'hiphop' && last && e >= 8) m._snare(t, 0.2 + (e - 8) * 0.05);
  if (n === 'build') {
    const every = p < 0.5 ? 4 : p < 0.75 ? 2 : 1;
    if (e % every === 0) m._snare(t, 0.2 + p * 0.55);
    if (e === 0 && sec.bar === 0) m._riser(t, sec.bars * 16 * d);
  }
  // Under the tune: bass and chords, an octave or more below it.
  if (drop) {
    if (tr.mix === 'kpop') {
      if (e === 0 || e === 8) m._bassSaw(hz(root), t, d * 5, 0.2, 380);
      if (SWELLS.includes(e)) m._supersaw(triad.map(hz), t, d * 2.4, 0.034, 1900, true);
    } else if (tr.mix === 'hiphop') {
      if (e % 4 === 2) m._bassSaw(hz(root), t, d * 1.7, 0.3, 900);
      if (e % 4 === 3 && at % 2) m._bassSaw(hz(root + 12), t, d * 0.9, 0.14, 900);
      if (onChord) m._pad(triad.map(hz), t, d * held, 0.03);
    } else {
      if (e % 4 !== 0) m._bassSaw(hz(root), t, d * 0.9, 0.2);
      if (e % 4 === 2) m._supersaw(triad.map(hz), t, d * 1.6, 0.028, 1800);
    }
  } else {
    if (steady && n !== 'build' && e % 4 === 2) m._bassSaw(hz(root), t, d * 1.6, 0.17);
    if (onChord) m._pad(triad.map(hz), t, d * held, n === 'break' ? 0.05 : 0.032);
  }
}
