// The pictures on two level rewards (core/level-rewards.js): Gyeongbokgung on
// the Lv 20 fan and the Lv 1 welcome postcard. Drawn on a canvas, no image
// files; downloaded the first time one of the two is built.
//   ART[name](ctx, w, h)

const grad = (c, x0, y0, x1, y1, stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([at, col]) => g.addColorStop(at, col)); return g; };
const blob = (c, pts, fill) => { c.beginPath(); c.moveTo(...pts[0]); for (const p of pts.slice(1)) { if (p.length === 2) c.lineTo(...p); else c.quadraticCurveTo(...p); } c.closePath(); c.fillStyle = fill; c.fill(); };
// Always the same "random" numbers, so everyone's card is the same.
const dice = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

// A tiled roof seen from the front. x: middle, y: the eaves; w: eaves, r:
// ridge, h: height. gable: a hip-and-gable roof (팔작), else the lower
// storey's skirt. The corners lift, the eaves sag a little between them.
function roof(c, x, y, w, r, h, { tile = '#4a5560', line = '#6d7a86', ridge = '#e9e6dc', under = '#3f8f7d', gable = false, lift = h * 0.22 } = {}) {
  const half = w / 2, k = r / 2, side = (s) => (gable
    ? [[x + s * (k + w * 0.035), y - h * 0.5], [x + s * (k + w * 0.09), y - h * 0.16, x + s * half, y - lift]]
    : [[x + s * (k + (half - k) * 0.35), y - h * 0.22, x + s * half, y - lift]]);
  blob(c, [[x - half * 0.86, y - lift * 0.3], [x, y + lift * 0.75, x + half * 0.86, y - lift * 0.3], [x + half * 0.78, y + h * 0.1], [x - half * 0.78, y + h * 0.1]], under); // the painted eaves (단청)
  c.beginPath();
  c.moveTo(x - k, y - h); c.lineTo(x + k, y - h);
  for (const p of side(1)) { if (p.length === 2) c.lineTo(...p); else c.quadraticCurveTo(...p); }
  c.quadraticCurveTo(x, y + lift * 0.9, x - half, y - lift);
  const left = side(-1);
  if (gable) { c.quadraticCurveTo(x - (k + w * 0.09), y - h * 0.16, ...left[0]); } else c.quadraticCurveTo(x - (k + (half - k) * 0.35), y - h * 0.22, x - k, y - h);
  c.closePath();
  c.fillStyle = tile; c.fill();
  c.save(); c.clip();
  c.strokeStyle = line; c.lineWidth = Math.max(1, w * 0.006);
  const n = Math.round(w / Math.max(5, w * 0.032));
  for (let i = 1; i < n; i++) { const u = (i / n) * 2 - 1; c.beginPath(); c.moveTo(x + u * k, y - h); c.quadraticCurveTo(x + u * (k + (half - k) * 0.3), y - h * 0.3, x + u * half, y + lift); c.stroke(); }
  c.restore();
  // The white plastered ridges of a palace hall.
  c.strokeStyle = ridge; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = Math.max(1.5, h * 0.09);
  c.beginPath(); c.moveTo(x - k, y - h); c.quadraticCurveTo(x, y - h * 0.96, x + k, y - h); c.stroke();
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * k, y - h); for (const p of side(s)) { if (p.length === 2) c.lineTo(...p); else c.quadraticCurveTo(...p); } c.stroke(); }
}

// One storey between two roofs: red posts, five bays, green lattice doors.
function storey(c, x, y, w, h) {
  c.fillStyle = '#7d3426'; c.fillRect(x - w / 2, y - h, w, h);
  const bay = w / 5;
  for (let i = 0; i < 5; i++) {
    const bx = x - w / 2 + i * bay;
    c.fillStyle = '#4f9a83'; c.fillRect(bx + bay * 0.14, y - h * 0.84, bay * 0.72, h * 0.84);
    c.strokeStyle = '#f0dca8'; c.lineWidth = Math.max(0.8, bay * 0.03);
    for (let j = 1; j < 4; j++) { c.beginPath(); c.moveTo(bx + bay * (0.14 + 0.18 * j), y - h * 0.84); c.lineTo(bx + bay * (0.14 + 0.18 * j), y); c.stroke(); }
  }
  c.fillStyle = '#a63d2c';
  for (let i = 0; i <= 5; i++) c.fillRect(x - w / 2 + i * bay - bay * 0.07, y - h, bay * 0.14, h);
}

