// 「신당의 밤」: the grandmother answers her bell (Yozi 2026-12-18: "the player
// rings the bell and a chill, or the grandmother's spirit, comes out … show it
// as a scene too, there is less horror than I thought"). A drawn scene over
// the whole screen: the candle lies over, the room goes cold, her shadow rises
// behind the paper door and writes the child's name on it with a finger.
// She is not a monster (she is helping the child leave): a shadow, no face.
// A tap skips it after the first second.
const css = `
.shm-cut { position: fixed; inset: 0; z-index: 70; background: #050404; display: grid; place-items: center; transition: opacity .5s; }
.shm-cut.out { opacity: 0; }
.shm-cut canvas { width: min(100vw, 177.8vh); height: auto; aspect-ratio: 16 / 9; display: block; }
.shm-cut p { position: absolute; left: 0; right: 0; bottom: 9%; margin: 0; text-align: center; color: #e9dcc0; font: 700 clamp(16px, 3.8vw, 28px)/1.4 'Noto Serif KR', Georgia, serif; text-shadow: 0 2px 10px #000; opacity: 0; transition: opacity .8s; padding: 0 18px; }
.shm-cut p.on { opacity: 1; }`;

const W = 640, H = 360, LEN = 9.5;
const ease = (x) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
const DOOR = { x: 190, y: 36, w: 260, h: 268 };

