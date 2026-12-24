// The street's everyday songs (Yozi 2026-12-24: "동물의숲처럼 고요하기도 하고
// 발랄하기도 하고 몽환적인"): written tunes, each an original, played live
// by core/music.js like every other song (no audio files). Loaded only when
// the music is on.
//
// mood: calm | bouncy | dreamy. A tune is written as text, a bar between |
// marks: a note (c5, f#5, bb4; r for a rest) and how many eighths it lasts.
// Every bar fills barLen eighths and the whole tune lasts exactly `steps`
// (tests/street-songs.test.mjs).

const NOTE = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
function line(text) {
  const out = [];
  const w = text.replace(/\|/g, ' ').trim().split(/\s+/);
  for (let i = 0; i < w.length; i += 2) {
    const n = w[i], len = Number(w[i + 1]);
    if (n === 'r') { out.push([0, len]); continue; }
    const m = /^([a-g])(#|b)?(\d)$/.exec(n);
    out.push([12 * (Number(m[3]) + 1) + NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0), len]);
  }
  return out;
}
const DRUMLESS = { kick: [], snare: [], hat: null, scale: [], melodyFrom: 999, melody: 0 };

export const STREET_SONGS = [
  {
    id: 'st-morning-alley', mood: 'calm', icon: '☀️', color: '#e8a74a',
    name: { en: 'Morning Alley', ko: '아침 골목', ja: '朝の路地', zh: '清晨小巷' },
    bpm: 84, swing: 1.1, steps: 128, ...DRUMLESS, hat: 'shaker',
    // F major: Fmaj7 Em7 Dm7 C | Bbmaj7 Am7 Gm7 C7 | Fmaj7 Em7 Dm7 Gm7 | Bbmaj7 C7 Fmaj7 Fmaj7
    chords: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 60], [46, 50, 53, 57], [45, 48, 52, 55], [50, 53, 55, 58], [48, 52, 55, 58],
      [53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [50, 53, 55, 58], [46, 50, 53, 57], [48, 52, 55, 58], [53, 57, 60, 64], [53, 57, 60, 64]],
    bass: [41, 40, 38, 36, 34, 33, 43, 36, 41, 40, 38, 43, 34, 36, 41, 41], bassHits: [[0, 0, 3], [4, 7, 2]], bassVol: 0.1, chordVol: 0.03,
    arp: [[0, 0], [2, 1], [4, 2], [6, 3]], arpVoice: 'marimba', arpVol: 0.03,
    tuneVoice: 'flute', tuneVol: 0.05, verb: 0.25,
    tune: line(`a5 3 g5 1 f5 2 c5 2 | g5 4 e5 2 d5 2 | f5 3 e5 1 d5 2 a4 2 | c5 6 r 2 |
      d5 2 f5 2 a5 3 g5 1 | g5 3 a5 1 e5 4 | f5 2 g5 2 bb5 2 a5 2 | g5 6 r 2 |
      a5 3 g5 1 f5 2 c6 2 | b5 4 g5 2 e5 2 | a5 3 g5 1 f5 2 d5 2 | bb5 2 a5 2 g5 2 f5 2 |
      d6 4 c6 2 a5 2 | bb5 3 a5 1 g5 2 e5 2 | f5 8 | r 4 c5 2 e5 2`),
  },
  {
    id: 'st-raindrop-waltz', mood: 'calm', icon: '🌧️', color: '#6b8fb3',
    name: { en: 'Raindrop Waltz', ko: '빗방울 왈츠', ja: '雨粒のワルツ', zh: '雨滴圆舞曲' },
    bpm: 108, swing: 1, steps: 96, barLen: 6, ...DRUMLESS, pad: true, tone: 3200,
    // G major waltz: G Em C D | G Bm C D | Em Bm C G | Am D G G
    chords: [[55, 59, 62], [52, 55, 59], [52, 55, 60], [54, 57, 62], [55, 59, 62], [54, 59, 62], [52, 55, 60], [54, 57, 62],
      [52, 55, 59], [54, 59, 62], [52, 55, 60], [55, 59, 62], [52, 57, 60], [54, 57, 60], [55, 59, 62], [55, 59, 62]],
    bass: [43, 40, 36, 38, 43, 35, 36, 38, 40, 35, 36, 43, 45, 38, 43, 43], bassHits: [[0, 0, 2.5]], bassVol: 0.09,
    arp: [[2, 1], [4, 2]], arpVoice: 'epiano', arpVol: 0.022, arpLen: 1.5,
    tuneVoice: 'musicbox', tuneVol: 0.09, verb: 0.3,
    tune: line(`d6 2 b5 2 g5 2 | b5 3 a5 1 g5 2 | e5 2 g5 2 c6 2 | a5 4 f#5 2 |
      d6 2 b5 2 g5 2 | b5 3 a5 1 f#5 2 | g5 2 e5 2 g5 2 | a5 6 |
      b5 2 g5 2 e5 2 | f#5 2 b5 2 d6 2 | e6 3 d6 1 c6 2 | b5 4 g5 2 |
      c6 2 b5 2 a5 2 | a5 3 c6 1 f#5 2 | g5 6 | r 2 g5 2 b5 2`),
  },
  {
    id: 'st-market-hop', mood: 'bouncy', icon: '🛒', color: '#e0623a',
    name: { en: 'Market Hop', ko: '통통 시장길', ja: 'ぴょんぴょん市場通り', zh: '蹦蹦市场路' },
    bpm: 116, swing: 1.22, steps: 128, octaveBass: true, bassVol: 0.09, chordVol: 0.035,
    kick: [0, 4], snare: [], rim: [2, 6], hat: 'odd', scale: [], melodyFrom: 999, melody: 0,
    // C major: C Am F G | C Am Dm7 G7 | F G Em Am | Dm7 G7 C G7
    chords: [[60, 64, 67], [57, 60, 64], [57, 60, 65], [55, 59, 62], [60, 64, 67], [57, 60, 64], [53, 57, 60, 62], [53, 55, 59, 62],
      [57, 60, 65], [55, 59, 62], [55, 59, 64], [57, 60, 64], [53, 57, 60, 62], [53, 55, 59, 62], [60, 64, 67], [53, 55, 59, 62]],
    bass: [36, 33, 41, 43, 36, 33, 38, 43, 41, 43, 40, 45, 38, 43, 36, 43],
    tuneVoice: 'marimba', tuneVol: 0.07, verb: 0.12, tone: 3000,
    tune: line(`e5 1 g5 1 c6 2 g5 1 e5 1 g5 2 | a5 1 c6 1 e6 2 c6 1 a5 1 e5 2 | f5 1 a5 1 c6 2 a5 2 f5 2 | g5 3 f5 1 d5 2 r 2 |
      e5 1 g5 1 c6 2 g5 1 e5 1 g5 2 | a5 1 c6 1 e6 2 d6 1 c6 1 a5 2 | f5 2 a5 2 c6 2 d6 2 | b5 2 a5 1 g5 1 f5 2 d5 2 |
      a5 1 c6 1 f6 2 e6 1 c6 1 a5 2 | b5 1 d6 1 b5 1 g5 1 d6 2 b5 2 | g5 1 b5 1 e6 2 d6 1 b5 1 g5 2 | a5 2 c6 2 e6 4 |
      d6 2 c6 1 a5 1 f5 2 a5 2 | b5 2 d6 1 b5 1 g5 2 f5 2 | e5 1 g5 1 c6 4 r 2 | r 4 g5 1 f5 1 e5 1 d5 1`),
  },
  {
    id: 'st-bike-picnic', mood: 'bouncy', icon: '🚲', color: '#4caf6a',
    name: { en: 'Bike Picnic', ko: '자전거 소풍', ja: '自転車ピクニック', zh: '骑车野餐' },
    bpm: 104, swing: 1.25, steps: 128, bassHits: [[0, 0, 1.5], [3, 0, 0.5], [4, 7, 1.5]], bassVol: 0.1, chordVol: 0.04,
    kick: [0, 4], snare: [2, 6], brush: true, hat: 'shaker', scale: [], melodyFrom: 999, melody: 0,
    // G major: G D Em C | G D C D | Em C G D | C D G D
    chords: [[55, 59, 62, 67], [54, 57, 62, 66], [52, 55, 59, 64], [52, 55, 60, 64], [55, 59, 62, 67], [54, 57, 62, 66], [52, 55, 60, 64], [54, 57, 62, 66],
      [52, 55, 59, 64], [52, 55, 60, 64], [55, 59, 62, 67], [54, 57, 62, 66], [52, 55, 60, 64], [54, 57, 62, 66], [55, 59, 62, 67], [54, 57, 60, 62]],
    bass: [43, 38, 40, 36, 43, 38, 36, 38, 40, 36, 43, 38, 36, 38, 43, 38],
    arp: [[1, 1, 0], [3, 2, 0], [5, 1, 0], [7, 2, 0]], arpVoice: 'marimba', arpVol: 0.028,
    tuneVoice: 'whistle', tuneVol: 0.045, verb: 0.15, tone: 2800,
    tune: line(`d5 2 g5 2 b5 3 a5 1 | a5 2 f#5 2 d5 4 | e5 2 g5 2 b5 2 e6 2 | e6 3 d6 1 c6 2 g5 2 |
      b5 3 a5 1 g5 2 d5 2 | f#5 2 a5 2 d6 4 | e6 2 c6 2 g5 2 e5 2 | f#5 3 g5 1 a5 4 |
      b5 1 b5 1 b5 2 g5 2 e5 2 | c6 1 c6 1 c6 2 g5 2 e5 2 | d6 1 d6 1 d6 2 b5 2 g5 2 | a5 3 b5 1 a5 2 f#5 2 |
      g5 2 a5 2 c6 2 e6 2 | d6 3 c6 1 a5 2 f#5 2 | g5 6 r 2 | r 4 b4 2 c5 2`),
  },
  {
    id: 'st-cloud-walk', mood: 'dreamy', icon: '☁️', color: '#9b8fd6',
    name: { en: 'Walking on Clouds', ko: '구름 위 산책', ja: '雲の上のさんぽ', zh: '云上散步' },
    bpm: 72, swing: 1, steps: 128, ...DRUMLESS, pad: true, tone: 3400,
    // D major, floating: Dmaj7 E/D Bm7 Gmaj7 | Dmaj7 E/D Gmaj7 Asus2 | Bm7 F#m7 Gmaj7 Dmaj7 | Em7 Gm6 Dmaj7 Dmaj7
    chords: [[50, 54, 57, 61], [50, 56, 59, 64], [47, 54, 57, 62], [55, 59, 62, 66], [50, 54, 57, 61], [50, 56, 59, 64], [55, 59, 62, 66], [52, 57, 59, 64],
      [47, 54, 57, 62], [54, 57, 61, 64], [55, 59, 62, 66], [50, 54, 57, 61], [52, 55, 59, 62], [55, 58, 62, 64], [50, 54, 57, 61], [50, 54, 57, 61]],
    bass: [38, 38, 35, 43, 38, 38, 43, 45, 47, 42, 43, 38, 40, 43, 38, 38], bassHits: [[0, 0, 7]], bassVol: 0.08,
    arp: [[0, 0], [1, 2], [2, 1], [3, 3], [4, 2], [5, 1], [6, 3], [7, 2]], arpVoice: 'musicbox', arpVol: 0.016,
    tuneVoice: 'flute', tuneVol: 0.045, verb: 0.45,
    tune: line(`f#5 4 a5 2 c#6 2 | b5 6 g#5 2 | f#5 4 e5 2 d5 2 | f#5 8 |
      a5 4 c#6 2 e6 2 | b5 4 g#5 2 e5 2 | f#5 2 g5 2 b5 2 d6 2 | e6 6 b5 2 |
      d6 4 c#6 2 b5 2 | a5 4 c#6 2 e6 2 | d6 4 b5 2 f#5 2 | a5 8 |
      g5 2 b5 2 d6 2 e6 2 | e6 4 d6 2 bb5 2 | a5 4 f#5 4 | r 8`),
  },
  {
    id: 'st-starlight-garden', mood: 'dreamy', icon: '✨', color: '#3d4a8f',
    name: { en: 'Starlight Garden', ko: '별빛 정원', ja: '星あかりの庭', zh: '星光花园' },
    bpm: 100, swing: 1, steps: 96, barLen: 6, ...DRUMLESS, pad: true, tone: 3000,
    // E major in 6/8: Emaj7 G#m7 C#m7 Amaj7 | F#m7 Bsus4 Emaj7 B (twice)
    chords: [[52, 56, 59, 63], [51, 54, 56, 59], [49, 52, 56, 59], [52, 56, 57, 61], [52, 54, 57, 61], [52, 54, 59, 64], [52, 56, 59, 63], [51, 54, 59, 63]],
    bass: [40, 44, 37, 45, 42, 47, 40, 47], bassHits: [[0, 0, 5]], bassVol: 0.08,
    arp: [[1, 2], [4, 3]], arpVoice: 'musicbox', arpVol: 0.02,
    tuneVoice: 'epiano', tuneVol: 0.08, verb: 0.5,
    tune: line(`b5 3 g#5 3 | b5 2 c#6 1 d#6 3 | e6 3 c#6 2 g#5 1 | g#5 6 |
      a5 3 c#6 3 | d#6 2 c#6 1 b5 3 | g#5 2 b5 1 e6 3 | d#6 6 |
      e6 3 d#6 2 b5 1 | b5 3 d#6 3 | c#6 2 b5 1 g#5 3 | c#6 3 b5 3 |
      a5 2 b5 1 c#6 3 | d#6 2 e6 1 f#6 3 | e6 6 | r 6`),
  },
];
