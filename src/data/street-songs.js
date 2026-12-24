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
  {
    id: 'st-library-afternoon', mood: 'calm', icon: '📚', color: '#a0795a',
    name: { en: 'Library Afternoon', ko: '오후의 도서관', ja: '午後の図書館', zh: '午后图书馆' },
    bpm: 76, swing: 1.1, steps: 128, ...DRUMLESS, chordVol: 0.03, tone: 2600,
    // Eb major: Ebmaj7 Cm7 Abmaj7 Bb7sus | Gm7 Cm7 Fm7 Bb7 | Ebmaj7 Gm7 Abmaj7 Abm6 | Gm7 C7 Fm7 Bb7
    chords: [[51, 55, 58, 62], [48, 51, 55, 58], [51, 55, 56, 60], [51, 53, 56, 58], [50, 53, 55, 58], [48, 51, 55, 58], [51, 53, 56, 60], [50, 53, 56, 58],
      [51, 55, 58, 62], [50, 53, 55, 58], [51, 55, 56, 60], [51, 53, 56, 59], [50, 53, 55, 58], [52, 55, 58, 60], [51, 53, 56, 60], [50, 53, 56, 58]],
    bass: [39, 36, 44, 46, 43, 36, 41, 46, 39, 43, 44, 44, 43, 36, 41, 46], bassHits: [[0, 0, 3], [4, 7, 2.5]], bassVol: 0.09,
    arp: [[0, 0], [3, 2], [4, 1], [6, 3]], arpVoice: 'marimba', arpVol: 0.025,
    tuneVoice: 'epiano', tuneVol: 0.065, verb: 0.3,
    tune: line(`g5 3 bb5 1 d6 4 | c6 2 bb5 2 g5 4 | c6 3 eb6 1 c6 2 g5 2 | f5 6 r 2 |
      bb5 3 c6 1 d6 4 | eb6 2 d6 2 c6 2 g5 2 | ab5 3 g5 1 f5 2 c5 2 | d5 6 r 2 |
      g5 3 bb5 1 eb6 4 | d6 2 bb5 2 f5 4 | eb6 3 c6 1 ab5 2 g5 2 | f5 2 ab5 2 b5 4 |
      bb5 6 g5 2 | g5 2 e5 2 bb5 4 | ab5 3 g5 1 f5 2 eb5 2 | f5 4 d5 2 r 2`),
  },
  {
    id: 'st-along-the-river', mood: 'calm', icon: '🌊', color: '#3f9bb0',
    name: { en: 'Along the River', ko: '강물 따라', ja: '川に沿って', zh: '沿着江水' },
    bpm: 96, swing: 1, steps: 96, barLen: 6, ...DRUMLESS, pad: true, tone: 3200,
    // D major in 6/8: D A/C# Bm G | D Em A A | Bm G D A | G A D D
    chords: [[54, 57, 62], [52, 57, 61], [54, 59, 62], [55, 59, 62], [54, 57, 62], [55, 59, 64], [52, 57, 61], [52, 57, 61],
      [54, 59, 62], [55, 59, 62], [54, 57, 62], [52, 57, 61], [55, 59, 62], [52, 57, 61], [54, 57, 62], [54, 57, 62]],
    bass: [38, 37, 35, 43, 38, 40, 45, 45, 35, 43, 38, 45, 43, 45, 38, 38], bassHits: [[0, 0, 2.5], [3, 7, 2.5]], bassVol: 0.08,
    tuneVoice: 'flute', tuneVol: 0.05, verb: 0.35,
    tune: line(`f#5 3 a5 3 | e5 2 a5 1 c#6 3 | d6 3 b5 2 f#5 1 | g5 6 |
      a5 3 f#5 2 d5 1 | e5 3 g5 2 b5 1 | a5 2 g5 1 e5 3 | e5 3 r 3 |
      f#5 3 b5 3 | d6 3 b5 2 g5 1 | a5 2 f#5 1 d6 3 | c#6 6 |
      b5 3 d6 2 b5 1 | a5 3 c#6 2 e6 1 | d6 6 | r 6`),
    // a music box answering at the end of each line
    tune2Voice: 'musicbox', tune2Vol: 0.03,
    tune2: line(`r 6 | r 6 | r 6 | b5 2 d6 2 g6 2 | r 6 | r 6 | r 6 | c#6 2 e6 2 a6 2 |
      r 6 | r 6 | r 6 | e6 2 c#6 2 a5 2 | r 6 | r 6 | r 6 | a5 2 d6 2 f#6 2`),
  },
  {
    id: 'st-alley-tag', mood: 'bouncy', icon: '🏃', color: '#f0a020',
    name: { en: 'Alley Tag', ko: '골목 술래잡기', ja: '路地のおにごっこ', zh: '小巷捉迷藏' },
    bpm: 124, swing: 1.18, steps: 128, octaveBass: true, bassVol: 0.085, chordVol: 0.03,
    kick: [0, 3, 4], snare: [], rim: [2, 6], hat: 'odd', scale: [], melodyFrom: 999, melody: 0,
    // F major: F Dm Bb C | F Dm Gm7 C7 (twice)
    chords: [[57, 60, 65], [57, 62, 65], [58, 62, 65], [55, 60, 64], [57, 60, 65], [57, 62, 65], [55, 58, 62, 65], [55, 58, 60, 64]],
    bass: [41, 38, 46, 36, 41, 38, 43, 36],
    tuneVoice: 'musicbox', tuneVol: 0.07, verb: 0.1, tone: 3200,
    tune: line(`c6 1 a5 1 c6 1 a5 1 f5 2 a5 2 | d6 1 a5 1 d6 1 a5 1 f5 2 r 2 | bb5 1 d6 1 f6 2 d6 1 bb5 1 f5 2 | e6 2 d6 1 c6 1 g5 2 r 2 |
      c6 1 a5 1 c6 1 a5 1 f6 2 e6 2 | d6 1 c6 1 a5 1 f5 1 d6 2 r 2 | bb5 1 a5 1 g5 1 a5 1 bb5 2 d6 2 | c6 3 bb5 1 g5 2 e5 2 |
      f5 2 a5 2 c6 2 f6 2 | e6 1 d6 1 a5 2 f5 2 a5 2 | d6 2 f6 1 d6 1 bb5 2 d6 2 | c6 1 c6 1 e6 2 g5 2 r 2 |
      a5 1 c6 1 f6 1 c6 1 a5 2 c6 2 | d6 1 f6 1 d6 1 a5 1 f5 2 r 2 | g5 1 bb5 1 d6 2 c6 1 bb5 1 g5 2 | c6 2 g5 1 e5 1 g5 2 bb5 2`),
  },
  {
    id: 'st-popup-day', mood: 'bouncy', icon: '🛍️', color: '#d9488f',
    name: { en: 'Pop-up Day', ko: '팝업 스토어 데이', ja: 'ポップアップの日', zh: '快闪店日' },
    bpm: 110, swing: 1, steps: 128, chordVol: 0.035, bassVol: 0.1,
    bassHits: [[0, 0, 1], [2, 0, 0.5], [3, 12, 0.5], [4, 7, 1], [6, 0, 0.5]],
    kick: [0, 4], snare: [2, 6], hat: 'all', scale: [], melodyFrom: 999, melody: 0,
    // A major: Amaj7 C#m7 F#m7 E | D C#m7 Bm7 E7 (twice)
    chords: [[57, 61, 64, 68], [56, 59, 61, 64], [54, 57, 61, 64], [56, 59, 64], [57, 62, 66], [56, 59, 61, 64], [54, 57, 59, 62], [56, 59, 62, 64]],
    bass: [45, 37, 42, 40, 38, 37, 35, 40],
    tuneVoice: 'epiano', tuneVol: 0.065, verb: 0.15, tone: 3000,
    tune: line(`e5 1 a5 1 c#6 2 b5 1 a5 1 e5 2 | g#5 2 b5 2 e6 4 | r 8 | r 8 |
      f#5 1 a5 1 d6 2 c#6 1 a5 1 f#5 2 | e5 2 g#5 2 c#6 4 | d6 2 c#6 1 b5 1 a5 2 f#5 2 | g#5 4 e5 2 r 2 |
      c#6 1 e6 1 c#6 1 a5 1 b5 2 c#6 2 | e6 2 c#6 2 g#5 4 | r 8 | r 8 |
      a5 2 d6 2 f#6 2 e6 2 | e6 3 c#6 1 b5 2 g#5 2 | a5 2 b5 2 d6 2 c#6 2 | b5 4 r 4`),
    // a marimba answering the first and third lines
    tune2Voice: 'marimba', tune2Vol: 0.06,
    tune2: line(`r 8 | r 8 | a5 1 c#6 1 a5 1 f#5 1 c#6 2 r 2 | b5 1 g#5 1 e5 2 g#5 2 b5 2 |
      r 8 | r 8 | r 8 | r 8 | r 8 | r 8 | f#5 1 a5 1 c#6 1 e6 1 c#6 2 a5 2 | g#5 1 b5 1 e6 2 b5 2 r 2 |
      r 8 | r 8 | r 8 | r 8`),
  },
  {
    id: 'st-moon-over-han', mood: 'dreamy', icon: '🌙', color: '#5a6fb8',
    name: { en: 'Moon over the Han', ko: '한강 달빛', ja: '漢江の月あかり', zh: '汉江月光' },
    bpm: 66, swing: 1, steps: 128, ...DRUMLESS, pad: true, tone: 3200,
    // G major, a dreamy C/D: Cmaj7 D/C Bm7 Em7 | Am7 D Gmaj7 Gmaj7 | Cmaj7 D/C Bm7 Esus | Am7 D7sus Gmaj7 Cmaj7
    chords: [[55, 59, 60, 64], [54, 57, 62], [54, 57, 59, 62], [55, 59, 62, 64], [55, 57, 60, 64], [54, 57, 62], [54, 55, 59, 62], [54, 55, 59, 62],
      [55, 59, 60, 64], [54, 57, 62], [54, 57, 59, 62], [52, 57, 59, 62], [55, 57, 60, 64], [55, 57, 60, 62], [54, 55, 59, 62], [55, 59, 60, 64]],
    bass: [36, 36, 35, 40, 45, 38, 43, 43, 36, 36, 35, 40, 45, 38, 43, 36], bassHits: [[0, 0, 7]], bassVol: 0.08,
    arp: [[0, 0], [3, 2], [6, 3]], arpVoice: 'epiano', arpVol: 0.018, arpLen: 2,
    tuneVoice: 'musicbox', tuneVol: 0.08, verb: 0.5,
    tune: line(`e6 4 b5 2 g5 2 | f#6 4 d6 2 a5 2 | d6 4 b5 2 f#5 2 | g5 6 r 2 |
      c6 4 e6 2 a5 2 | f#5 2 a5 2 d6 4 | f#6 6 d6 2 | b5 8 |
      g5 2 c6 2 e6 4 | f#6 3 e6 1 d6 4 | b5 4 a5 2 f#5 2 | b5 4 a5 4 |
      c6 4 e6 2 c6 2 | d6 4 c6 2 a5 2 | b5 4 f#5 4 | e6 8`),
  },
  {
    id: 'st-dream-carousel', mood: 'dreamy', icon: '🎠', color: '#b06ab3',
    name: { en: 'Dream Carousel', ko: '꿈속 회전목마', ja: '夢のメリーゴーランド', zh: '梦中旋转木马' },
    bpm: 120, swing: 1, steps: 96, barLen: 6, ...DRUMLESS, tone: 3000, chordVol: 0.02,
    // A minor waltz: Am F C E | Am Dm E E | F G C Am | Dm E Am E
    chords: [[57, 60, 64], [57, 60, 65], [55, 60, 64], [56, 59, 64], [57, 60, 64], [57, 62, 65], [56, 59, 64], [56, 59, 62],
      [57, 60, 65], [55, 59, 62], [55, 60, 64], [57, 60, 64], [57, 62, 65], [56, 59, 64], [57, 60, 64], [56, 59, 62]],
    bass: [45, 41, 36, 40, 45, 38, 40, 40, 41, 43, 36, 45, 38, 40, 45, 40], bassHits: [[0, 0, 1.6]], bassVol: 0.09,
    arp: [[2, 1], [4, 2]], arpVoice: 'musicbox', arpVol: 0.03,
    tuneVoice: 'flute', tuneVol: 0.05, verb: 0.4,
    tune: line(`e6 2 c6 2 a5 2 | c6 2 a5 2 f5 2 | g5 2 c6 2 e6 2 | d6 3 b5 1 g#5 2 |
      a5 2 c6 2 e6 2 | f6 3 e6 1 d6 2 | b5 2 g#5 2 e5 2 | b5 6 |
      a5 2 c6 2 f6 2 | g5 2 b5 2 d6 2 | e6 3 d6 1 c6 2 | c6 2 a5 2 e5 2 |
      f5 2 a5 2 d6 2 | b5 3 c6 1 b5 2 | a5 6 | r 2 g#5 2 b5 2`),
  },
];