function scene(g, t, hanja) {
  const cold = ease((t - 1.2) / 1.6);            // the warm light drains to blue
  const rise = ease((t - 2.4) / 2.2);            // her shadow comes up behind the paper
  const arm = ease((t - 4.6) / 1.0);             // the arm lifts
  const w1 = ease((t - 5.4) / 1.2), w2 = ease((t - 6.7) / 1.2); // the two characters
  const gone = ease((t - 8.4) / 1.0);            // she sinks away; the name stays
  const flick = 0.85 + 0.15 * Math.sin(t * 23) * Math.sin(t * 7.3);
  g.fillStyle = '#070505'; g.fillRect(0, 0, W, H);
  // the room: dark wood, a floor line
  g.fillStyle = '#120c0a'; g.fillRect(0, 0, W, 304); g.fillStyle = '#0c0807'; g.fillRect(0, 304, W, 56);
  g.fillStyle = '#1d1310'; g.fillRect(0, 300, W, 5);
  // the paper door, lit from behind: warm, then moon-cold
  const r = Math.round(232 - 110 * cold), gg = Math.round(206 - 60 * cold), b = Math.round(150 + 40 * cold);
  const lum = (0.5 + 0.2 * (1 - cold)) * (cold > 0 ? 1 : flick);
  const gl = g.createRadialGradient(320, 190, 20, 320, 190, 230);
  gl.addColorStop(0, `rgba(${r},${gg},${b},${lum})`); gl.addColorStop(1, `rgba(${r},${gg},${b},${lum * 0.45})`);
  g.fillStyle = gl; g.fillRect(DOOR.x, DOOR.y, DOOR.w, DOOR.h);
  // her shadow on the paper: a bent old woman, hair in a bun with a long pin, no face
  if (rise > 0) {
    g.save();
    g.beginPath(); g.rect(DOOR.x, DOOR.y, DOOR.w, DOOR.h); g.clip();
    const sway = Math.sin(t * 0.9) * 3, y = 304 + (1 - rise) * 250 + gone * 280, x = 268 + sway;
    g.fillStyle = `rgba(8, 6, 10, ${0.86 * (1 - gone * 0.6)})`;
    g.beginPath(); // the long skirt and the stooped back
    g.moveTo(x - 78, y); g.quadraticCurveTo(x - 70, y - 120, x - 34, y - 176); g.quadraticCurveTo(x - 8, y - 196, x + 20, y - 178);
    g.quadraticCurveTo(x + 62, y - 120, x + 84, y); g.closePath(); g.fill();
    g.beginPath(); g.ellipse(x + 4, y - 206, 23, 27, 0.12, 0, 7); g.fill(); // the head, bowed
    g.beginPath(); g.arc(x - 20, y - 214, 11, 0, 7); g.fill();            // the bun
    g.lineWidth = 3; g.strokeStyle = g.fillStyle; g.beginPath(); g.moveTo(x - 40, y - 220); g.lineTo(x - 4, y - 208); g.stroke(); // the pin
    // the arm, lifting to write: thin, the finger long
    const ax = x + 30, ay = y - 160, hx = ax + 58 + 22 * (w1 + w2), hy = ay - 14 - arm * 62 + Math.sin(t * 5) * 3 * (w1 < 1 || w2 < 1 ? 1 : 0);
    if (arm > 0) { g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo(ax + 34, ay + 10 - arm * 20, hx, hy); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + 15, hy - 10); g.stroke(); }
    g.restore();
  }
  // the lattice of the door, in front of the shadow
  g.strokeStyle = '#1a110d'; g.lineWidth = 5; g.strokeRect(DOOR.x, DOOR.y, DOOR.w, DOOR.h);
  g.lineWidth = 3; g.beginPath(); g.moveTo(320, DOOR.y); g.lineTo(320, DOOR.y + DOOR.h); g.stroke();
  g.lineWidth = 1.5; g.beginPath();
  for (let i = 1; i < 8; i++) { const yy = DOOR.y + i * DOOR.h / 8; g.moveTo(DOOR.x, yy); g.lineTo(DOOR.x + DOOR.w, yy); }
  for (let i = 1; i < 6; i++) { if (i === 3) continue; const xx = DOOR.x + i * DOOR.w / 6; g.moveTo(xx, DOOR.y); g.lineTo(xx, DOOR.y + DOOR.h); }
  g.stroke();
  // the name, written wet on the paper from behind: it shows through, dark, and runs a little
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = "700 62px 'Noto Serif KR', 'Noto Serif CJK KR', serif";
  [[w1, 392], [w2, 392]].forEach(([a, x], i) => {
    if (a <= 0) return;
    const y = 112 + i * 92;
    g.save(); g.beginPath(); g.rect(x - 40, y - 40, 80, 80 * a); g.clip(); // (top to bottom, as a brush goes)
    g.fillStyle = 'rgba(20, 8, 8, .9)'; g.fillText(hanja[i] || '', x, y);
    g.restore();
    g.fillStyle = 'rgba(20, 8, 8, .55)'; g.fillRect(x - 9 + i * 14, y + 30, 2, 26 * ease((t - 6 - i * 1.3) / 2.5)); // a drip
  });
  // the candle, bottom left: the flame lies over towards the door, then gutters blue
  g.fillStyle = '#d9d2c2'; g.fillRect(84, 250, 14, 54); g.fillStyle = '#3a2a1c'; g.fillRect(74, 304, 34, 6);
  const lean = ease((t - 0.5) / 0.8) * 26, fh = 24 * (1 - 0.55 * cold) * flick;
  g.fillStyle = cold > 0.5 ? '#9fb8e8' : '#f6b24a';
  g.beginPath(); g.moveTo(86, 250); g.quadraticCurveTo(91 + lean * 0.6, 250 - fh * 0.5, 91 + lean, 250 - fh); g.quadraticCurveTo(96 + lean * 0.5, 250 - fh * 0.4, 96, 250); g.fill();
  const cg = g.createRadialGradient(91, 240, 2, 91, 240, 90 * (1 - 0.5 * cold)); cg.addColorStop(0, cold > 0.5 ? 'rgba(140,170,230,.28)' : 'rgba(246,178,74,.32)'); cg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = cg; g.fillRect(0, 130, 220, 200);
  // breath of cold along the floor
  if (cold > 0) { g.fillStyle = `rgba(170, 190, 230, ${0.07 * cold})`; for (let i = 0; i < 7; i++) { const x = ((i * 97 + t * 26) % 760) - 60; g.beginPath(); g.ellipse(x, 322 + (i % 3) * 9, 70, 9, 0, 0, 7); g.fill(); } }
  // the edges close in
  const v = g.createRadialGradient(320, 180, 150, 320, 180, 380); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${0.55 + 0.3 * cold})`);
  g.fillStyle = v; g.fillRect(0, 0, W, H);
}

// hanja: the two characters she writes; say: one line under it; sfx: the game's little sounds; done(): once, when over.
let playing = null;
export function playGranny(hanja, say, sfx, done) {
  if (playing) playing();
  if (typeof document === 'undefined') { done?.(); return; }
  if (!document.getElementById('shm-cut-css')) { const s = document.createElement('style'); s.id = 'shm-cut-css'; s.textContent = css; document.head.append(s); }
  const box = document.createElement('div'), cv = document.createElement('canvas'), line = document.createElement('p');
  box.className = 'shm-cut'; cv.width = W; cv.height = H; line.textContent = say || '';
  box.append(cv, line);
  document.body.append(box);
  const g = cv.getContext('2d'), t0 = performance.now();
  let over = false, raf = 0;
  const cues = [[1.2, 'bump'], [5.4, 'tock'], [6.7, 'tock']];
  const end = () => { if (over) return; over = true; playing = null; cancelAnimationFrame(raf); box.classList.add('out'); setTimeout(() => box.remove(), 520); done?.(); };
  const step = () => {
    const t = (performance.now() - t0) / 1000;
    g.save(); scene(g, Math.min(t, LEN), hanja); g.restore();
    while (cues.length && t >= cues[0][0]) sfx?.[cues.shift()[1]]?.();
    if (t > 7.6) line.classList.add('on');
    if (t >= LEN + 1.6) end(); else raf = requestAnimationFrame(step);
  };
  box.onclick = () => { if (performance.now() - t0 > 1000) end(); };
  playing = end;
  setTimeout(end, (LEN + 4) * 1000); // (a hidden tab draws no frames: never stuck)
  step();
}
export const __scene = scene; // (tests and previews draw single frames)
