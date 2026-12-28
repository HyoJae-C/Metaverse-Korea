// The songs of Star Coin Noraebang (game/noraebang.js). `lines`: the words as they show, each syllable with its
// note: [syllable, how it is read, start, length, MIDI pitch]. Times are in
// beats for the songs the game plays itself (core/noraebang-sound.js), and in seconds for the
// recorded one.
//
// Arirang (a folk song) and Jingle Bells (1857) belong to nobody, and their
// backing is our own. "Light It Up" is Yozi's.
const seq = (start, items) => { let b = start; return items.map(([w, r, d, m]) => { const o = [w, r, b, d * 0.94, m]; b += d; return o; }); };
// (an empty syllable: the one before it moves on to another pitch)
const [SOL, LA, DO, RE, MI, SOL2] = [62, 64, 67, 69, 71, 74]; // Arirang's five notes, in G

export const SONGS = [
  {
    id: 'fire', name: { ko: '불을 켜 (후렴)', en: 'Light It Up (chorus)' }, by: 'MOREIZ', hue: 325, bpm: 129, file: 'assets/noraebang/fire.mp3', voice: 'assets/noraebang/fire-voice.mp3', quietTo: 3.9, end: 23.2,
    lines: [
      [['불', 'bul', 4.24, 0.27, 64], ['을 ', 'eul', 4.55, 0.3, 66], ['켜, ', 'kyeo', 4.94, 0.2, 66], ['불', 'bul', 5.14, 0.15, 64], ['을 ', 'eul', 5.31, 0.2, 66], ['켜, ', 'kyeo', 5.58, 0.3, 66], ['이 ', 'i', 6.05, 0.13, 64], ['도', 'do', 6.2, 0.2, 66], ['시', 'si', 6.43, 0.13, 68], ['가 ', 'ga', 6.58, 0.21, 69], ['깨', 'kkae', 6.8, 0.36, 67], ['어', 'eo', 7.21, 0.25, 64], ['나', 'na', 7.48, 0.3, 66]],
      [['우', 'u', 7.9, 0.16, 64], ['리', 'ri', 8.08, 0.18, 66], ['의 ', 'ui', 8.27, 0.33, 69], ['이', 'i', 8.7, 0.15, 68], ['름', 'reum', 8.87, 0.18, 69], ['으', 'eu', 9.06, 0.24, 71], ['로 ', 'ro', 9.35, 0.22, 67], ['다', 'da', 9.64, 0.28, 65], ['시 ', 'si', 10.05, 0.3, 67], ['타', 'ta', 10.38, 0.2, 68], ['올', 'ol', 10.62, 0.31, 66], ['라', 'ra', 10.95, 0.35, 68]],
      [['Hey! ', 'hey', 11.35, 0.25, 69], ['불', 'bul', 11.66, 0.27, 64], ['을 ', 'eul', 12.02, 0.15, 66], ['켜, ', 'kyeo', 12.3, 0.24, 66], ['불', 'bul', 12.57, 0.15, 64], ['을 ', 'eul', 12.76, 0.12, 66], ['켜, ', 'kyeo', 12.92, 0.33, 66], ['숨 ', 'sum', 13.5, 0.16, 64], ['막', 'mak', 13.68, 0.12, 66], ['히', 'hi', 13.83, 0.16, 68], ['게 ', 'ge', 14.02, 0.2, 69], ['빛', 'bit', 14.23, 0.2, 68], ['나', 'na', 14.58, 0.4, 67]],
      [['어', 'eo', 15.11, 0.15, 64], ['디', 'di', 15.3, 0.25, 65], ['든 ', 'deun', 15.6, 0.17, 61], ['상', 'sang', 15.83, 0.2, 62], ['관', 'gwan', 16.18, 0.16, 62], ['없', 'eop', 16.42, 0.21, 68], ['어, ', 'seo', 16.64, 0.32, 69], ['네', 'ne', 17.0, 0.2, 65], ['가 ', 'ga', 17.23, 0.17, 61], ['있', 'it', 17.41, 0.24, 59], ['는 ', 'neun', 17.67, 0.3, 58], ['곳', 'got', 18.78, 0.26, 61], ['이 ', 'i', 19.19, 0.35, 64], ['무', 'mu', 19.59, 0.19, 66], ['대', 'dae', 20.0, 0.2, 66], ['야', 'ya', 20.81, 0.53, 66]],
    ],
  },
  {
    id: 'arirang', name: { ko: '아리랑', en: 'Arirang' }, by: '한국 민요 · Korean folk song', hue: 25, bpm: 92, beats: 3,
    // (two bars of band, then the four lines; the last chord rings)
    chords: ['G', 'D', 'G', 'G', 'G', 'D', 'G', 'C', 'C', 'G', 'G', 'G', 'G', 'D', 'G', 'C', 'C', 'G'].map((c, i) => [i * 3, c]), len: 54,
    lines: [
      seq(6, [['아', 'a', 1.5, SOL], ['리', 'ri', 0.5, LA], ['랑 ', 'rang', 0.5, SOL], ['', '', 0.5, LA], ['아', 'a', 1.5, DO], ['리', 'ri', 0.5, RE], ['랑 ', 'rang', 0.5, DO], ['', '', 0.5, RE], ['아', 'a', 1, MI], ['라', 'ra', 1, RE], ['리', 'ri', 0.5, DO], ['', '', 0.5, LA], ['요', 'yo', 3, SOL]]),
      seq(18, [['아', 'a', 1.5, DO], ['리', 'ri', 0.5, RE], ['랑 ', 'rang', 1, DO], ['고', 'go', 0.5, MI], ['', '', 0.5, RE], ['개', 'gae', 0.5, DO], ['', '', 0.5, LA], ['로 ', 'ro', 0.5, SOL], ['', '', 0.5, LA], ['넘', 'neom', 1.5, DO], ['어', 'eo', 0.5, RE], ['간', 'gan', 1, DO], ['다', 'da', 3, DO]]),
      seq(30, [['나', 'na', 2, SOL2], ['를 ', 'reul', 1, SOL2], ['버', 'beo', 1, SOL2], ['리', 'ri', 1, MI], ['고 ', 'go', 1, RE], ['가', 'ga', 1, MI], ['시', 'si', 1, RE], ['는 ', 'neun', 0.5, DO], ['', '', 0.5, LA], ['님', 'nim', 1.5, SOL], ['은', 'eun', 1.5, LA]]),
      seq(42, [['십', 'sim', 1.5, DO], ['리', 'ni', 0.5, RE], ['도 ', 'do', 1, DO], ['못', 'mot', 0.5, MI], ['', '', 0.5, RE], ['가', 'ga', 0.5, DO], ['', '', 0.5, LA], ['서 ', 'seo', 0.5, SOL], ['', '', 0.5, LA], ['발', 'bal', 1.5, DO], ['병', 'byeong', 0.5, RE], ['난', 'nan', 1, DO], ['다', 'da', 2.6, DO]]),
    ],
  },
  {
    id: 'bells', name: { en: 'Jingle Bells' }, by: 'J. Pierpont, 1857', hue: 150, bpm: 126, beats: 4,
    chords: [[0, 'C'], [4, 'G'], [8, 'C'], [12, 'C'], [16, 'C'], [20, 'C'], [24, 'F'], [28, 'C'], [32, 'D'], [36, 'G'], [40, 'C'], [44, 'C'], [48, 'C'], [52, 'C'], [56, 'F'], [60, 'C'], [64, 'G'], [68, 'C']], len: 72,
    lines: [
      seq(8, [['Jin', '', 1, 64], ['gle ', '', 1, 64], ['bells, ', '', 2, 64], ['jin', '', 1, 64], ['gle ', '', 1, 64], ['bells, ', '', 2, 64], ['jin', '', 1, 64], ['gle ', '', 1, 67], ['all ', '', 1.5, 60], ['the ', '', 0.5, 62], ['way! ', '', 4, 64]]),
      seq(24, [['Oh ', '', 1, 65], ['what ', '', 1, 65], ['fun ', '', 1.5, 65], ['it ', '', 0.5, 65], ['is ', '', 1, 65], ['to ', '', 1, 64], ['ride ', '', 1, 64], ['in ', '', 0.5, 64], ['a ', '', 0.5, 64], ['one-', '', 1, 64], ['horse ', '', 1, 62], ['o', '', 1, 62], ['pen ', '', 1, 64], ['sleigh, ', '', 2, 62], ['hey!', '', 2, 67]]),
      seq(40, [['Jin', '', 1, 64], ['gle ', '', 1, 64], ['bells, ', '', 2, 64], ['jin', '', 1, 64], ['gle ', '', 1, 64], ['bells, ', '', 2, 64], ['jin', '', 1, 64], ['gle ', '', 1, 67], ['all ', '', 1.5, 60], ['the ', '', 0.5, 62], ['way! ', '', 4, 64]]),
      seq(56, [['Oh ', '', 1, 65], ['what ', '', 1, 65], ['fun ', '', 1.5, 65], ['it ', '', 0.5, 65], ['is ', '', 1, 65], ['to ', '', 1, 64], ['ride ', '', 1, 64], ['in ', '', 0.5, 64], ['a ', '', 0.5, 64], ['one-', '', 1, 67], ['horse ', '', 1, 67], ['o', '', 1, 65], ['pen ', '', 1, 62], ['sleigh!', '', 3.6, 60]]),
    ],
  },
];
// Every syllable in seconds: [{ w, r, t, d, m, line }].
for (const s of SONGS) {
  const k = s.chords ? 60 / s.bpm : 1;
  s.notes = s.lines.flatMap((l, line) => l.map(([w, r, t, d, m]) => ({ w, r, t: t * k, d: d * k, m, line })));
  s.quietTo ??= s.notes[0].t - 0.25; s.end ??= s.len * k;
}
