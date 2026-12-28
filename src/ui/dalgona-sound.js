// The dalgona table's sounds, made with Web Audio (nothing to download).
// sfx: the game's Sfx (core/music.js): its switch and its audio context.
export function dalgonaSound(sfx) {
  const ctx = () => { try { return sfx?.on === false ? null : sfx?._ctx?.() || null; } catch { return null; } };
  const tone = (f, at, len, vol, type = 'square', f2 = f) => {
    const c = ctx();
    if (!c) return;
    const t = c.currentTime + 0.01 + at, o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(c.destination);
    o.start(t); o.stop(t + len + 0.03);
  };
  let grit = null; // the needle on sugar (and, lower, the pot sizzling)
  const noise = (vol, pitch) => {
    const c = ctx();
    if (!c || (!grit && vol < 0.001)) { if (!c) stop(); return; }
    if (!grit) {
      const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < 0.12 ? 1 : 0.25);
      const n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      n.buffer = b; n.loop = true; f.type = 'bandpass'; f.Q.value = 0.8; g.gain.value = 0;
      n.connect(f).connect(g).connect(c.destination); n.start();
      grit = { n, f, g };
    }
    grit.f.frequency.setTargetAtTime(pitch, c.currentTime, 0.03);
    grit.g.gain.setTargetAtTime(vol, c.currentTime, 0.03);
  };
  const stop = () => { if (!grit) return; try { grit.n.stop(); grit.g.disconnect(); } catch { /* gone */ } grit = null; };
  return {
    scrape(v) { noise(v, 3600); },
    sizzle(v) { noise(v, 1500); },
    press() { tone(150, 0, 0.16, 0.4, 'triangle', 55); tone(1700, 0.02, 0.05, 0.06, 'square', 700); },
    stamp() { tone(980, 0, 0.07, 0.12, 'square', 320); tone(190, 0, 0.12, 0.3, 'triangle', 70); },
    off() { tone(1100, 0, 0.06, 0.16, 'square', 300); }, // a rim piece comes away
    crack() { tone(1900, 0, 0.05, 0.22, 'square', 480); tone(1300, 0.045, 0.07, 0.18, 'square', 330); },
    snap() { for (let i = 0; i < 5; i++) tone(1500 - i * 220, i * 0.038, 0.09, 0.26, 'square', 260); },
    win() { [523, 659, 784, 1047, 1319].forEach((f, i) => { tone(f, i * 0.095, 0.3, 0.14, 'triangle'); tone(f * 2, i * 0.095, 0.18, 0.04); }); },
    dip() { tone(700, 0, 0.09, 0.14, 'sine', 1300); tone(900, 0.08, 0.1, 0.1, 'sine', 1700); },
    stop,
  };
}
