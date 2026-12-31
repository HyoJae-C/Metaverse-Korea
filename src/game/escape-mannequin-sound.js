// All sounds are made here, no files. Everything goes through one echo, so the mall sounds big and empty.
let ac = null, end = null, out = null, room = null, heart = 0, hum = null, dread = null, motor = null, sewing = null, soon = 6, creakAt = 0;
const running = [];
// sfx: the game's Sfx (core/music.js): its switch and its audio context.
export function wake(sfx) {
  const c = (() => { try { return sfx?.on === false ? null : sfx?._ctx?.() || null; } catch { return null; } })();
  if (!c) return;
  ac = c;
  const master = ac.createGain(), lim = ac.createDynamicsCompressor(); master.gain.value = 1.15; lim.threshold.value = -9; lim.ratio.value = 12; lim.attack.value = 0.002; lim.connect(master).connect(ac.destination);
  out = ac.createGain(); out.connect(lim); end = master;
  const len = Math.floor(ac.sampleRate * 1.9), ir = ac.createBuffer(2, len, ac.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
  const cv = ac.createConvolver(), wet = ac.createGain(); cv.buffer = ir; wet.gain.value = 0.32; room = ac.createGain(); room.connect(out); room.connect(cv); cv.connect(wet).connect(lim);
  // the buzz of a tube light, and the air of a big dark room
  hum = loop([[60, 'sawtooth'], [120.7, 'square']], 420); hum.gain.value = 0.012; const air = noise(4), f = ac.createBiquadFilter(), g = ac.createGain(); air.loop = true; f.type = 'lowpass'; f.frequency.value = 170; g.gain.value = 0.12; air.connect(f).connect(g).connect(out); air.start(); running.push(air);
  dread = loop([[55, 'sawtooth'], [58.3, 'sawtooth'], [82.4, 'triangle'], [116.9, 'sine']], 260); dread.gain.value = 0; motor = loop([[47, 'square'], [93, 'sawtooth']], 700); motor.gain.value = 0; sewing = loop([[29, 'square'], [118, 'sawtooth']], 520); sewing.gain.value = 0;
}
// The end of the room: everything that hums is stopped.
export function sleep() {
  if (!ac) return;
  for (const o of running) try { o.stop(); } catch { /* stopped already */ }
  running.length = 0; end.disconnect(); ac = null; heart = 0; soon = 6; creakAt = 0;
}
function loop(list, cut) { const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'lowpass'; f.frequency.value = cut; for (const [hz, type] of list) { const o = ac.createOscillator(); o.type = type; o.frequency.value = hz; o.connect(f); o.start(); running.push(o); } f.connect(g).connect(out); return g; }
const noise = (len) => { const b = ac.createBuffer(1, Math.ceil(ac.sampleRate * len), ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(); s.buffer = b; return s; };
const env = (t, vol, len, up = 0.002) => { const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + up); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(len, up + 0.01)); return g; };
const place = (g, pan) => { const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p).connect(room); };
function hit(t, f, vol, pan = 0, len = 0.05, q = 6) { const s = noise(len + 0.05), b = ac.createBiquadFilter(), g = env(t, vol * (1 + 0.55 * Math.sqrt(q)), len); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(g); place(g, pan); s.start(t); }
function sweep(t, f0, f1, vol, pan, len, up, q = 1.5) { const s = noise(len + 0.05), b = ac.createBiquadFilter(), g = env(t, vol * 1.5, len, up); b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + len); s.connect(b).connect(g); place(g, pan); s.start(t); }
function tone(t, f0, f1, len, vol, type = 'sine', pan = 0, up = 0.008) { const o = ac.createOscillator(), g = env(t, vol, len, up); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); o.connect(g); place(g, pan); o.start(t); o.stop(t + len + 0.05); }
const now = () => ac.currentTime, rnd = (a, b) => a + Math.random() * (b - a);
// a dry plastic joint turning: little clicks that speed up and slow down
function creak(pan, vol, len = 0.55) { let t = now(); const end = t + len, base = rnd(520, 760); let i = 0; while (t < end) { hit(t, base + 160 * Math.sin(i * 0.5), vol, pan, 0.018, 14); t += 0.018 + 0.03 * Math.abs(Math.sin(i++ * 0.21)); } }
// Far away in the mall, every so often. None of these sounds like a step (또각), so counting still works.
const FAR = [
  (p) => { for (let i = 0; i < 4; i++) hit(now() + i * rnd(0.05, 0.12), rnd(3000, 5200), 0.22, p, 0.12, 24); }, // hangers touch
  (p) => tone(now(), 1250, 890, 0.9, 0.035, 'triangle', p, 0.2), // a wheel of a clothes rack
  (p) => { for (let i = 0; i < 9; i++) hit(now() + i * 0.045, rnd(260, 700), 0.18, p, 0.08, 5); }, // the shutter, shaken by wind
  (p) => { tone(now(), 98, 71, 1.4, 0.16, 'sine', p, 0.05); hit(now(), 140, 0.6, p, 0.2, 2); }, // something heavy, upstairs
  (p) => { hit(now(), 6200, 0.2, p, 0.03, 20); hit(now() + 0.09, 6400, 0.14, p, 0.03, 20); }, // a tube light, cooling
  (p) => sweep(now(), 420, 260, 0.35, p, 1.6, 0.7, 0.8), // cloth sliding off
];
const on = (o) => Object.fromEntries(Object.entries(o).map(([k, f]) => [k, (...a) => { if (ac) f(...a); }]));
export const sound = on({
  // 또각: a heel, then a toe. side −1..1, far in metres
  step(side, far) { const t = now(), v = Math.min(1.6, 2.6 / (1 + far * 0.45)), p = side * 0.9; hit(t, 1500, v * 2.4, p, 0.05); hit(t, 260, v * 1.8, p, 0.08, 2); hit(t + 0.11, 2300, v * 1.5, p, 0.035); if (far < 3.5) setTimeout(() => creak(p, 0.5, 0.35), 260); },
  mine(near) { hit(now(), rnd(280, 360), 0.2, rnd(-0.15, 0.15), 0.05, 1.5); hit(now() + 0.05, 1900, 0.03, 0, 0.03, 2); if (near > 0.5 && Math.random() < 0.2) hit(now() + 0.1, 4200, 0.06, rnd(-1, 1), 0.1, 20); },
  // I look round and it is there, or it is closer than it was
  spot(side, close) { const t = now(); if (t < creakAt) return; creakAt = t + 5; creak(side, 0.35 + close * 0.5, 0.4 + close * 0.3); if (close > 0.35) { tone(t, 185, 174, 1.5, 0.12 * close, 'sawtooth', side, 0.03); tone(t, 196, 185, 1.5, 0.12 * close, 'sawtooth', side, 0.03); } },
  // it stands right behind me: one breath at my ear before anything happens
  breath(side) { const t = now(), p = Math.abs(side) < 0.2 ? (Math.random() < 0.5 ? -0.7 : 0.7) : side; sweep(t, 700, 1500, 0.5, p, 0.75, 0.45, 1.2); sweep(t + 0.85, 1200, 420, 0.75, p, 1, 0.15, 1); },
  curtain() { sweep(now(), 1800, 900, 0.5, 0, 0.5, 0.12, 0.8); for (let i = 0; i < 7; i++) hit(now() + 0.05 + i * 0.055, 4200 + i * 130, 0.25, -0.3 + i * 0.1, 0.05, 18); },
  torch() { const t = now(); hit(t, 2600, 1, 0.2, 0.02); hit(t + 0.06, 1700, 0.8, 0.2, 0.025); },
  pick() { const t = now(); hit(t, 900, 0.8); tone(t + 0.05, 520, 780, 0.16, 0.08, 'triangle'); },
  bell() { const t = now(); for (const [f, v, l] of [[2093, 0.2, 2.6], [4210, 0.09, 1.6], [5630, 0.05, 0.9]]) tone(t, f, f * 0.999, l, v, 'sine', 0.1, 0.002); },
  lid() { const t = now(); sweep(t, 600, 1500, 0.55, 0, 0.22, 0.08); hit(t + 0.24, 210, 1, 0.1, 0.1, 2); hit(t + 0.33, 260, 0.5, 0.15, 0.07, 2); },
  wrong() { const t = now() + 0.3; hit(t, 5200, 0.9, 0, 0.05, 3); hit(t, 180, 1.4, 0, 0.2, 1); tone(t, 110, 62, 0.7, 0.22, 'square'); for (let i = 0; i < 5; i++) hit(t + 0.1 + i * rnd(0.05, 0.13), rnd(5000, 7500), 0.25, rnd(-0.6, 0.6), 0.02, 9); },
  metal(v = 1) { const t = now(); for (let i = 0; i < 9; i++) hit(t + i * 0.055, 420 + Math.random() * 1000, 0.6 * v, rnd(-0.3, 0.3), 0.09, 9); tone(t, 74, 58, 0.5, 0.25 * v, 'triangle'); },
  pad(down) { const t = now(); hit(t, 130, 1.6, 0, 0.16, 1.5); hit(t + 0.03, 900, 0.6, 0, 0.05, 8); tone(t + 0.08, down ? 330 : 440, down ? 440 : 300, 0.22, 0.09, 'square'); },
  face(big) {
    const t = now(), len = big ? 1.5 : 1;
    // breath drawn in, then a scream that is almost a voice
    for (const f of [311, 330, 466, 494, 698, 740, 1109]) tone(t, f * 2, f * 1.86, len, 0.15, 'sawtooth', rnd(-0.5, 0.5));
    for (const [f, q] of [[950, 5], [1500, 7], [2900, 8]]) { const o = ac.createOscillator(), w = ac.createOscillator(), wg = ac.createGain(), b = ac.createBiquadFilter(), g = env(t, big ? 2.4 : 1.7, len, 0.03); o.type = 'sawtooth'; o.frequency.setValueAtTime(520, t); o.frequency.linearRampToValueAtTime(690, t + 0.15); o.frequency.exponentialRampToValueAtTime(300, t + len); w.frequency.value = 31; wg.gain.value = 60; w.connect(wg).connect(o.frequency); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; o.connect(b).connect(g); place(g, 0); o.start(t); w.start(t); o.stop(t + len + 0.1); w.stop(t + len + 0.1); }
    sweep(t, 2400, 1200, 1, 0, len * 0.7, 0.01, 0.5); tone(t, 90, 32, len, 0.8); hit(t, 90, 3, 0, 0.3, 1);
    for (let i = 0; i < 6; i++) setTimeout(() => ac && creak(rnd(-0.4, 0.4), 0.5, 0.12), 320 + i * 110); // (the head leaning over)
  },
  cloth() { sweep(now(), 900, 500, 0.5, 0.1, 0.35, 0.1, 0.8); },
  wheel() { const t = now(); tone(t, 700, 560, 0.4, 0.05, 'triangle', 0.2, 0.05); hit(t + 0.4, 300, 0.6, 0.2, 0.06, 2); },
  joint() { creak(0, 0.7, 0.22); },
  creak() { creak(rnd(-0.9, 0.9), 0.6, 0.4); },
  patter(side, far) { const t = now(), k = 1.2 / (1 + far * 0.3); for (let i = 0; i < 3; i++) hit(t + i * 0.09, 1900 + i * 200, k, side, 0.025, 5); },
  motor(k) { sewing.gain.setTargetAtTime(k ? 0.16 : 0, now(), 0.06); if (k && Math.random() < 0.35) hit(now(), 1400, 0.22, -0.15, 0.02, 6); },
  shutter(k) { motor.gain.setTargetAtTime(k ? 0.11 : 0, now(), 0.05); if (k && Math.random() < 0.25) hit(now(), rnd(600, 1500), 0.3, rnd(-0.4, 0.4), 0.05, 9); },
  // near 0..1: the heart, the buzzing light, a low string that tightens; and now and then something far off
  tick(dt, near) {
    const t = now(); hum.gain.value = 0.01 + near * near * 0.05 * (0.6 + Math.random() * 0.8); dread.gain.setTargetAtTime(near * near * 0.09, t, 0.3);
    if ((soon -= dt) < 0) { soon = rnd(7, 17) * (1 - near * 0.4); FAR[Math.floor(Math.random() * FAR.length)](rnd(-1, 1)); }
    if (near < 0.15) { heart = 0.3; return; }
    heart -= dt; if (heart > 0) return; heart = 1.15 - near * 0.65; tone(t, 64, 40, 0.16, 0.12 + near * 0.26); tone(t + 0.17, 54, 36, 0.18, 0.09 + near * 0.2);
  },
  hush() { dread.gain.setTargetAtTime(0, now(), 0.1); motor.gain.setTargetAtTime(0, now(), 0.05); },
  dawn() { [262, 330, 392, 523].forEach((f, i) => tone(now() + i * 0.16, f, f, 1.8, 0.09, 'triangle')); },
});