// Geunjeongjeon from the front: a two-tier stone terrace with its steps, five
// bays, two storeys under a skirt roof and a hip-and-gable roof (as the
// palace's own model, core/palace-model.js `throne`).
function geunjeongjeon(c, x, y, w) {
  const u = w / 100;
  for (const [tw, ty, th] of [[100, 0, 8], [84, -8, 7]]) {
    c.fillStyle = '#d9d3c4'; c.fillRect(x - tw / 2 * u, y + (ty - th) * u, tw * u, th * u);
    c.fillStyle = '#b9b2a2'; c.fillRect(x - tw / 2 * u, y + (ty - th) * u, tw * u, 1.4 * u);
    c.fillStyle = '#efeadd'; for (let i = 0; i <= 14; i++) c.fillRect(x + (-tw / 2 + i * tw / 14 - 0.5) * u, y + (ty - th - 3.4) * u, 1.1 * u, 3.6 * u); // the railing
    c.fillRect(x - tw / 2 * u, y + (ty - th - 3) * u, tw * u, 0.9 * u);
  }
  blob(c, [[x - 7 * u, y - 18 * u], [x + 7 * u, y - 18 * u], [x + 9 * u, y], [x - 9 * u, y]], '#efeadd');
  c.fillStyle = '#c4bdad'; for (let i = 1; i < 9; i++) c.fillRect(x - 9 * u, y - i * 2 * u, 18 * u, 0.6 * u);
  c.fillStyle = '#d9d3c4'; c.fillRect(x - 2.4 * u, y - 18 * u, 4.8 * u, 18 * u); // the carved slab between the steps
  storey(c, x, y - 15 * u, 58 * u, 15 * u);
  roof(c, x, y - 30 * u, 78 * u, 50 * u, 12 * u);
  storey(c, x, y - 40 * u, 44 * u, 8 * u);
  roof(c, x, y - 48 * u, 68 * u, 34 * u, 20 * u, { gable: true, lift: 4.4 * u });
  c.fillStyle = '#22201d'; c.fillRect(x - 4 * u, y - 48.4 * u, 8 * u, 5 * u); // the name board
  c.strokeStyle = '#e0b04a'; c.lineWidth = 0.8 * u; c.strokeRect(x - 4 * u, y - 48.4 * u, 8 * u, 5 * u);
}

// A folk-painting cloud: a row of curls on a flat foot.
function cloud(c, x, y, r, fill, edge) {
  c.fillStyle = fill; c.strokeStyle = edge; c.lineWidth = r * 0.09;
  c.beginPath(); c.moveTo(x - r * 2.1, y); c.arc(x - r * 1.3, y - r * 0.15, r * 0.62, Math.PI, Math.PI * 1.85); c.arc(x, y - r * 0.4, r * 0.85, Math.PI * 1.1, Math.PI * 1.9); c.arc(x + r * 1.3, y - r * 0.12, r * 0.6, Math.PI * 1.2, 0); c.closePath(); c.fill(); c.stroke();
}
function pine(c, x, y, s) {
  c.strokeStyle = '#6b4a34'; c.lineWidth = s * 0.13; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + s * 0.22, y - s * 0.5, x - s * 0.05, y - s * 1.1); c.stroke();
  for (const [dx, dy, r] of [[-0.35, -0.72, 0.42], [0.36, -0.88, 0.38], [-0.05, -1.22, 0.46]]) { c.fillStyle = '#2f7a55'; c.beginPath(); c.ellipse(x + dx * s, y + dy * s, r * s, r * s * 0.45, 0, 0, 7); c.fill(); c.fillStyle = '#4b9a6a'; c.beginPath(); c.ellipse(x + dx * s, y + dy * s - r * s * 0.12, r * s * 0.8, r * s * 0.24, 0, 0, 7); c.fill(); }
}

