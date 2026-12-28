// The rules of singing with a microphone (game/noraebang.js): no DOM and no
// audio objects, so the tests can run them. Everything is worked out on the device;
// no sound leaves it.
//
// Yozi 2026-12-29: not strict. A voice in time with the words gives points,
// and being only roughly in tune adds the rest.
export const RHYTHM = 75, PITCH = 25; // the most each part gives, of 100
export const NEAR = 1.5; // semitones off that still count as in tune (any octave)
export const HEARD = 5; // a score no higher than this: no voice came in, so it wasn't a song sung
const VOICE_PART = 0.3, TUNE_PART = 0.25; // how much of a note must have a voice / be near its pitch
const FLOOR = 0.008, OVER = 1.9; // a voice is louder than the room, and than the speakers' sound in the mic
const LATE = [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3]; // the sound's way out and back in: the best of these is used

// Pitch of a frame by YIN, as a MIDI number (0: none).
export function pitchOf(buf, rate) {
  const lo = Math.floor(rate / 900), hi = Math.min(Math.floor(rate / 75), buf.length >> 1), n = buf.length - hi;
  let sum = 0, best = 0;
  const d = pitchOf.d?.length === hi + 1 ? pitchOf.d : (pitchOf.d = new Float32Array(hi + 1));
  d[0] = 1;
  for (let tau = 1; tau <= hi; tau++) {
    let s = 0;
    for (let i = 0; i < n; i += 2) { const x = buf[i] - buf[i + tau]; s += x * x; }
    sum += s; d[tau] = sum ? s * tau / sum : 1;
  }
  for (let tau = lo; tau < hi; tau++) if (d[tau] < 0.18) { while (tau + 1 < hi && d[tau + 1] < d[tau]) tau++; best = tau; break; }
  if (!best) return 0;
  const a = d[best - 1], b = d[best], c = d[best + 1] ?? b, k = a + c - 2 * b;
  return 69 + 12 * Math.log2(rate / (best + (k ? (a - c) / (2 * k) : 0)) / 440);
}
export const rmsOf = (buf) => { let s = 0; for (const x of buf) s += x * x; return Math.sqrt(s / buf.length); };
// How far off a note, whatever the octave (-6..6).
export const offBy = (midi, note) => ((midi - note + 6) % 12 + 12) % 12 - 6;

export class Judge {
  // notes: [{ t, d, m }] in seconds; env(t): the backing's own loudness; quietTo:
  // nobody sings before this, so what the mic hears until then is the speakers.
  constructor(notes, env, quietTo) { Object.assign(this, { notes, env, quietTo, frames: [], heard: [], bleed: 0 }); }
  // One look at the microphone. Returns whether it is a voice.
  push(t, rms, midi) {
    const loud = Math.max(...LATE.map((l) => this.env(t - l)));
    if (t < this.quietTo) {
      if (loud > 0.01) this.heard.push(rms / loud);
      this.bleed = this.heard.length > 5 ? [...this.heard].sort((a, b) => a - b)[Math.floor(this.heard.length * 0.9)] : 0;
      return false;
    }
    const voice = rms > Math.max(FLOOR, OVER * this.bleed * loud);
    this.frames.push([t, voice, voice ? midi : 0]);
    return voice;
  }
  // How a note went, with the sound `late` seconds behind.
  note(n, late) {
    let all = 0, sung = 0, near = 0;
    for (let i = this.frames.length - 1; i >= 0; i--) {
      const [t, v, m] = this.frames[i];
      if (t > n.t + n.d + late) continue;
      if (t < n.t + late - 0.03) break;
      all++; if (v) sung++; if (m && Math.abs(offBy(m, n.m)) <= NEAR) near++;
    }
    return all ? { voice: Math.min(1, sung / all / VOICE_PART), tune: Math.min(1, near / all / TUNE_PART) } : { voice: 0, tune: 0 };
  }
  // The score so far (0..100) over the notes that are done.
  score(upTo = Infinity) {
    const done = this.notes.filter((n) => n.t + n.d + 0.3 < upTo);
    if (!done.length) return { score: 0, rhythm: 0, tune: 0, late: 0 };
    let best = null;
    for (const late of LATE) {
      let v = 0, p = 0;
      for (const n of done) { const r = this.note(n, late); v += r.voice; p += r.tune; }
      v /= done.length; p /= done.length;
      const score = Math.round(RHYTHM * v + PITCH * Math.min(1, p / 0.8)); // (four notes in five near is all of it)
      if (!best || score > best.score) best = { score, rhythm: v, tune: p, late };
    }
    return best;
  }
}
