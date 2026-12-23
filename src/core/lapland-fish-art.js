// Pictures of the five Lapland fish (core/lapland-fish.js), drawn on a
// canvas: the Lapland book, the catch card, the elf grandpa's stall and the
// fish tank panel. Each looks like the real fish (and like its 3D tank
// model, core/tank-species.js): the perch's bars and red fins, the
// whitefish's silver, the pike's long spotted body and duck-bill snout, the
// burbot's marbling and chin barbel, the char's red belly and white-edged fins.
const PI = Math.PI;

// One fish, nose to the right, filling w × h.
export function drawLaplandFish(g, id, w, h) {
  const k = {
    'fi-perch': { len: 0.86, hh: 0.4, back: '#55682e', belly: '#e6d777', fin: '#e0512c', tail: 'fork', snout: 0.16 },
    'fi-whitefish': { len: 0.88, hh: 0.3, back: '#4f667c', belly: '#eef2f6', fin: '#9aa7b3', tail: 'deep', snout: 0.12 },
    'fi-pike': { len: 0.94, hh: 0.2, back: '#3e5a2c', belly: '#e9e4b8', fin: '#7a7a3a', tail: 'fork', snout: 0.26 },
    'fi-burbot': { len: 0.94, hh: 0.22, back: '#5e4f2a', belly: '#d9cc9a', fin: '#6a5a34', tail: 'round', snout: 0.12 },
    'fi-char': { len: 0.9, hh: 0.3, back: '#38483f', belly: '#ea5a2a', fin: '#d8452a', tail: 'fork', snout: 0.14 },
  }[id];
  if (!k) return;
  const L = w * k.len, H = h * k.hh * 2, x0 = (w - L) / 2, cy = h / 2, x1 = x0 + L;
  const tailW = L * 0.17, bx0 = x0 + tailW; // the body from bx0 to x1
  // The outline: top and bottom curves (thick at 35% from the nose).
  const top = (t) => cy - (H / 2) * Math.sin(PI * Math.pow(t, 0.75)) * (id === 'fi-burbot' ? 1 - t * 0.35 : 1);
  const bot = (t) => cy + (H / 2) * Math.sin(PI * Math.pow(t, 0.75)) * (id === 'fi-pike' ? 0.95 : 1);
  const X = (t) => x1 - t * (x1 - bx0); // t 0 the nose, 1 the tail stalk
  const body = () => {
    g.beginPath(); g.moveTo(x1, cy);
    for (let i = 1; i <= 24; i++) { const t = i / 24; g.lineTo(X(t), Math.min(top(t), cy - H * 0.07)); }
    for (let i = 24; i >= 0; i--) { const t = i / 24; g.lineTo(X(t), Math.max(bot(t), cy + H * 0.07)); }
    g.closePath();
  };
  const fin = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
  g.save();
  g.lineJoin = 'round';
  // Tail.
  const sy = H * 0.12;
  if (k.tail === 'round') fin([[bx0 + 2, cy - sy], [x0, cy - H * 0.42], [x0 - L * 0.02, cy], [x0, cy + H * 0.42], [bx0 + 2, cy + sy]], k.fin);
  else fin([[bx0 + 2, cy - sy], [x0, cy - H * (k.tail === 'deep' ? 0.62 : 0.5)], [x0 + tailW * (k.tail === 'deep' ? 0.55 : 0.4), cy], [x0, cy + H * (k.tail === 'deep' ? 0.62 : 0.5)], [bx0 + 2, cy + sy]], k.fin);
  // Fins behind the body.
  if (id === 'fi-perch') {
    fin([[X(0.25), top(0.25) + 2], [X(0.3), top(0.3) - H * 0.42], [X(0.5), top(0.5) - H * 0.38], [X(0.55), top(0.55) + 2]], '#3b4a22'); // the spiny one
    fin([[X(0.6), top(0.6) + 2], [X(0.65), top(0.65) - H * 0.28], [X(0.8), top(0.8) - H * 0.1], [X(0.83), top(0.83) + 2]], '#6a7a3a');
    fin([[X(0.62), bot(0.62) - 2], [X(0.66), bot(0.66) + H * 0.3], [X(0.8), bot(0.8) + H * 0.1]], k.fin);
    fin([[X(0.35), bot(0.35) - 2], [X(0.4), bot(0.4) + H * 0.32], [X(0.48), bot(0.48) - 2]], k.fin);
  } else if (id === 'fi-whitefish') {
    fin([[X(0.38), top(0.38) + 2], [X(0.42), top(0.42) - H * 0.5], [X(0.55), top(0.55) + 2]], k.fin);
    fin([[X(0.82), top(0.82) + 1], [X(0.85), top(0.85) - H * 0.16], [X(0.9), top(0.9) + 1]], k.back); // the small fatty fin
    fin([[X(0.68), bot(0.68) - 2], [X(0.72), bot(0.72) + H * 0.3], [X(0.8), bot(0.8)]], k.fin);
  } else if (id === 'fi-pike') {
    fin([[X(0.7), top(0.7) + 2], [X(0.74), top(0.74) - H * 0.55], [X(0.86), top(0.86) - H * 0.2], [X(0.88), top(0.88) + 2]], k.fin); // far back, above the anal fin
    fin([[X(0.7), bot(0.7) - 2], [X(0.74), bot(0.74) + H * 0.5], [X(0.86), bot(0.86) + H * 0.2], [X(0.88), bot(0.88) - 2]], k.fin);
  } else if (id === 'fi-burbot') {
    fin([[X(0.3), top(0.3) + 2], [X(0.33), top(0.33) - H * 0.28], [X(0.4), top(0.4) + 2]], k.fin);
    fin([[X(0.45), top(0.45) + 2], [X(0.5), top(0.5) - H * 0.24], [X(0.95), top(0.95) - H * 0.2], [X(1), top(1) + 2]], k.fin); // the long second dorsal
    fin([[X(0.5), bot(0.5) - 2], [X(0.55), bot(0.55) + H * 0.22], [X(0.95), bot(0.95) + H * 0.18], [X(1), bot(1) - 2]], k.fin);
  } else if (id === 'fi-char') {
    fin([[X(0.38), top(0.38) + 2], [X(0.42), top(0.42) - H * 0.45], [X(0.55), top(0.55) + 2]], '#4c5a50');
    for (const [t, c] of [[0.36, 0.36], [0.68, 0.68]]) { // pelvic and anal fins: red, the white leading edge
      fin([[X(t), bot(t) - 2], [X(t + 0.04), bot(t + 0.04) + H * 0.36], [X(t + 0.12), bot(t + 0.12)]], k.fin);
      g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(1.5, H * 0.05); g.beginPath(); g.moveTo(X(c), bot(c) - 1); g.lineTo(X(c + 0.04), bot(c + 0.04) + H * 0.36); g.stroke();
    }
  }
  // The body: back to belly.
  body();
  const grad = g.createLinearGradient(0, cy - H / 2, 0, cy + H / 2);
  grad.addColorStop(0, k.back); grad.addColorStop(id === 'fi-char' ? 0.45 : 0.5, k.back); grad.addColorStop(id === 'fi-char' ? 0.62 : 0.85, k.belly); grad.addColorStop(1, k.belly);
  g.fillStyle = grad; g.fill();
  g.save(); body(); g.clip();
  if (id === 'fi-perch') { g.fillStyle = 'rgba(25,30,10,.55)'; for (let i = 0; i < 6; i++) { const x = X(0.28 + i * 0.11); g.beginPath(); g.moveTo(x - L * 0.025, cy - H); g.lineTo(x + L * 0.02, cy - H); g.lineTo(x + L * 0.005, cy + H * 0.15); g.lineTo(x - L * 0.03, cy + H * 0.15); g.fill(); } }
  if (id === 'fi-whitefish') { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x0, cy - H * 0.02, L, H * 0.05); }
  if (id === 'fi-pike') { g.fillStyle = '#e9e1a0'; for (let i = 0; i < 26; i++) { const t = 0.18 + (i * 0.618 % 1) * 0.78, v = ((i * 0.37) % 1) * 0.7 - 0.4; g.beginPath(); g.ellipse(X(t), cy + v * H * 0.5, L * 0.014, H * 0.05, 0, 0, PI * 2); g.fill(); } }
  if (id === 'fi-burbot') { g.fillStyle = 'rgba(30,22,8,.5)'; for (let i = 0; i < 22; i++) { const t = 0.12 + (i * 0.618 % 1) * 0.86, v = ((i * 0.41) % 1) - 0.5; g.beginPath(); g.ellipse(X(t), cy + v * H * 0.7, L * 0.03, H * 0.1, i, 0, PI * 2); g.fill(); } }
  if (id === 'fi-char') { g.fillStyle = 'rgba(255,240,220,.8)'; for (let i = 0; i < 18; i++) { const t = 0.15 + (i * 0.618 % 1) * 0.8, v = -((i * 0.37) % 1) * 0.35; g.beginPath(); g.arc(X(t), cy + v * H, Math.max(1, H * 0.035), 0, PI * 2); g.fill(); } }
  g.restore();
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = Math.max(1, h * 0.012); body(); g.stroke();
  // The head: gill line, eye, mouth (a pike's long flat snout), a burbot's barbel.
  const gx = X(k.snout + 0.12);
  g.strokeStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.moveTo(gx, top(k.snout + 0.12) + H * 0.12); g.quadraticCurveTo(gx - L * 0.03, cy, gx, bot(k.snout + 0.12) - H * 0.1); g.stroke();
  const ex = X(k.snout * 0.55), ey = cy - H * (id === 'fi-pike' ? 0.18 : 0.14), er = Math.max(2, H * (id === 'fi-pike' ? 0.09 : 0.11));
  g.fillStyle = id === 'fi-perch' ? '#e8c040' : '#f4f0e0'; g.beginPath(); g.arc(ex, ey, er, 0, PI * 2); g.fill();
  g.fillStyle = '#14141a'; g.beginPath(); g.arc(ex + er * 0.15, ey, er * 0.62, 0, PI * 2); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + er * 0.35, ey - er * 0.3, er * 0.22, 0, PI * 2); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = Math.max(1, h * 0.012);
  g.beginPath(); g.moveTo(x1, cy + H * 0.04); g.lineTo(x1 - L * (id === 'fi-pike' ? 0.14 : 0.05), cy + H * 0.08); g.stroke();
  if (id === 'fi-burbot') { g.strokeStyle = '#4a3a1a'; g.lineWidth = Math.max(1.5, h * 0.02); g.beginPath(); g.moveTo(x1 - L * 0.03, cy + H * 0.25); g.quadraticCurveTo(x1 - L * 0.02, cy + H * 0.55, x1 - L * 0.05, cy + H * 0.7); g.stroke(); }
  // Pectoral fin over the body.
  fin([[gx - L * 0.01, cy + H * 0.08], [gx - L * 0.1, cy + H * 0.28], [gx - L * 0.07, cy + H * 0.05]], id === 'fi-char' || id === 'fi-perch' ? k.fin : 'rgba(255,255,255,.35)');
  g.restore();
}

// A canvas element with the fish on it (css px; drawn at 2x).
export function laplandFishIcon(id, w = 96, h = 48, cls = '') {
  const c = document.createElement('canvas');
  c.width = w * 2; c.height = h * 2;
  c.style.width = w + 'px'; c.style.height = h + 'px';
  if (cls) c.className = cls;
  drawLaplandFish(c.getContext('2d'), id, c.width, c.height);
  return c;
}
