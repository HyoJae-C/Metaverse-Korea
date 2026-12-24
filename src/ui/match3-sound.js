// Sounds of the food match-3 (ui/match3-ui.js), made on the spot with Web
// Audio (no sound files to download). sfx: the game's Sfx (core/music.js):
// its on/off switch and its audio context. Loaded with the job panel.
export function match3Sound(sfx) {
  let white = null;
  const ctx = () => (sfx?.on === false ? null : sfx?._ctx?.() || null);
  const tone = (c, f, at, len, vol, type = 'sine', f2 = null) => {
    const t = c.currentTime + 0.01 + at;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.012, len / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + len + 0.05);
  };
  const noise = (c, at, len, vol, type, f, f2 = f) => {
    if (!white) {
      white = c.createBuffer(1, c.sampleRate / 2, c.sampleRate);
      const d = white.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t = c.currentTime + 0.01 + at;
    const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = white;
    s.loop = true;
    fl.type = type;
    fl.frequency.setValueAtTime(f, t);
    fl.frequency.exponentialRampToValueAtTime(f2, t + len);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(fl).connect(g).connect(c.destination);
    s.start(t);
    s.stop(t + len + 0.05);
  };
  const play = (fn) => { try { const c = ctx(); if (c) fn(c); } catch { /* no audio here */ } };
  return {
    // Two dishes slide past each other.
    swap: () => play((c) => noise(c, 0, 0.13, 0.06, 'bandpass', 700, 2600)),
    // A swap that makes nothing: a dull "bonk-bonk".
    bad: () => play((c) => { tone(c, 230, 0, 0.09, 0.16, 'triangle', 170); tone(c, 190, 0.1, 0.11, 0.14, 'triangle', 140); }),
    // Dishes served: "boom", deeper thump and higher sparkle with each chain.
    boom: (chain = 1, n = 3) => play((c) => {
      const k = Math.min(chain, 6);
      tone(c, 150, 0, 0.32, 0.32, 'sine', 42); // thump
      noise(c, 0, 0.22, 0.12 + 0.02 * Math.min(n, 8), 'lowpass', 1800, 200); // burst
      tone(c, 520 * 1.13 ** (k - 1), 0.02, 0.16, 0.11, 'triangle', 900 * 1.13 ** (k - 1)); // pop, up a step a chain
      if (chain >= 3) for (let i = 0; i < 5; i++) noise(c, 0.12 + i * 0.05, 0.03, 0.05, 'highpass', 5000);
    }),
    // A table's order filled: a little bell, ding-ding.
    served: () => play((c) => { tone(c, 1319, 0, 0.35, 0.12); tone(c, 1760, 0.12, 0.5, 0.11); }),
    // The last seconds tick.
    tick: () => play((c) => tone(c, 1400, 0, 0.05, 0.06, 'square', 1100)),
    // Time's up: three notes down.
    end: () => play((c) => { tone(c, 988, 0, 0.18, 0.12, 'triangle'); tone(c, 784, 0.16, 0.18, 0.12, 'triangle'); tone(c, 659, 0.32, 0.4, 0.13, 'triangle'); }),
  };
}