// The Lv 20 fan: Geunjeongjeon under Bugaksan, like a folk painting on hanji.
function fan(c, w, h) {
  c.fillStyle = grad(c, 0, 0, 0, h, [[0, '#f9e3bd'], [0.45, '#fdf4df'], [1, '#f6ead0']]); c.fillRect(0, 0, w, h);
  c.fillStyle = '#e4573d'; c.beginPath(); c.arc(w * 0.72, h * 0.2, w * 0.062, 0, 7); c.fill();
  blob(c, [[0, h * 0.62], [w * 0.1, h * 0.42, w * 0.24, h * 0.46], [w * 0.34, h * 0.5, w * 0.5, h * 0.6], [w, h * 0.62], [w, h * 0.7], [0, h * 0.7]], '#a9c9c0'); // Inwangsan, low on the left
  blob(c, [[w * 0.1, h * 0.7], [w * 0.27, h * 0.44, w * 0.37, h * 0.2], [w * 0.42, h * 0.13, w * 0.48, h * 0.2], [w * 0.64, h * 0.42, w, h * 0.7]], grad(c, 0, h * 0.1, 0, h * 0.62, [[0, '#4f8f86'], [1, '#a5cdb6']])); // Bugaksan
  c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = w * 0.008; c.lineCap = 'round';
  for (const [x0, y0, x1, y1] of [[0.4, 0.21, 0.32, 0.38], [0.43, 0.2, 0.44, 0.32], [0.46, 0.22, 0.6, 0.4]]) { c.beginPath(); c.moveTo(w * x0, h * y0); c.quadraticCurveTo(w * (x0 + x1) / 2 + 6, h * (y0 + y1) / 2, w * x1, h * y1); c.stroke(); }
  cloud(c, w * 0.17, h * 0.36, w * 0.055, '#fffaf0', '#d9b98a'); cloud(c, w * 0.8, h * 0.4, w * 0.06, '#fffaf0', '#d9b98a');
  c.fillStyle = '#e9d9b4'; c.fillRect(0, h * 0.79, w, h * 0.21);
  pine(c, w * 0.12, h * 0.82, w * 0.12); pine(c, w * 0.89, h * 0.82, w * 0.12);
  geunjeongjeon(c, w * 0.5, h * 0.84, w * 0.74);
  c.fillStyle = '#dccaa0'; blob(c, [[w * 0.44, h * 0.84], [w * 0.56, h * 0.84], [w * 0.64, h], [w * 0.36, h]], '#dccaa0'); // the path up the courtyard
}

