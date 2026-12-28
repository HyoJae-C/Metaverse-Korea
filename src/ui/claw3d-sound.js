// The claw machine's sounds, made with Web Audio (nothing to download).
// sfx: the game's Sfx (core/music.js): its switch and its audio context.
export function clawSound(sfx) {
  const ctx = () => { try { return sfx?.on === false ? null : sfx?._ctx?.() || null; } catch { return null; } };
  const tone = (f, at, len, vol, type = 'sine', f2 = f) => {
    const c = ctx();
    if (!c) return;
    const t = c.currentTime + 0.01 + at, o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(c.destination);
    o.start(t); o.stop(t + len + 0.05);
  };
  let hum = null;
  return {
    coin() { tone(1240, 0, 0.09, 0.12, 'square'); tone(1660, 0.08, 0.28, 0.12, 'square'); [523, 659, 784].forEach((f, i) => tone(f, 0.3 + i * 0.08, 0.14, 0.08, 'triangle')); },
    drop() { tone(420, 0, 0.16, 0.16, 'square', 180); },
    shut() { tone(150, 0, 0.13, 0.35, 'triangle', 60); tone(2100, 0.01, 0.05, 0.08, 'square', 900); },
    lift() { tone(500, 0, 0.12, 0.1, 'triangle', 760); tone(760, 0.11, 0.18, 0.1, 'triangle', 1050); },
    lost() { [392, 349, 294].forEach((f, i) => tone(f, i * 0.16, 0.24, 0.13, 'triangle', f * 0.92)); },
    tick() { tone(980, 0, 0.05, 0.09, 'square'); },
    win() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => { tone(f, i * 0.1, 0.22, 0.13, 'square'); tone(f / 2, i * 0.1, 0.22, 0.1, 'triangle'); }); [1568, 2093, 2637].forEach((f, i) => tone(f, 0.75 + i * 0.07, 0.4, 0.07)); },
    // The motor: v 0 (quiet) to 1
    motor(v, f = 1) {
      const c = ctx();
      if (!c) { this.stop(); return; }
      if (!hum) {
        if (v < 0.02) return;
        const o = c.createOscillator(), o2 = c.createOscillator(), l = c.createBiquadFilter(), g = c.createGain();
        o.type = 'sawtooth'; o2.type = 'square'; l.type = 'lowpass'; l.frequency.value = 520; g.gain.value = 0;
        o.connect(l); o2.connect(l); l.connect(g).connect(c.destination);
        o.start(); o2.start();
        hum = { o, o2, g };
      }
      hum.g.gain.setTargetAtTime(v * 0.05, c.currentTime, 0.04);
      hum.o.frequency.setTargetAtTime(92 * f, c.currentTime, 0.05); hum.o2.frequency.setTargetAtTime(139 * f, c.currentTime, 0.05);
    },
    stop() { if (hum) { try { hum.o.stop(); hum.o2.stop(); hum.g.disconnect(); } catch { /* gone */ } hum = null; } },
  };
}
