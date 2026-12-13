// 「금비밀 박사의 비밀서재」: the moments when the doctor's house answers
// (Yozi 2026-12-14: "when something works, show it as a little story, like
// the clinic does; when the study's door opens, say"). A short drawn scene
// over the whole screen: the bookcase turning, the fireback going down, a
// book taking me in, the studio's shutter, the torn page flying home, the
// auctioneer's crate, the doctor walking out of his manuscript. A tap skips.
// Everyone in the team sees the same scene (game/escape-study-ui.js plays it).
const css = `
.sd-cut { position: fixed; inset: 0; z-index: 70; background: #0d0a08; display: grid; place-items: center; transition: opacity .35s; }
.sd-cut.out { opacity: 0; }
.sd-cut canvas { width: min(100vw, 177.8vh); height: auto; aspect-ratio: 16 / 9; display: block; }
.sd-cut p { position: absolute; left: 0; right: 0; bottom: 11%; margin: 0; text-align: center; color: #fff3d6; font: 700 clamp(17px, 4vw, 30px)/1.35 Georgia, 'Noto Serif KR', serif; text-shadow: 0 2px 8px #000; opacity: 0; transition: opacity .4s; padding: 0 18px; }
.sd-cut p.on { opacity: 1; }`;

const W = 640, H = 360;
const ease = (x) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
const BOOKS = ['#b5302a', '#2f4f9a', '#2f6a4a', '#d9a82e', '#d9742a', '#6a3f8a', '#3a3a40', '#7a5a2a'];
function wall(g, top = '#33443b', low = '#3b2617') {
  g.fillStyle = top; g.fillRect(0, 0, W, H); g.fillStyle = low; g.fillRect(0, 250, W, 110);
  g.fillStyle = '#7d5532'; g.fillRect(0, 246, W, 5); g.fillStyle = '#4a321f'; g.fillRect(0, 318, W, 42);
}
function shelves(g, x, y, w, h, squeeze = 1) {
  const ww = w * squeeze, x0 = x + (w - ww) / 2;
  g.fillStyle = '#4a2e1a'; g.fillRect(x0 - 8, y - 8, ww + 16, h + 16); g.fillStyle = '#2a1a0e'; g.fillRect(x0, y, ww, h);
  for (let r = 0; r < 4; r++) {
    const yy = y + (r + 1) * (h / 4);
    for (let i = 0, bx = x0 + 3; bx < x0 + ww - 6; i++) { const bw = (7 + ((i * 5 + r * 3) % 6)) * squeeze, bh = 34 + ((i * 7 + r) % 5) * 5; g.fillStyle = BOOKS[(i * 3 + r) % BOOKS.length]; g.fillRect(bx, yy - 6 - bh, bw, bh); bx += bw + 1; }
    g.fillStyle = '#7d5532'; g.fillRect(x0, yy - 6, ww, 6);
  }
}
const SCENES = {
  // The bookcase turns on its post; warm light from the room behind.
  bookcase(g, t) {
    wall(g);
    const a = ease((t - 0.7) / 1.5);
    g.fillStyle = '#120c08'; g.fillRect(232, 70, 176, 250);
    if (a > 0) { const gl = g.createRadialGradient(320, 200, 10, 320, 200, 190); gl.addColorStop(0, `rgba(255, 214, 140, ${0.9 * a})`); gl.addColorStop(1, 'rgba(255, 214, 140, 0)'); g.fillStyle = gl; g.fillRect(232, 70, 176, 250); g.fillStyle = `rgba(90, 60, 30, ${a})`; g.beginPath(); g.arc(300, 230, 20, 0, 7); g.fill(); g.fillRect(297, 250, 6, 50); } // (the globe on its stand, far in)
    const shake = t < 0.7 ? Math.sin(t * 60) * 2 * (t / 0.7) : 0;
    g.save(); g.translate(shake, 0); shelves(g, 240, 78, 160, 234, Math.max(0.06, Math.cos(a * 1.45))); g.restore();
    shelves(g, 40, 78, 150, 234); shelves(g, 450, 78, 150, 234);
    if (a > 0 && a < 1) { g.fillStyle = 'rgba(255, 240, 200, .5)'; for (let i = 0; i < 14; i++) g.fillRect(250 + ((i * 53) % 140), 100 + ((i * 97 + t * 60) % 200), 2, 2); } // (dust)
  },
  // The fireback slides down; behind the ashes a cold room, something small and green.
  hearth(g, t) {
    wall(g, '#33443b');
    const a = ease((t - 0.6) / 1.6);
    g.fillStyle = '#d9d2c2'; g.fillRect(170, 90, 300, 230); g.fillStyle = '#b9b2a2'; g.fillRect(150, 74, 340, 22);
    g.fillStyle = '#0b0908'; g.fillRect(220, 140, 200, 180);
    g.fillStyle = '#1d1a18'; g.fillRect(220, 140, 200, 180); // the way through
    g.fillStyle = `rgba(160, 200, 170, ${0.5 * a})`; g.fillRect(300, 236, 40, 26); g.fillStyle = `rgba(240, 240, 220, ${a})`; g.fillRect(310, 222, 20, 14);
    g.fillStyle = '#2b2623'; g.fillRect(220, 140 + a * 180, 200, 180 * (1 - a)); // the iron plate
    g.strokeStyle = '#4a433d'; g.lineWidth = 3; if (a < 1) { g.beginPath(); g.arc(320, 230 + a * 180, 34, 0, 7); g.stroke(); }
    g.fillStyle = '#3a2a1c'; for (let i = 0; i < 5; i++) g.fillRect(240 + i * 34, 300, 26, 12 - (i % 2) * 4); // logs
    if (t < 0.6) { g.fillStyle = '#f39c3a'; g.beginPath(); g.moveTo(300, 300); g.quadraticCurveTo(320, 250 - Math.sin(t * 30) * 8, 340, 300); g.fill(); }
  },
  // A book opens and the page takes the whole screen (tint: the book's colour).
  into(g, t, tint = '#efe6cf') {
    g.fillStyle = '#1a120c'; g.fillRect(0, 0, W, H);
    const a = ease(t / 1.3), s = 1 + a * a * 9;
    g.save(); g.translate(320, 190); g.scale(s, s);
    g.fillStyle = '#5a3a22'; g.fillRect(-104, -66, 208, 132); g.fillStyle = '#efe6cf'; g.fillRect(-98, -60, 98, 120); g.fillStyle = tint; g.fillRect(0, -60, 98, 120);
    g.fillStyle = 'rgba(90, 74, 48, .5)'; for (let i = 0; i < 8; i++) g.fillRect(-88, -48 + i * 12, 78 - (i % 3) * 14, 2);
    const flip = (t * 3) % 1; g.fillStyle = '#fff8e2'; g.beginPath(); g.moveTo(0, -60); g.lineTo(98 * Math.cos(flip * Math.PI), -60 - 14 * Math.sin(flip * Math.PI)); g.lineTo(98 * Math.cos(flip * Math.PI), 60 - 14 * Math.sin(flip * Math.PI)); g.lineTo(0, 60); g.fill();
    g.restore();
    g.fillStyle = `rgba(255, 248, 226, ${ease((t - 0.8) / 0.6)})`; g.fillRect(0, 0, W, H);
    g.strokeStyle = `rgba(201, 162, 63, ${1 - a})`; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 40; i++) { const r = 20 + i * 5, q = t * 6 + i * 0.5; g.lineTo(320 + Math.cos(q) * r, 190 + Math.sin(q) * r * 0.6); } g.stroke(); // (the gold thread)
  },
  // The studio's shutter goes up at its hour; a flash from inside.
  studio(g, t) {
    g.fillStyle = '#b8b8b3'; g.fillRect(0, 0, W, H); g.fillStyle = '#8a8a86'; g.fillRect(0, 300, W, 60);
    g.fillStyle = '#6e6e6a'; g.fillRect(150, 50, 340, 250); g.fillStyle = '#2a2a28'; g.fillRect(230, 120, 180, 180);
    const a = ease((t - 0.5) / 1.4);
    g.fillStyle = '#d8d8d2'; g.beginPath(); g.arc(320, 86, 26, 0, 7); g.fill(); g.strokeStyle = '#2a2a28'; g.lineWidth = 3; g.beginPath(); g.moveTo(320, 86); g.lineTo(320, 68); g.moveTo(320, 86); g.lineTo(332, 92); g.stroke();
    g.fillStyle = '#3c3c3a'; g.fillRect(250, 210, 30, 60); g.fillRect(240, 196, 50, 22); // the camera inside
    g.fillStyle = '#9a9a95'; const h = 180 * (1 - a); g.fillRect(230, 120, 180, h); g.fillStyle = '#7c7c78'; for (let y = 120; y < 120 + h; y += 12) g.fillRect(230, y, 180, 2);
    const f = t > 2.0 ? Math.max(0, 1 - (t - 2.0) / 0.5) : 0; if (f) { g.fillStyle = `rgba(255, 255, 255, ${f})`; g.fillRect(0, 0, W, H); }
  },
  // The box opens: a torn corner of a picture flies back to its book.
  piece(g, t) {
    wall(g, '#3a2f3a');
    g.fillStyle = '#5a3a22'; g.fillRect(120, 250, 400, 14); g.fillStyle = '#3b2414'; g.fillRect(140, 264, 14, 60); g.fillRect(486, 264, 14, 60);
    g.fillStyle = '#6a4a2a'; g.fillRect(170, 214, 70, 36); g.save(); g.translate(170, 214); g.rotate(-ease(t / 0.6) * 1.1); g.fillStyle = '#7d5a34'; g.fillRect(0, -10, 70, 10); g.restore();
    g.fillStyle = '#2f6a4a'; g.fillRect(400, 232, 90, 18); g.fillStyle = '#efe6cf'; g.fillRect(404, 236, 82, 3);
    const a = ease((t - 0.6) / 1.5), x = 205 + (445 - 205) * a, y = 205 - Math.sin(a * Math.PI) * 120;
    g.save(); g.translate(x, y); g.rotate(a * 9); g.fillStyle = '#ffd98a'; g.beginPath(); g.moveTo(-12, -9); g.lineTo(12, -9); g.lineTo(12, 9); g.lineTo(-4, 9); g.closePath(); g.fill(); g.fillStyle = '#7fb36a'; g.fillRect(-8, 0, 14, 6); g.restore();
    g.fillStyle = 'rgba(255, 217, 138, .6)'; for (let i = 1; i < 6; i++) { const b = Math.max(0, a - i * 0.04), bx = 205 + 240 * b, by = 205 - Math.sin(b * Math.PI) * 120; g.fillRect(bx, by, 3, 3); }
    if (a >= 1) { const gl = g.createRadialGradient(445, 236, 2, 445, 236, 80); gl.addColorStop(0, 'rgba(255, 230, 160, .9)'); gl.addColorStop(1, 'rgba(255, 230, 160, 0)'); g.fillStyle = gl; g.fillRect(360, 150, 170, 170); }
  },
  // A knock; the auctioneer's man has left a crate. The clock is past the half.
  crate(g, t) {
    wall(g);
    g.fillStyle = '#2a1a0e'; g.fillRect(250, 60, 140, 260); g.fillStyle = '#4a2e1a'; g.fillRect(258, 68, 124, 252); g.fillStyle = '#c9a23f'; g.beginPath(); g.arc(366, 200, 6, 0, 7); g.fill();
    const k = t < 1.0 ? Math.floor(t * 5) % 2 : 0; if (k) { g.strokeStyle = '#fff3d6'; g.lineWidth = 3; for (const [x, y] of [[236, 150], [228, 180], [240, 210]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x - 18, y - 6); g.stroke(); } }
    const a = ease((t - 1.0) / 0.8);
    g.save(); g.translate(430 + (1 - a) * 260, 0);
    g.fillStyle = '#b08a55'; g.fillRect(0, 232, 130, 88); g.strokeStyle = '#7a5a2e'; g.lineWidth = 4; g.strokeRect(0, 232, 130, 88); g.beginPath(); g.moveTo(0, 232); g.lineTo(130, 320); g.moveTo(130, 232); g.lineTo(0, 320); g.stroke();
    g.fillStyle = '#efe6cf'; g.fillRect(38, 258, 54, 34); g.fillStyle = '#b5302a'; g.font = '700 20px Georgia, serif'; g.textBaseline = 'top'; g.fillText('9:00', 43, 264);
    g.restore();
  },
  // The door drawn in the manuscript opens; the doctor steps out, his lamp first.
  doctor(g, t) {
    g.fillStyle = '#15100c'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#efe6cf'; g.fillRect(160, 20, 320, 330);
    g.fillStyle = 'rgba(90, 74, 48, .35)'; for (let i = 0; i < 9; i++) { g.fillRect(180, 40 + i * 34, 60, 2); g.fillRect(400, 52 + i * 34, 60, 2); }
    const d = ease(t / 1.0), a = ease((t - 1.0) / 1.0), out = ease((t - 1.8) / 1.4);
    g.strokeStyle = '#5a4a30'; g.lineWidth = 4; g.setLineDash([900]); g.lineDashOffset = 900 * (1 - d); g.beginPath(); g.moveTo(262, 320); g.lineTo(262, 110); g.quadraticCurveTo(320, 60, 378, 110); g.lineTo(378, 320); g.stroke(); g.setLineDash([]);
    if (a > 0) {
      const gl = g.createLinearGradient(262, 0, 378, 0); gl.addColorStop(0, `rgba(255, 214, 140, ${a})`); gl.addColorStop(1, `rgba(255, 240, 200, ${a})`);
      g.fillStyle = gl; g.beginPath(); g.moveTo(262, 320); g.lineTo(262, 110); g.quadraticCurveTo(320, 60, 378, 110); g.lineTo(378, 320); g.fill();
      g.fillStyle = `rgba(255, 214, 140, ${0.25 * a})`; g.beginPath(); g.moveTo(262, 320); g.lineTo(378, 320); g.lineTo(520, 360); g.lineTo(120, 360); g.fill();
    }
    if (out > 0) { // an old man, round glasses, a cardigan, a lamp held up
      const s = 0.55 + out * 0.6, x = 320, y = 322;
      g.save(); g.translate(x, y); g.scale(s, s);
      g.fillStyle = '#4a3a2c'; g.fillRect(-22, -92, 44, 62); g.fillStyle = '#2d2a30'; g.fillRect(-18, -32, 15, 32); g.fillRect(3, -32, 15, 32);
      g.fillStyle = '#e9c9a4'; g.beginPath(); g.arc(0, -112, 22, 0, 7); g.fill(); g.fillStyle = '#e8e4dc'; g.beginPath(); g.arc(0, -120, 23, Math.PI, 0); g.fill(); g.fillRect(-23, -121, 7, 14); g.fillRect(16, -121, 7, 14);
      g.strokeStyle = '#2a2420'; g.lineWidth = 2.5; g.beginPath(); g.arc(-8, -110, 6, 0, 7); g.moveTo(14, -110); g.arc(8, -110, 6, 0, 7); g.moveTo(-2, -110); g.lineTo(2, -110); g.stroke();
      g.fillStyle = '#4a3a2c'; g.fillRect(22, -96, 10, 34); g.fillStyle = '#ffd98a'; g.beginPath(); g.arc(30, -104, 9 + Math.sin(t * 9), 0, 7); g.fill();
      g.restore();
    }
  },
};
const LEN = { bookcase: 3.0, hearth: 3.0, into: 1.5, studio: 2.8, piece: 2.9, crate: 2.8, doctor: 4.2 };