// ---- The welcome postcard ----
const TILE = { tile: '#3a3f4a', line: '#5b6270', ridge: '#8b93a0', under: '#7a4630' };
const WORD = '900 %px Nunito, "Arial Black", system-ui, sans-serif';
// Big letters with a thick side, like the names on old travel postcards.
function bigWord(c, text, x, y, size, face, side, edge, depth) {
  c.font = WORD.replace('%', size); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
  c.strokeStyle = side; c.fillStyle = side; c.lineWidth = size * 0.1;
  for (let i = depth; i > 0; i--) { c.strokeText(text, x + i, y + i); }
  c.strokeStyle = edge; c.strokeText(text, x, y);
  c.fillStyle = face; c.fillText(text, x, y);
}
function city(c, w, y, seed, col, lit, min, max) {
  const r = dice(seed);
  for (let x = -5; x < w;) {
    const bw = 14 + r() * 26, bh = min + r() * (max - min);
    c.fillStyle = col; c.fillRect(x, y - bh, bw, bh + 2);
    if (lit) { c.fillStyle = lit; for (let wy = y - bh + 6; wy < y - 4; wy += 9) for (let wx = x + 4; wx < x + bw - 4; wx += 7) if (r() > 0.45) c.fillRect(wx, wy, 3, 4); }
    x += bw + r() * 5;
  }
}
function namsan(c, x, y, w, h, col, tower) {
  blob(c, [[x - w / 2, y], [x - w * 0.25, y - h * 0.9, x, y - h], [x + w * 0.25, y - h * 0.9, x + w / 2, y]], col);
  c.fillStyle = tower; c.fillRect(x - 2, y - h * 1.95, 4, h); c.fillRect(x - 0.8, y - h * 2.3, 1.6, h * 0.4);
  blob(c, [[x - 9, y - h * 1.6], [x + 9, y - h * 1.6], [x + 6, y - h * 1.42], [x - 6, y - h * 1.42]], tower);
}
// A row of hanok along the bottom, their lit paper windows under the eaves.
function hanok(c, x, y, w, win) {
  c.fillStyle = '#5b3827'; c.fillRect(x - w * 0.38, y, w * 0.76, w * 0.3);
  for (let i = 0; i < 4; i++) { const wx = x - w * 0.34 + i * w * 0.175; c.fillStyle = win; c.fillRect(wx, y + w * 0.06, w * 0.145, w * 0.2); c.strokeStyle = '#5b3827'; c.lineWidth = 1.2; c.strokeRect(wx + w * 0.048, y + w * 0.06, w * 0.048, w * 0.2); c.beginPath(); c.moveTo(wx, y + w * 0.15); c.lineTo(wx + w * 0.145, y + w * 0.15); c.stroke(); }
  roof(c, x, y + w * 0.04, w, w * 0.56, w * 0.24, { ...TILE, gable: true, lift: w * 0.06 });
}
function stamp(c, x, y, s, bg, ink) {
  c.save(); c.translate(x, y); c.rotate(0.06);
  c.fillStyle = '#fffdf6'; c.fillRect(-s * 0.5, -s * 0.6, s, s * 1.2); c.fillStyle = bg; c.fillRect(-s * 0.41, -s * 0.51, s * 0.82, s * 1.02);
  c.fillStyle = ink; c.beginPath(); c.arc(0, -s * 0.08, s * 0.24, 0, 7); c.fill();
  c.font = `800 ${s * 0.2}px Nunito, system-ui, sans-serif`; c.textAlign = 'center'; c.fillText('MODU', 0, s * 0.4);
  c.restore();
}

