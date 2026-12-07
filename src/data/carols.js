// Christmas carols for the street music and the carol records (game/carol-season.js,
// game/carol-music.js). Loaded only in the carol season. Like data/tracks.js,
// each song is a recipe that core/music.js plays live: no audio files.
// All four tunes are old and in the public domain (Jingle Bells 1857, We Wish
// You a Merry Christmas, a traditional English carol, Deck the Halls, an old
// Welsh air, Silent Night 1818); the arrangements (chords, bass, bells) are
// our own. MIDI note numbers; tune = [note, eighths] one after another (0: a
// rest), and it lasts exactly `steps` eighths (tests/carols.test.mjs).
// The tune is the song: bells an octave up and loud, the chords, bass and
// sleigh bells soft under it, no drum (Yozi 2026-12-08: with a kick and a
// loud backing it sounded like a second song playing at the same time).

// Chords and bass notes used below.
const G = [55, 59, 62], C = [55, 60, 64], D = [54, 57, 62], D7 = [54, 57, 60, 62], A7 = [55, 57, 61, 64], Am = [57, 60, 64], Em = [55, 59, 64], B7 = [54, 59, 63, 66], F = [57, 60, 65];

export const CAROLS = [
  {
    id: 'carol-jingle',
    hidden: true,
    icon: '🔔',
    color: '#c0392b',
    name: { en: 'Jingle Bells', ko: '징글벨', ja: 'ジングルベル', zh: '铃儿响叮当' },
    bpm: 116, swing: 1, steps: 256, tuneVoice: 'bell', tuneShift: 12, tuneVol: 0.1, jingle: true, chordVol: 0.028, bassVol: 0.07,
    // Verse ("Dashing through the snow") then chorus, in G.
    chords: [G, G, G, C, Am, D, D7, G, G, G, G, C, Am, D, D7, G,
      G, G, G, G, C, G, A7, D7, G, G, G, G, C, G, D7, G],
    bass: [43, 43, 43, 48, 45, 50, 50, 43, 43, 43, 43, 48, 45, 50, 50, 43,
      43, 43, 43, 43, 48, 43, 45, 50, 43, 43, 43, 43, 48, 43, 50, 43],
    bassHits: [[0, 0, 1.6], [4, 0, 1.6]],
    tune: [
      [62, 2], [71, 2], [69, 2], [67, 2], [62, 6], [62, 1], [62, 1],
      [62, 2], [71, 2], [69, 2], [67, 2], [64, 8],
      [64, 2], [72, 2], [71, 2], [69, 2], [66, 8],
      [74, 2], [74, 2], [72, 2], [69, 2], [71, 8],
      [62, 2], [71, 2], [69, 2], [67, 2], [62, 8],
      [62, 2], [71, 2], [69, 2], [67, 2], [64, 6], [64, 2],
      [64, 2], [72, 2], [71, 2], [69, 2], [74, 2], [74, 2], [74, 2], [74, 2],
      [76, 2], [74, 2], [72, 2], [69, 2], [67, 4], [0, 4],
      // Jingle bells, jingle bells…
      [71, 2], [71, 2], [71, 4], [71, 2], [71, 2], [71, 4],
      [71, 2], [74, 2], [67, 3], [69, 1], [71, 8],
      [72, 2], [72, 2], [72, 3], [72, 1], [72, 2], [71, 2], [71, 2], [71, 1], [71, 1],
      [71, 2], [69, 2], [69, 2], [71, 2], [69, 4], [74, 4],
      [71, 2], [71, 2], [71, 4], [71, 2], [71, 2], [71, 4],
      [71, 2], [74, 2], [67, 3], [69, 1], [71, 8],
      [72, 2], [72, 2], [72, 3], [72, 1], [72, 2], [71, 2], [71, 2], [71, 1], [71, 1],
      [74, 2], [74, 2], [72, 2], [69, 2], [67, 8],
    ],
    kick: [], snare: [], hat: null,
    scale: [], melodyFrom: 999, melody: 0,
  },
  {
    id: 'carol-wish',
    hidden: true,
    icon: '🎄',
    color: '#1e7a46',
    name: { en: 'We Wish You a Merry Christmas', ko: '위 위시 유 어 메리 크리스마스', ja: 'おめでとうクリスマス', zh: '我们祝你圣诞快乐' },
    bpm: 112, swing: 1, steps: 102, barLen: 6, tuneVoice: 'bell', tuneShift: 12, tuneVol: 0.1, jingle: true, chordVol: 0.028, bassVol: 0.07,
    // In 3/4 (six eighths a bar), G major, with the pick-up bar first.
    chords: [G, G, C, A7, D, B7, Em, D7, G, G, D, Em, D, G, D, D7, G],
    bass: [43, 43, 48, 45, 50, 47, 40, 50, 43, 43, 50, 40, 50, 43, 50, 50, 43],
    bassHits: [[0, 0, 1.4]],
    tune: [
      [0, 4], [62, 2],
      [67, 2], [67, 1], [69, 1], [67, 1], [66, 1], [64, 2], [64, 2], [64, 2],
      [69, 2], [69, 1], [71, 1], [69, 1], [67, 1], [66, 2], [62, 2], [62, 2],
      [71, 2], [71, 1], [72, 1], [71, 1], [69, 1], [67, 2], [64, 2], [62, 1], [62, 1],
      [64, 2], [69, 2], [66, 2], [67, 4], [62, 2],
      // Good tidings we bring…
      [67, 2], [67, 2], [67, 2], [66, 4], [66, 2],
      [67, 2], [66, 2], [64, 2], [62, 4], [69, 2],
      [71, 2], [69, 2], [67, 2], [74, 2], [62, 2], [62, 1], [62, 1],
      [64, 2], [69, 2], [66, 2], [67, 6],
    ],
    kick: [], snare: [], hat: null,
    scale: [], melodyFrom: 999, melody: 0,
  },
  {
    id: 'carol-deck',
    hidden: true,
    icon: '🎁',
    color: '#b8862e',
    name: { en: 'Deck the Halls', ko: '덱 더 홀스', ja: 'ひいらぎかざろう', zh: '装饰大厅' },
    bpm: 120, swing: 1, steps: 128, tuneVoice: 'bell', tuneShift: 12, tuneVol: 0.1, jingle: true, chordVol: 0.028, bassVol: 0.07,
    // G major.
    chords: [G, G, D7, G, G, G, D7, G, D7, G, G, D, G, G, C, G],
    bass: [43, 43, 50, 43, 43, 43, 50, 43, 50, 43, 43, 50, 43, 43, 48, 43],
    bassHits: [[0, 0, 1.6], [4, 0, 1.6]],
    tune: [
      [74, 3], [72, 1], [71, 2], [69, 2], [67, 2], [69, 2], [71, 2], [67, 2],
      [69, 1], [71, 1], [72, 1], [69, 1], [71, 3], [69, 1], [67, 2], [66, 2], [67, 4],
      [74, 3], [72, 1], [71, 2], [69, 2], [67, 2], [69, 2], [71, 2], [67, 2],
      [69, 1], [71, 1], [72, 1], [69, 1], [71, 3], [69, 1], [67, 2], [66, 2], [67, 4],
      // Don we now our gay apparel…
      [69, 3], [71, 1], [72, 2], [69, 2], [71, 3], [72, 1], [74, 2], [69, 2],
      [71, 1], [72, 1], [74, 2], [76, 1], [78, 1], [79, 2], [78, 2], [76, 2], [74, 4],
      [74, 3], [72, 1], [71, 2], [69, 2], [67, 2], [69, 2], [71, 2], [67, 2],
      [76, 1], [76, 1], [76, 1], [76, 1], [74, 3], [72, 1], [71, 2], [69, 2], [67, 4],
    ],
    kick: [], snare: [], hat: null,
    scale: [], melodyFrom: 999, melody: 0,
  },
  {
    id: 'carol-silent',
    hidden: true,
    icon: '⭐',
    color: '#2c3e7a',
    name: { en: 'Silent Night', ko: '고요한 밤 거룩한 밤', ja: 'きよしこの夜', zh: '平安夜' },
    bpm: 76, swing: 1, steps: 144, barLen: 6, tuneVoice: 'bell', tuneShift: 12, tuneVol: 0.1, bassVol: 0.06, pad: true,
    // In 6/8, C major: soft bells over held chords, no drums.
    chords: [C, C, C, C, G, G, C, C, F, F, C, C, F, F, C, C, G, G, C, C, C, G, C, C],
    bass: [36, 36, 36, 36, 43, 43, 36, 36, 41, 41, 36, 36, 41, 41, 36, 36, 43, 43, 36, 36, 36, 43, 36, 36],
    bassHits: [[0, 0, 2.8]],
    tune: [
      [67, 3], [69, 1], [67, 2], [64, 6], [67, 3], [69, 1], [67, 2], [64, 6],
      [74, 4], [74, 2], [71, 6], [72, 4], [72, 2], [67, 6],
      [69, 4], [69, 2], [72, 3], [71, 1], [69, 2], [67, 3], [69, 1], [67, 2], [64, 6],
      [69, 4], [69, 2], [72, 3], [71, 1], [69, 2], [67, 3], [69, 1], [67, 2], [64, 6],
      [74, 4], [74, 2], [77, 3], [74, 1], [71, 2], [72, 6], [76, 6],
      [72, 3], [67, 1], [64, 2], [67, 3], [65, 1], [62, 2], [60, 6], [0, 6],
    ],
    kick: [], snare: [], hat: null,
    scale: [], melodyFrom: 999, melody: 0,
  },
];