// kind: one of SCENES; say: one line under it (may be empty); done(): when it is over (always called once).
let playing = null;
export function playCut(kind, say, done, tint) {
  if (playing) playing(); // (never two at once)
  if (!SCENES[kind] || typeof document === 'undefined') { done?.(); return; }
  if (!document.getElementById('sd-cut-css')) { const s = document.createElement('style'); s.id = 'sd-cut-css'; s.textContent = css; document.head.append(s); }
  const box = document.createElement('div'), cv = document.createElement('canvas'), line = document.createElement('p');
  box.className = 'sd-cut'; cv.width = W; cv.height = H; line.textContent = say || '';
  box.append(cv, line);
  document.body.append(box);
  const g = cv.getContext('2d'), t0 = performance.now(), len = LEN[kind] || 2.5;
  let over = false, raf = 0;
  const end = () => { if (over) return; over = true; playing = null; cancelAnimationFrame(raf); box.classList.add('out'); setTimeout(() => box.remove(), 380); done?.(); };
  const step = () => {
    const t = (performance.now() - t0) / 1000;
    g.save(); SCENES[kind](g, Math.min(t, len), tint); g.restore();
    if (t > len * 0.25) line.classList.add('on');
    if (t >= len + (say ? 0.7 : 0)) end(); else raf = requestAnimationFrame(step);
  };
  box.onclick = () => { if (performance.now() - t0 > 500) end(); };
  playing = end;
  setTimeout(end, (len + 2) * 1000); // (a hidden tab draws no frames: never stuck)
  step();
}
export const CUT_SCENES = Object.keys(SCENES);
