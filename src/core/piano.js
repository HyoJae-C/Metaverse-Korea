// The home piano (ui/piano-ui.js): which keys there are, old songs to follow,
// its sound, and the notes sent to people in the room.
export const LOW = 60, HIGH = 76; // C4 to E5
export const KEYS = Array.from({ length: HIGH - LOW + 1 }, (_, i) => ({ midi: LOW + i, black: [1, 3, 6, 8, 10].includes(i % 12) }));
// On a computer: the letter rows, as in other piano programs.
export const CODES = { KeyA: 60, KeyW: 61, KeyS: 62, KeyE: 63, KeyD: 64, KeyF: 65, KeyT: 66, KeyG: 67, KeyY: 68, KeyH: 69, KeyU: 70, KeyJ: 71, KeyK: 72, KeyO: 73, KeyL: 74, KeyP: 75, Semicolon: 76 };
// Songs old enough to belong to everyone, one letter a note (c = C5, d, e above).
const N = { C: 60, D: 62, E: 64, F: 65, G: 67, A: 69, B: 71, c: 72, d: 74, e: 76 };
const tune = (s) => [...s.replace(/[\s|]/g, '')].map((k) => N[k]);
export const SONGS = {
  twinkle: tune('CCGGAAG FFEEDDC GGFFEED GGFFEED CCGGAAG FFEEDDC'),
  arirang: tune('CDCD FGFG AGFDCDCD FGF AGFDCD FGFF | cccAGAGFD CD FGF AGFDCD FGFF'), // (F major)
  lightly: tune('GEE FDD CDEFGGG GEEE FDD CEGGEEE DDDDDEF EEEEEFG GEE FDD CEGGEEE'),
  bells: tune('EEE EEE EGCDE FFFFFEEE EDDEDG EEE EEE EGCDE FFFFFEEE GGFDC'),
};

// One note on a Web Audio context: a hammered string, dying away.
export function strike(c, midi, loud = 0.5, at = 0) {
  const t = c.currentTime + 0.005 + at, f = 440 * 2 ** ((midi - 69) / 12), len = 1.9 - (midi - 60) * 0.03;
  const out = c.createGain(), lp = c.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 7, t); lp.frequency.exponentialRampToValueAtTime(f * 2, t + len);
  out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(0.3 * loud, t + 0.006);
  out.gain.exponentialRampToValueAtTime(0.1 * loud, t + 0.25); out.gain.exponentialRampToValueAtTime(0.0001, t + len);
  for (const [k, v, type] of [[1, 0.8, 'triangle'], [2.003, 0.28, 'sine'], [3.01, 0.12, 'sine']]) {
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = f * k; g.gain.value = v;
    o.connect(g).connect(lp); o.start(t); o.stop(t + len + 0.05);
  }
  lp.connect(out).connect(c.destination);
}

// Notes [[midi, ms], …] as one short message, and back (null: not that).
export const packNotes = (list) => 'fun:p:' + list.slice(0, 16).map(([m, ms]) => `${m}.${Math.round(ms)}`).join(',');
export function readNotes(msg) {
  if (!/^fun:p:\d+\.\d+(,\d+\.\d+){0,15}$/.test(msg)) return null;
  return msg.slice(6).split(',').map((s) => s.split('.').map(Number)).filter(([m, ms]) => m >= LOW && m <= HIGH && ms <= 1000);
}
