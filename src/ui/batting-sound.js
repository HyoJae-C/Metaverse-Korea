// The batting cage's sounds, made with Web Audio (nothing to download).
// sfx: the game's Sfx (core/music.js): its switch and its audio context.
export function battingSound(sfx) {
  const ctx = () => { try { return sfx?.on === false ? null : sfx?._ctx?.() || null; } catch { return null; } };
  let hiss = null, crowd = null; // crowd: a quiet murmur that swells for a home run
  const noise = (c) => {
    if (hiss?.sampleRate !== c.sampleRate) { hiss = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = c.createBufferSource();
    s.buffer = hiss;
    return s;
  };
  const burst = (freq, q, vol, len, type = 'bandpass') => {
    const c = ctx();
    if (!c) return;
    const t = c.currentTime, n = noise(c), f = c.createBiquadFilter(), g = c.createGain();
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    n.connect(f).connect(g).connect(c.destination);
    n.start(t); n.stop(t + len);
  };
  const tone = (a, b, vol, len, type = 'sine', wait = 0) => {
    const c = ctx();
    if (!c) return;
    const t = c.currentTime + wait, o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g).connect(c.destination);
    o.start(t); o.stop(t + len);
  };
  return {
    crack(q) { burst(1500 + q * 1300, 1.1, 0.9, 0.09); tone(1050 + q * 500, 420, 0.55, 0.07, 'triangle'); tone(170, 60, 0.5 * q, 0.16); },
    tick() { burst(3200, 3, 0.35, 0.05); },
    whoosh() { burst(900, 0.8, 0.22, 0.16); },
    mitt() { burst(420, 0.8, 0.9, 0.1, 'lowpass'); tone(150, 70, 0.5, 0.09); },
    thud() { burst(260, 0.7, 0.6, 0.14, 'lowpass'); },
    homerun() { tone(1568, 1560, 0.35, 0.9); tone(2093, 2080, 0.25, 1.1, 'sine', 0.09); [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.14, i === 3 ? 0.5 : 0.15, 'square', i * 0.12)); },
    roar(vol, len) {
      const c = ctx();
      if (!c) return;
      if (!crowd) {
        const n = noise(c), f = c.createBiquadFilter(), g = c.createGain();
        f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 0.5;
        g.gain.value = 0.0001; n.loop = true;
        n.connect(f).connect(g).connect(c.destination); n.start();
        crowd = { n, g };
      }
      const t = c.currentTime, v = crowd.g.gain;
      v.cancelScheduledValues(t); v.setValueAtTime(v.value, t); v.linearRampToValueAtTime(vol, t + 0.5); v.linearRampToValueAtTime(0.0001, t + len);
    },
    stop() { if (crowd) { crowd.n.stop(); crowd.g.disconnect(); crowd = null; } },
  };
}