// A: sunset over the tiled roofs, big old travel-postcard letters.
function sunset(c, w, h) {
  c.fillStyle = grad(c, 0, 0, 0, h, [[0, '#54407f'], [0.3, '#c85b7c'], [0.55, '#f7965a'], [0.75, '#ffd27a']]); c.fillRect(0, 0, w, h);
  c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(w * 0.3, h * 0.56, h * 0.17, 0, 7); c.fill();
  c.fillStyle = 'rgba(255,225,170,.4)'; for (const [x, y, l] of [[0.12, 0.5, 0.3], [0.5, 0.44, 0.24], [0.66, 0.53, 0.28]]) { c.beginPath(); c.ellipse(w * x, h * y, w * l / 2, 3.5, 0, 0, 7); c.fill(); }
  namsan(c, w * 0.76, h * 0.74, w * 0.6, h * 0.16, '#9a4a6c', '#7a3a60');
  city(c, w, h * 0.76, 11, '#7a3d63', '#ffcf7d', 18, 62);
  blob(c, [[0, h * 0.75], [w * 0.3, h * 0.7, w * 0.6, h * 0.76], [w * 0.85, h * 0.8, w, h * 0.74], [w, h], [0, h]], '#4a2b46');
  for (const [x, y, s] of [[0.36, 0.79, 0.23], [0.66, 0.8, 0.25], [0.12, 0.84, 0.32], [0.88, 0.85, 0.33], [0.49, 0.87, 0.36]]) hanok(c, w * x, h * y, w * s, '#ffd98a');
  bigWord(c, 'SEOUL', w * 0.49, h * 0.37, h * 0.3, '#fff3d2', '#8e2f4c', '#d9483b', 7);
  stamp(c, w * 0.925, h * 0.13, h * 0.13, '#e4573d', '#fff3d2');
}
// B: a blue night, the full moon, lanterns over a hanok lane.
function night(c, w, h) {
  c.fillStyle = grad(c, 0, 0, 0, h, [[0, '#101b46'], [0.6, '#2b4a8c'], [1, '#5c7fc0']]); c.fillRect(0, 0, w, h);
  const r = dice(7); c.fillStyle = '#fff6d8'; for (let i = 0; i < 70; i++) { c.globalAlpha = 0.35 + r() * 0.6; c.beginPath(); c.arc(r() * w, r() * h * 0.5, 0.7 + r() * 1.3, 0, 7); c.fill(); } c.globalAlpha = 1;
  const g = c.createRadialGradient(w * 0.24, h * 0.3, h * 0.1, w * 0.24, h * 0.3, h * 0.42); g.addColorStop(0, 'rgba(255,240,190,.55)'); g.addColorStop(1, 'rgba(255,240,190,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = '#fff2c4'; c.beginPath(); c.arc(w * 0.24, h * 0.3, h * 0.15, 0, 7); c.fill();
  c.fillStyle = 'rgba(226,200,140,.5)'; for (const [x, y, s] of [[0.21, 0.26, 0.03], [0.265, 0.33, 0.042], [0.235, 0.37, 0.02]]) { c.beginPath(); c.arc(w * x, h * y, h * s, 0, 7); c.fill(); }
  namsan(c, w * 0.72, h * 0.72, w * 0.62, h * 0.16, '#1d3468', '#dfe9ff');
  city(c, w, h * 0.74, 23, '#17284f', '#ffd98a', 16, 54);
  c.fillStyle = '#142143'; c.fillRect(0, h * 0.73, w, h);
  for (const [x, y, s] of [[0.32, 0.78, 0.25], [0.7, 0.78, 0.26], [0.08, 0.84, 0.36], [0.92, 0.84, 0.36], [0.5, 0.88, 0.34]]) hanok(c, w * x, h * y, w * s, '#ffe08f');
  // A string of silk lanterns across the top (청사초롱: red over blue).
  c.strokeStyle = '#d8b777'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, h * 0.02); c.quadraticCurveTo(w / 2, h * 0.17, w, h * 0.02); c.stroke();
  for (let i = 0; i < 7; i++) { const u = (i + 0.5) / 7, x = u * w, y = h * (0.02 + 0.3 * u * (1 - u)) + 5, s = h * 0.032; const gl = c.createRadialGradient(x, y + s * 1.6, 1, x, y + s * 1.6, s * 4); gl.addColorStop(0, 'rgba(255,190,110,.5)'); gl.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = gl; c.fillRect(x - s * 4, y - s * 3, s * 8, s * 9); c.fillStyle = '#ef4f45'; c.fillRect(x - s, y, s * 2, s * 1.7); c.fillStyle = '#3f74d8'; c.fillRect(x - s, y + s * 1.7, s * 2, s * 1.3); }
  c.save(); c.translate(w * 0.66, h * 0.4); c.rotate(-0.07); bigWord(c, 'Seoul', 0, 0, h * 0.23, '#fff6dc', '#0c1638', '#ef4f45', 4); c.restore();
}
// C: a spring day by the Han River, cherry blossom and a bridge.
function spring(c, w, h) {
  c.fillStyle = grad(c, 0, 0, 0, h * 0.7, [[0, '#6cc7ea'], [1, '#e6f7f3']]); c.fillRect(0, 0, w, h);
  c.fillStyle = '#fffdf8'; for (const [x, y, s] of [[0.2, 0.42, 20], [0.5, 0.46, 18], [0.5, 0.08, 14]]) { c.beginPath(); for (const [dx, dy, k] of [[-1.2, 0.2, 0.7], [0, -0.2, 1], [1.2, 0.2, 0.75]]) { c.moveTo(w * x + dx * s, h * y); c.arc(w * x + dx * s, h * y + dy * s, s * k, 0, 7); } c.fill(); }
  namsan(c, w * 0.8, h * 0.62, w * 0.6, h * 0.12, '#7cc089', '#5d7fa3');
  city(c, w, h * 0.63, 5, '#b9cfe2', '#eef6fb', 14, 50);
  c.fillStyle = '#8fce86'; c.fillRect(0, h * 0.615, w, h * 0.03);
  c.fillStyle = grad(c, 0, h * 0.64, 0, h, [[0, '#4fb0dc'], [1, '#2c86c4']]); c.fillRect(0, h * 0.64, w, h * 0.36);
  c.strokeStyle = '#ef6a4c'; c.lineWidth = 5; for (let i = 0; i < 4; i++) { const x = w * (i + 0.5) / 4; c.beginPath(); c.ellipse(x, h * 0.685, w / 8, h * 0.1, 0, Math.PI, 0); c.stroke(); c.lineWidth = 1.6; for (let j = -3; j < 4; j++) { const dx = j * w / 30; c.beginPath(); c.moveTo(x + dx, h * 0.685); c.lineTo(x + dx, h * (0.685 - 0.1 * Math.sqrt(Math.max(0, 1 - (dx / (w / 8)) ** 2)))); c.stroke(); } c.lineWidth = 5; }
  c.fillStyle = '#f7f3ea'; c.fillRect(0, h * 0.68, w, 7); for (let i = 0; i <= 4; i++) c.fillRect(w * i / 4 - 5, h * 0.68, 10, h * 0.08);
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; const r = dice(3); for (let i = 0; i < 26; i++) { const x = r() * w, y = h * (0.78 + r() * 0.2); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 12 + r() * 20, y); c.stroke(); }
  c.fillStyle = '#ffd23f'; c.beginPath(); c.ellipse(w * 0.72, h * 0.875, 27, 12, 0, 0, 7); c.fill(); c.beginPath(); c.arc(w * 0.72 + 17, h * 0.845, 12, 0, 7); c.fill(); c.fillStyle = '#ef7f2f'; c.beginPath(); c.ellipse(w * 0.72 + 31, h * 0.85, 7, 3.5, 0, 0, 7); c.fill(); c.fillStyle = '#3b2f26'; c.beginPath(); c.arc(w * 0.72 + 21, h * 0.835, 1.9, 0, 7); c.fill(); // a duck boat
  for (const s of [-1, 1]) { // blossom in both top corners
    c.save(); if (s > 0) { c.translate(w, 0); c.scale(-1, 1); }
    c.strokeStyle = '#7a4f3a'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-6, h * 0.03); c.quadraticCurveTo(w * 0.1, h * 0.06, w * 0.2, h * 0.16); c.stroke(); c.lineWidth = 3.5; c.beginPath(); c.moveTo(w * 0.05, h * 0.05); c.quadraticCurveTo(w * 0.07, h * 0.16, w * 0.06, h * 0.27); c.stroke();
    const q = dice(17 + s); for (let i = 0; i < 46; i++) { const u = q(), top = q() > 0.35, x = (top ? u * w * 0.23 : w * 0.06 + (q() - 0.5) * 26), y = (top ? h * (0.03 + u * 0.13) : h * (0.05 + u * 0.24)) + (q() - 0.5) * 26, k = 5 + q() * 4; c.fillStyle = q() > 0.5 ? '#ffc4d8' : '#ffdfe9'; for (let a = 0; a < 5; a++) { c.beginPath(); c.arc(x + Math.cos(a * 1.257) * k * 0.7, y + Math.sin(a * 1.257) * k * 0.7, k * 0.55, 0, 7); c.fill(); } c.fillStyle = '#f08aa9'; c.beginPath(); c.arc(x, y, k * 0.28, 0, 7); c.fill(); }
    c.restore();
  }
  bigWord(c, 'SEOUL', w * 0.5, h * 0.36, h * 0.23, '#ffffff', '#2c6fa8', '#ff6f91', 5);
}

export const ART = { fan, sunset, night, spring };
