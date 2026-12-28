// The backing of the songs without a recording, drawn once into a buffer:
// drums, bass, chords and, softly, the tune (as a noraebang machine plays it).
const CHORD = { C: [48, 52, 55, 60], G: [43, 50, 55, 59], D: [50, 54, 57, 62], F: [41, 48, 53, 57] };
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
export async function backing(song, rate, tune = 0.16) {
  const beat = 60 / song.bpm, ctx = new OfflineAudioContext(2, Math.ceil((song.end + 1.2) * rate), rate);
  const out = ctx.createDynamicsCompressor(); out.connect(ctx.destination);
  const tone = (m, t, d, g, type = 'triangle', pan = 0, attack = 0.012) => {
    const o = ctx.createOscillator(), v = ctx.createGain(), p = ctx.createStereoPanner();
    o.type = type; o.frequency.value = hz(m); p.pan.value = pan;
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + attack); v.gain.setValueAtTime(g * 0.8, t + Math.max(attack, d * 0.6)); v.gain.exponentialRampToValueAtTime(0.0008, t + d + 0.12);
    o.connect(v).connect(p).connect(out); o.start(t); o.stop(t + d + 0.15);
  };
  const noise = ctx.createBuffer(1, rate, rate), nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const hit = (t, d, g, f, type = 'highpass') => { const s = ctx.createBufferSource(), q = ctx.createBiquadFilter(), v = ctx.createGain(); s.buffer = noise; q.type = type; q.frequency.value = f; v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(0.0006, t + d); s.connect(q).connect(v).connect(out); s.start(t); s.stop(t + d); };
  const drum = (t, g, f0 = 130, f1 = 48, d = 0.22) => { const o = ctx.createOscillator(), v = ctx.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d * 0.6); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(0.0008, t + d); o.connect(v).connect(out); o.start(t); o.stop(t + d); };
  song.chords.forEach(([b, name], i) => {
    const c = CHORD[name], t = b * beat, len = ((song.chords[i + 1]?.[0] ?? song.len) - b);
    for (const m of c) tone(m + 12, t, len * beat * 0.95, 0.035, 'sine', 0.25, 0.08);
    for (let k = 0; k < len; k++) {
      const at = t + k * beat, last = i === song.chords.length - 1 && k > 0;
      if (last) continue;
      if (song.beats === 3) { // a janggu's lilt under plucked chords
        if (k === 0) { drum(at, 0.5, 110, 55, 0.35); tone(c[0], at, beat * 1.4, 0.2, 'triangle'); }
        if (k === 1) hit(at + beat * 0.5, 0.05, 0.13, 2600, 'bandpass'); if (k === 2) { hit(at, 0.07, 0.2, 2200, 'bandpass'); drum(at, 0.16, 180, 90, 0.12); }
        for (const h of [0, 0.5]) tone(c[(k * 2 + h * 2) % 4] + 12, at + h * beat, beat * 0.45, 0.075, 'triangle', -0.35);
      } else {
        drum(at, k % 2 ? 0.12 : 0.5); if (k % 2) hit(at, 0.12, 0.2, 1500);
        for (const h of [0, 0.5]) { hit(at + h * beat, 0.05, 0.07, 7500); if (song.id === 'bells') tone(96, at + h * beat, 0.03, 0.018, 'sine', 0.4); }
        tone(c[0], at, beat * 0.5, 0.2, 'triangle'); tone(c[0] + (k % 2 ? 7 : 0), at + beat / 2, beat * 0.35, 0.14, 'triangle');
        for (const m of c.slice(1)) tone(m + 12, at + beat / 2, beat * 0.22, 0.045, 'square', -0.3, 0.004);
      }
    }
  });
  for (const n of song.notes) tone(n.m + 12, n.t, n.d, tune, 'sine', 0.05);
  return ctx.startRendering();
}
// A buffer's loudness over time, for the judge (rules.js).
export function envelope(buf) {
  const step = Math.round(buf.sampleRate * 0.02), l = buf.getChannelData(0), r = buf.getChannelData(buf.numberOfChannels - 1), e = [];
  for (let i = 0; i < l.length; i += step) { let s = 0, n = 0; for (let k = i; k < i + step && k < l.length; k += 4) { const x = (l[k] + r[k]) / 2; s += x * x; n++; } e.push(Math.sqrt(s / n)); }
  return (t) => { const i = Math.round(t / 0.02); return Math.max(e[i - 2] || 0, e[i - 1] || 0, e[i] || 0, e[i + 1] || 0); };
}
