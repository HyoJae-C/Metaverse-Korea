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
  // One short burst of noise: a grain of sugar giving way.
  let hiss = null;
  const grain = (pitch, len, vol, q = 1.6, at = 0) => {
    const c = ctx();
    if (!c) return;
    if (!hiss || hiss.sampleRate !== c.sampleRate) { hiss = c.createBuffer(1, c.sampleRate >> 1, c.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const t = c.currentTime + 0.003 + at, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    n.buffer = hiss; f.type = 'bandpass'; f.frequency.value = pitch; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    n.connect(f).connect(g).connect(c.destination);
    n.start(t, Math.random() * 0.3, len + 0.02);
  };
  const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]; // (each rim piece a step up)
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
    // the needle catching: crisp on top of the candy, duller and fuller as it goes down
    catch(deep, hard) { grain((4600 - 2700 * deep) * (0.85 + Math.random() * 0.3), 0.022 + 0.026 * deep, 0.36 + 0.45 * hard); if (deep > 0.5) tone(260 - 90 * deep, 0, 0.03, 0.05 + 0.07 * deep, 'triangle', 120); },
    slip() { grain(6200 + Math.random() * 1500, 0.03, 0.12, 3); }, // skating over the smooth sugar beside the line
    creak(k) { tone(240 + Math.random() * 160, 0, 0.035, 0.05 + 0.1 * k, 'sawtooth', 130); grain(2300, 0.015, 0.18 * k, 5); }, // about to go
    off(i) { const f = 392 * 2 ** (SCALE[i % SCALE.length] / 12); grain(1700, 0.03, 0.5); tone(f, 0, 0.16, 0.2, 'triangle'); tone(f * 2, 0, 0.07, 0.06, 'sine'); }, // a rim piece comes away
    crack() { grain(2600, 0.05, 0.9, 0.8); tone(1900, 0, 0.05, 0.2, 'square', 480); tone(150, 0, 0.09, 0.3, 'triangle', 60); for (let i = 1; i < 5; i++) grain(3400 - i * 380, 0.02, 0.4, 2, i * 0.028 + Math.random() * 0.012); },
    snap() { tone(120, 0, 0.18, 0.45, 'triangle', 42); grain(1500, 0.12, 1, 0.6); for (let i = 0; i < 9; i++) { grain(3800 - i * 260, 0.03, 0.6 - i * 0.05, 1.5, 0.02 + i * 0.034 + Math.random() * 0.02); if (i % 2) tone(1500 - i * 110, i * 0.036, 0.05, 0.12, 'square', 300); } },
    win() { tone(300, 0, 0.07, 0.35, 'triangle', 900); grain(2000, 0.03, 0.5); [523, 659, 784, 1047, 1319].forEach((f, i) => { tone(f, 0.12 + i * 0.095, 0.3, 0.14, 'triangle'); tone(f * 2, 0.12 + i * 0.095, 0.18, 0.04); }); },
    dip() { tone(700, 0, 0.09, 0.14, 'sine', 1300); tone(900, 0.08, 0.1, 0.1, 'sine', 1700); },
    stop,
  };
}
