// Skirts (data/skirts.js) built in code: a flared tube from the waist to the
// hem, skinned to the hips and the upper legs so it swings when you walk and
// drapes over the lap when you sit, painted with the skirt's pattern.
//
// Measured in the rig's rest pose like core/outfit-mesh.js: metres before
// PACK.scale, hips ~0.41 m up, legs at x ±0.171, toes +z, left side +x.
import * as THREE from 'three';
import { skirtById } from '../data/skirts.js';

const WAIST_Y = 0.62; // tucked just under the top's hem
const SHAPE = {
  mini: { hem: 0.3, rings: 7, waist: [0.293, 0.224], flare: [0.37, 0.31], repeat: [6, 1] },
  long: { hem: 0.13, rings: 11, waist: [0.293, 0.224], flare: [0.43, 0.36], repeat: [4, 1.5] },
  // A hanbok chima: tied high under the short jeogori, full, to the floor.
  chima: { top: 0.88, hem: 0.07, rings: 14, waist: [0.312, 0.242], flare: [0.5, 0.44], repeat: [6, 1.5] },
};
// Patterns cut closer than the usual A-line: a leather mini is nearly
// straight (only room for the thighs to swing).
const FITS = { leather: { flare: [0.335, 0.275] } };
const fitOf = (s) => (Object.hasOwn(FITS, s.pattern) ? s.pattern : null);
// The torso's bones by height (as TORSO in core/outfit-mesh.js) and its
// centre a centimetre forward of the hips.
const TORSO = [['hips', 0.5], ['spine', 0.7], ['chest', 1.02]];
const TORSO_Z = 0.01;
function torsoWeights(y) {
  if (y <= TORSO[0][1]) return [[TORSO[0][0], 1]];
  for (let i = 1; i < TORSO.length; i++) {
    const [b0, y0] = TORSO[i - 1], [b1, y1] = TORSO[i];
    if (y <= y1) { const k = (y - y0) / (y1 - y0); return [[b0, 1 - k], [b1, k]]; }
  }
  return [[TORSO[TORSO.length - 1][0], 1]];
}
// The hip joints are 0.52 m up: following the legs fades in from just
// above them to just below. On a seat the front is drawn back to LAP in
// front of them (a thigh is 0.125 m round), so it ends up just above the lap.
const LEG_TOP = [0.56, 0.46];
const LAP = 0.15;
const SEG = 48;
const PLEATS = 24;

// Points, normals, uv and bone weights of a skirt in the rig's rest pose.
// o: the outfit's shape options: a long coat (o.coat) keeps the skirt
// inside it above the coat's hem, so it only shows below.
function skirtRig(length, pleated, o = {}, fit = null) {
  const S = { ...(SHAPE[length] || SHAPE.mini), ...(fit ? FITS[fit] : {}) };
  const bulk = o.bulk || 0;
  const pos = [], sit = [], uv = [], wts = [], index = [];
  for (let i = 0; i < S.rings; i++) {
    const t = i / (S.rings - 1);
    const top = S.top ?? WAIST_Y;
    const y = top + (S.hem - top) * t;
    const k = 1 - (1 - t) ** 3; // flares quickly over the hips (room for the thighs to swing), then falls straight
    let rx = S.waist[0] + (S.flare[0] - S.waist[0]) * k;
    let rz = S.waist[1] + (S.flare[1] - S.waist[1]) * k;
    if (o.coat && y >= o.coat - 0.02) { rx = Math.min(rx, 0.285 + bulk); rz = Math.min(rz, 0.235 + bulk); }
    for (let j = 0; j <= SEG; j++) {
      const a = (j / SEG) * Math.PI * 2;
      const cx = Math.sin(a), cz = Math.cos(a); // a = 0 at the front (+z)
      let r = 1;
      if (pleated) { const f = (j / SEG) * PLEATS; r += 0.05 * t * Math.abs(2 * (f - Math.floor(f + 0.5))); }
      const px = cx * rx * r, pz = cz * rz * r + TORSO_Z * (1 - t); // (centred on the torso at the top)
      pos.push(px, y, pz);
      uv.push(j / SEG, 1 - t);
      // Below the hip joints (LEG_TOP) the skirt follows the legs: the
      // front fully (it lies on the lap when sitting), the sides and back a
      // little; each side its own leg.
      const below = Math.min(1, Math.max(0, (LEG_TOP[0] - y) / (LEG_TOP[0] - LEG_TOP[1])));
      const follow = below * (0.15 + 0.85 * Math.max(0, cz));
      const left = 0.5 + 0.5 * cx;
      // Sitting (the 'sit' morph): the thighs turn forward about the hip
      // joints, which lifts whatever follows them by its distance in front
      // of the joint. Pulled back onto the thighs first, the front then
      // lies on the lap instead of standing up off it.
      const lap = pz > LAP ? LAP + (pz - LAP) * 0.1 : pz;
      sit.push(px, y, pz + (lap - pz) * below);
      // The rest is the torso's, blended along it exactly like the clothes'
      // waistband under it (core/outfit-mesh.js), so the top of the skirt
      // bends with the body when running instead of letting it through.
      const body = torsoWeights(y).map(([b, w]) => [b, w * (1 - follow)]);
      wts.push([...body, ['upperlegl', follow * left], ['upperlegr', follow * (1 - left)]]);
    }
  }
  for (let i = 0; i < S.rings - 1; i++) for (let j = 0; j < SEG; j++) {
    const a = i * (SEG + 1) + j, b = a + SEG + 1;
    index.push(a, b, a + 1, a + 1, b, b + 1);
  }
  return { pos, sit, uv, wts, index };
}

function rigGeometry(rig) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(rig.pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(rig.uv, 2));
  geo.setIndex(rig.index);
  geo.computeVertexNormals();
  return geo;
}

// ── Patterns ────────────────────────────────────────────────────────────
const hex = (c) => '#' + (c >>> 0).toString(16).padStart(6, '0');
// One fruit about 40 px across round (0, 0), on a 256 px tile.
const FRUITS = {
  strawberry(g, red) {
    g.fillStyle = red;
    g.beginPath(); g.moveTo(-16, -8); g.quadraticCurveTo(0, -16, 16, -8); g.quadraticCurveTo(14, 14, 0, 22); g.quadraticCurveTo(-14, 14, -16, -8); g.fill();
    g.fillStyle = '#ffe08a';
    for (const [x, y] of [[-7, -2], [5, -3], [-2, 6], [7, 8], [-6, 12], [1, 15]]) { g.beginPath(); g.arc(x, y, 1.6, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#3c9a48'; // the leafy cap
    g.beginPath(); g.moveTo(-15, -9);
    for (const [x, y] of [[-10, -17], [-6, -10], [0, -20], [6, -10], [10, -17], [15, -9]]) g.lineTo(x, y);
    g.quadraticCurveTo(0, -4, -15, -9); g.fill();
  },
  banana(g, yellow) {
    g.fillStyle = yellow;
    g.strokeStyle = '#d9a51a'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(-22, -10); g.quadraticCurveTo(-4, 22, 24, -2); g.quadraticCurveTo(0, 8, -16, -14); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#7a4a24'; g.fillRect(-25, -16, 7, 7); // the stem
    g.beginPath(); g.arc(24, -2, 2.5, 0, Math.PI * 2); g.fill();
  },
  apple(g, red) {
    g.fillStyle = red;
    g.beginPath(); g.moveTo(0, -10); g.bezierCurveTo(-24, -22, -26, 14, -6, 20); g.quadraticCurveTo(0, 22, 6, 20); g.bezierCurveTo(26, 14, 24, -22, 0, -10); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(-9, -2, 3, 6, 0.3, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#6a4a2a'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -9); g.lineTo(2, -19); g.stroke();
    g.fillStyle = '#3c9a48'; g.beginPath(); g.ellipse(9, -17, 8, 4, -0.4, 0, Math.PI * 2); g.fill();
  },
};
// A Nordic jumper, once round (0.8 m tall, the bottom at 0.5 m): a yoke of
// snowflakes between bands under the neck, small flecks below.
function drawNordic(g, n, base, acc) {
  const cols = 96, c = n / cols, rowH = n / 56; // one stitch
  const px = (i, j) => g.fillRect(((i % cols) + cols) % cols * c, j * rowH, c + 0.6, rowH + 0.6);
  g.fillStyle = acc;
  const FLAKE = ['....#....', '.#..#..#.', '..#.#.#..', '...###...', '####.####', '...###...', '..#.#.#..', '.#..#..#.', '....#....'];
  const band = (j) => { for (let i = 0; i < cols; i++) px(i, j); };
  const zig = (j, flip) => { for (let i = 0; i < cols; i++) { const k = i % 4, y = [0, 1, 2, 1][k]; px(i, j + (flip ? 2 - y : y)); } };
  band(12); zig(14); 
  for (let f = 0; f < cols / 12; f++) FLAKE.forEach((r, j) => [...r].forEach((ch, i) => ch === '#' && px(f * 12 + i + 2, 19 + j)));
  zig(30, true); band(34);
  for (let j = 38; j < 52; j += 4) for (let i = (j / 4) % 2 ? 0 : 4; i < cols; i += 8) px(i, j);
}

// A souvenir jacket's embroidery, once round (the tile's middle the front,
// its two sides the back): a folk-painting (minhwa) tiger under a pine
// branch with a magpie on the back, a pine sprig and a small magpie in front.
function drawSukajan(g, n) {
  const m = n / 0.8; // pixels a metre, down the body; across, 0.58 of it
  const at = (cx, cy, k, fn) => { for (const dx of [-n, 0, n]) { g.save(); g.translate(cx * n + dx, cy * n); g.scale(0.58 * m * k / 400, m * k / 400); fn(); g.restore(); } };
  const ell = (x, y, rx, ry, f, a = 0) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, Math.PI * 2); g.fill(); };
  const line = (pts, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => (i ? (p.length > 2 ? g.quadraticCurveTo(...p) : g.lineTo(...p)) : g.moveTo(...p))); g.stroke(); };
  const pine = (x, y, r) => { for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8) * Math.PI; line([[x, y], [x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8]], i % 2 ? '#7fc07a' : '#4f9a5e', 5); } };
  const magpie = () => {
    line([[-6, 6], [-62, 40]], '#5b7fd0', 13); line([[-6, 2], [-58, 28]], '#1a1a20', 9);
    ell(4, 0, 27, 18, '#f7f3ea', -0.35); ell(-4, -5, 24, 10, '#1a1a20', 0.45); ell(24, -17, 14, 13, '#1a1a20');
    g.fillStyle = '#e9b84a'; g.beginPath(); g.moveTo(35, -21); g.lineTo(54, -15); g.lineTo(35, -11); g.fill();
    ell(27, -20, 3.4, 3.4, '#fff');
  };
  const tiger = () => {
    const O = '#f2a23a', K = '#22201f', C = '#fbf0d8';
    line([[64, 120], [118, 116, 108, 74], [100, 52, 112, 40]], O, 20); // the tail
    for (const [a, b] of [[[96, 92], [118, 98]], [[98, 70], [119, 70]]]) line([a, b], K, 7);
    ell(0, 85, 84, 62, O); ell(0, 100, 42, 44, C); // sitting, front on
    for (const s of [-1, 1]) { ell(s * 48, 128, 30, 20, O); for (const d of [-10, 0, 10]) line([[s * 48 + d, 130], [s * 48 + d, 142]], K, 4); for (const y of [62, 80, 98]) line([[s * 82, y], [s * 62, y + 7, s * 50, y]], K, 7); }
    for (const s of [-1, 1]) { ell(s * 58, -58, 24, 24, O); ell(s * 58, -56, 12, 13, C); }
    ell(0, -5, 82, 68, O); ell(0, 26, 48, 34, C);
    for (const s of [-1, 1]) {
      ell(s * 32, -14, 22, 22, '#fffdf4'); ell(s * 32, -14, 14, 14, '#e8c53a'); ell(s * 28, -12, 7, 8, K);
      line([[s * 14, -40], [s * 34, -52, s * 54, -36]], K, 7);
      line([[s * 80, 2], [s * 64, 2, s * 58, 8]], K, 7); line([[s * 76, 24], [s * 62, 22, s * 56, 26]], K, 7);
      line([[0, 26], [s * 10, 44, s * 30, 34]], K, 5);
      for (const y of [22, 32]) line([[s * 34, y], [s * 70, y + (y - 27) * 1.6]], '#fff', 3);
    }
    ell(0, 16, 13, 9, '#d3493c');
    line([[-14, -64], [0, -58, 14, -64]], K, 6); line([[-11, -52], [0, -47, 11, -52]], K, 6); line([[0, -68], [0, -38]], K, 6);
  };
  at(0, 0.6, 1.02, tiger);
  at(0, 0.27, 1, () => {
    line([[-120, 20], [-40, -6, 30, 8], [90, 18, 128, -4]], '#8a5a34', 10);
    pine(-92, 8, 38); pine(-40, 2, 32); pine(104, 2, 38);
  });
  at(0.012, 0.215, 0.95, magpie);
  at(0.6, 0.33, 0.95, magpie);
  at(0.6, 0.41, 0.8, () => { line([[-64, 4], [0, -10, 64, 2]], '#8a5a34', 11); for (const [x, y] of [[-46, 0], [44, -4]]) pine(x, y, 30); });
  at(0.4, 0.4, 0.95, () => { // a red camellia with two leaves
    for (const sx of [-1, 1]) ell(sx * 36, 16, 24, 11, '#4f9a5e', sx * 0.5);
    for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * Math.PI * 0.4; ell(Math.cos(a) * 17, Math.sin(a) * 17, 17, 17, k % 2 ? '#d8402f' : '#e5563f'); }
    ell(0, 0, 11, 11, '#f3cf5a');
  });
}
function drawPattern(g, n, s) {
  const base = hex(s.color), acc = hex(s.accent ?? s.color);
  g.fillStyle = base;
  g.fillRect(0, 0, n, n);
  const circle = (x, y, r, fill) => {
    g.fillStyle = fill;
    for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) { g.beginPath(); g.arc(x + dx, y + dy, r, 0, Math.PI * 2); g.fill(); }
  };
  switch (s.pattern) {
    case 'pleats': { // a fold every few centimetres: light on one side, shadow on the other
      const per = s.length === 'long' ? 6 : 4, w = n / per;
      for (let i = 0; i < per; i++) {
        const gr = g.createLinearGradient(i * w, 0, (i + 1) * w, 0);
        gr.addColorStop(0, 'rgba(255,255,255,0.14)');
        gr.addColorStop(0.5, 'rgba(0,0,0,0)');
        gr.addColorStop(1, 'rgba(0,0,0,0.2)');
        g.fillStyle = gr;
        g.fillRect(i * w, 0, w, n);
      }
      break;
    }
    case 'tartan': {
      g.globalAlpha = 0.6;
      g.fillStyle = acc;
      g.fillRect(0, n * 0.1, n, n * 0.32);
      g.fillRect(n * 0.1, 0, n * 0.32, n);
      g.globalAlpha = 1;
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.fillRect(0, n * 0.22, n, n * 0.08);
      g.fillRect(n * 0.22, 0, n * 0.08, n);
      g.fillStyle = 'rgba(255,236,150,0.8)';
      g.fillRect(0, n * 0.7, n, n * 0.025);
      g.fillRect(n * 0.7, 0, n * 0.025, n);
      break;
    }
    case 'gingham': {
      g.globalAlpha = 0.55;
      g.fillStyle = acc;
      for (const x of [0, n / 2]) { g.fillRect(x, 0, n / 4, n); g.fillRect(0, x, n, n / 4); }
      g.globalAlpha = 1;
      break;
    }
    case 'dots':
      for (const [x, y] of [[0.25, 0.25], [0.75, 0.75], [0.75, 0.25], [0.25, 0.75]]) circle(x * n, y * n, n * 0.07, acc);
      break;
    case 'floral': {
      const flower = (x, y, r, petal) => {
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2;
          circle(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.75, petal);
        }
        circle(x, y, r * 0.55, '#f5c842');
      };
      for (const [x, y, r] of [[0.2, 0.25, 0.07], [0.68, 0.18, 0.05], [0.45, 0.62, 0.075], [0.88, 0.7, 0.055], [0.12, 0.85, 0.045]]) {
        circle(x * n + r * n * 1.7, y * n + r * n * 0.9, r * n * 0.45, 'rgba(70,130,70,0.85)');
        flower(x * n, y * n, r * n, acc);
      }
      break;
    }
    case 'stripe':
      g.fillStyle = acc;
      for (let i = 0; i < 4; i++) g.fillRect(0, (i + 0.5) * (n / 4), n, n / 9);
      break;
    case 'denim': { // diagonal twill and a stitched seam
      g.strokeStyle = 'rgba(255,255,255,0.08)';
      g.lineWidth = 2;
      for (let x = -n; x < n; x += 6) { g.beginPath(); g.moveTo(x, n); g.lineTo(x + n, 0); g.stroke(); }
      g.strokeStyle = 'rgba(0,0,0,0.12)';
      for (let x = -n + 3; x < n; x += 9) { g.beginPath(); g.moveTo(x, n); g.lineTo(x + n, 0); g.stroke(); }
      g.strokeStyle = acc;
      g.setLineDash([6, 5]);
      g.beginPath(); g.moveTo(n * 0.5, 0); g.lineTo(n * 0.5, n); g.stroke();
      g.setLineDash([]);
      break;
    }
    case 'leopard': {
      const spots = [[0.15, 0.2], [0.5, 0.12], [0.82, 0.3], [0.3, 0.55], [0.68, 0.62], [0.1, 0.85], [0.9, 0.9], [0.5, 0.88]];
      for (const [x, y] of spots) {
        circle(x * n, y * n, n * 0.05, 'rgba(150,85,30,0.55)');
        g.strokeStyle = acc;
        g.lineWidth = n * 0.022;
        g.lineCap = 'round';
        for (let p = 0; p < 4; p++) {
          const a0 = p * (Math.PI / 2) + 0.35;
          g.beginPath(); g.arc(x * n, y * n, n * 0.065, a0, a0 + 1.0); g.stroke();
        }
      }
      break;
    }
    case 'furhem': { // a white fur band round the hem (the bottom of the tile is the hem), its top edge soft and bumpy
      const top = n * 0.78;
      g.fillStyle = acc;
      g.fillRect(0, top, n, n - top);
      for (let x = 0; x <= n; x += n / 8) circle(x, top, n / 18, acc);
      g.fillStyle = 'rgba(0,0,0,0.05)';
      g.fillRect(0, 0, n / 2, top - n / 18);
      break;
    }
    case 'apron': { // once round the skirt: its pleats, and a white work apron (haengju chima) over the front (the tile's two sides), its band going all round
      const pleats = (x0, x1, count, dark) => {
        const w = (x1 - x0) / count;
        for (let i = 0; i < count; i++) {
          const gr = g.createLinearGradient(x0 + i * w, 0, x0 + (i + 1) * w, 0);
          gr.addColorStop(0, 'rgba(255,255,255,0.14)'); gr.addColorStop(0.5, 'rgba(0,0,0,0)'); gr.addColorStop(1, dark);
          g.fillStyle = gr; g.fillRect(x0 + i * w, 0, w + 1, n);
        }
      };
      pleats(0, n, 24, 'rgba(0,0,0,0.2)');
      const half = n * 0.2, low = n * 0.78;
      for (const x of [0, n]) {
        g.save();
        g.beginPath(); g.rect(x - half, 0, half * 2, low); g.clip();
        g.fillStyle = acc; g.fillRect(x - half, 0, half * 2, low);
        pleats(x - half, x + half, 8, 'rgba(110,90,60,0.13)');
        g.restore();
        g.strokeStyle = 'rgba(120,95,70,0.3)'; g.lineWidth = n / 190; // the hem's stitches
        g.beginPath(); g.moveTo(x - half, low - n * 0.03); g.lineTo(x + half, low - n * 0.03); g.stroke();
      }
      g.fillStyle = acc; g.fillRect(0, n * 0.05, n, n * 0.075);
      break;
    }
    // Drawn once round (ONCE_ROUND): x 0 and n are the front, n/4 the left
    // hip, 3n/4 the right; the top of the tile is the waist.
    case 'leather': { // a leather mini (Wild Neon): soft shine down the creases, a stitched waistband and a silver zip at the front
      for (let i = 0; i < 4; i++) { // (a broad soft shine each quarter, not narrow bands: those read as pleats)
        const x0 = (i / 4) * n, w = n / 4;
        const gr = g.createLinearGradient(x0, 0, x0 + w, 0);
        gr.addColorStop(0, 'rgba(0,0,0,0.06)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.02)'); gr.addColorStop(1, 'rgba(0,0,0,0.06)');
        g.fillStyle = gr; g.fillRect(x0, 0, w + 1, n);
      }
      const band = n * 0.1;
      g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(0, 0, n, band);
      g.fillStyle = 'rgba(255,255,255,0.1)'; g.fillRect(0, band - n * 0.006, n, n * 0.006);
      g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = n / 300; g.setLineDash([n / 90, n / 120]);
      for (const y of [band * 0.35, band * 0.8, n * 0.95]) { g.beginPath(); g.moveTo(0, y); g.lineTo(n, y); g.stroke(); }
      g.setLineDash([]);
      for (const x of [0, n]) { // the zip: a silver tape with teeth, a pull at the top
        g.fillStyle = acc; g.fillRect(x - n * 0.012, band * 0.2, n * 0.024, n * 0.7);
        g.fillStyle = 'rgba(0,0,0,0.35)';
        for (let y = band * 0.2; y < band * 0.2 + n * 0.7; y += n / 90) g.fillRect(x - n * 0.003, y, n * 0.006, n / 200);
        g.fillStyle = acc; g.fillRect(x - n * 0.018, band * 0.15, n * 0.036, n * 0.07);
        g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x - n * 0.006, band * 0.5, n * 0.012, n * 0.035);
      }
      break;
    }
    case 'cargo': { // a cargo mini: cotton twill, belt loops, a front fly with a button, and a flap pocket on each hip
      g.strokeStyle = 'rgba(0,0,0,0.07)'; g.lineWidth = 2;
      for (let x = -n; x < n; x += 7) { g.beginPath(); g.moveTo(x, n); g.lineTo(x + n, 0); g.stroke(); }
      const band = n * 0.1, thread = acc;
      const stitch = (pts) => { g.strokeStyle = thread; g.lineWidth = n / 260; g.setLineDash([n / 80, n / 110]); g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); g.setLineDash([]); };
      g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, 0, n, band);
      stitch([[0, band * 0.85], [n, band * 0.85]]); stitch([[0, n * 0.95], [n, n * 0.95]]);
      for (const x of [n * 0.1, n * 0.4, n * 0.6, n * 0.9]) { g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x - n * 0.012, 0, n * 0.024, band * 1.15); }
      for (const x of [0, n]) { // the fly: a seam down the front with a J of stitching, a button on the band
        g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(x - n * 0.003, band, n * 0.006, n * 0.45);
        const d = x ? -1 : 1;
        stitch([[x + d * n * 0.035, band], [x + d * n * 0.035, n * 0.36], [x, n * 0.42]]);
        g.fillStyle = thread; g.beginPath(); g.arc(x, band * 0.5, n * 0.016, 0, Math.PI * 2); g.fill();
      }
      for (const cx of [n * 0.25, n * 0.75]) { // a big patch pocket on each hip, its flap snapped down
        const pw = n * 0.13, top = n * 0.3, bot = n * 0.8;
        g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(cx - pw / 2 - 5, top + 5, pw + 10, bot - top);
        g.fillStyle = base; g.fillRect(cx - pw / 2, top, pw, bot - top);
        g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(cx - pw / 2, top, pw, bot - top);
        g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(cx - n * 0.004, top + n * 0.1, n * 0.008, bot - top - n * 0.1); // its box pleat
        stitch([[cx - pw / 2 + 5, top + 4], [cx - pw / 2 + 5, bot - 5], [cx + pw / 2 - 5, bot - 5], [cx + pw / 2 - 5, top + 4]]);
        g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(cx - pw / 2 - 6, top - n * 0.02 + 7, pw + 12, n * 0.1);
        g.fillStyle = base; g.fillRect(cx - pw / 2 - 4, top - n * 0.02, pw + 8, n * 0.1);
        stitch([[cx - pw / 2, top + n * 0.065], [cx + pw / 2, top + n * 0.065]]);
        g.fillStyle = thread; g.beginPath(); g.arc(cx, top + n * 0.045, n * 0.012, 0, Math.PI * 2); g.fill();
      }
      break;
    }
    // The fruit pajamas' prints (data/skirts.js PAJAMA_PRINTS): small fruit
    // scattered on the tile, every one drawn again a tile over so the
    // print runs on without a seam.
    case 'strawberry': case 'banana': case 'apple': {
      const at = (x, y, fn) => { for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) { g.save(); g.translate(x + dx, y + dy); fn(); g.restore(); } };
      const fruit = FRUITS[s.pattern];
      for (const [x, y, k, a] of [[0.22, 0.24, 1, -0.3], [0.72, 0.2, 0.75, 0.4], [0.48, 0.62, 0.9, 0.15], [0.9, 0.7, 0.7, -0.5], [0.15, 0.82, 0.75, 0.6]]) {
        at(x * n, y * n, () => { g.rotate(a); g.scale(1.5 * k * n / 256, 1.5 * k * n / 256); fruit(g, acc); });
      }
      break;
    }
    case 'boa': { // boa fleece (양털 후리스, Yozi 2026-12-18 "보글보글"): small
      // even bumps in rows, each only a soft highlight on top and a faint
      // shade under, all in the cloth's own colour (dark rims and uneven
      // spots looked like mould: Yozi)
      let seed = 7;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const per = 14, w = n / per;
      for (let j = 0; j < per; j++) {
        for (let i = 0; i < per; i++) {
          const x = (i + (j % 2) * 0.5 + (rnd() - 0.5) * 0.15) * w;
          const y = (j + 0.5 + (rnd() - 0.5) * 0.15) * w;
          const k = w * 0.62;
          for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) {
            const cx = x + dx, cy = y + dy;
            if (cx < -k || cx > n + k || cy < -k || cy > n + k) continue;
            const sh = g.createRadialGradient(cx, cy + k * 0.25, k * 0.4, cx, cy + k * 0.25, k);
            sh.addColorStop(0, 'rgba(0,0,0,0.05)');
            sh.addColorStop(1, 'rgba(0,0,0,0)');
            g.fillStyle = sh;
            g.beginPath(); g.arc(cx, cy + k * 0.25, k, 0, Math.PI * 2); g.fill();
            const hi = g.createRadialGradient(cx - k * 0.2, cy - k * 0.25, 0, cx, cy, k * 0.8);
            hi.addColorStop(0, 'rgba(255,255,255,0.2)');
            hi.addColorStop(1, 'rgba(255,255,255,0)');
            g.fillStyle = hi;
            g.beginPath(); g.arc(cx, cy, k * 0.8, 0, Math.PI * 2); g.fill();
          }
        }
      }
      break;
    }
    case 'buffalo': { // buffalo check: two big squares each way, darkest where the bands cross
      g.globalAlpha = 0.5; g.fillStyle = acc;
      g.fillRect(0, 0, n / 2, n); g.fillRect(0, 0, n, n / 2);
      g.globalAlpha = 1;
      break;
    }
    case 'quilt': { // diamond quilting: puffed cloth, sewn lines
      const per = 2, w = n / per;
      for (let i = -1; i <= per * 2; i++) for (let j = -1; j <= per * 2; j++) {
        if ((i + j) % 2) continue;
        const x = i * w / 2, y = j * w / 2, gr = g.createRadialGradient(x - w * 0.08, y - w * 0.12, 0, x, y, w * 0.5);
        gr.addColorStop(0, 'rgba(255,255,255,0.22)'); gr.addColorStop(0.6, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.3)');
        g.fillStyle = gr; g.beginPath(); g.moveTo(x, y - w / 2); g.lineTo(x + w / 2, y); g.lineTo(x, y + w / 2); g.lineTo(x - w / 2, y); g.fill();
      }
      g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = n / 90;
      for (let i = -per; i <= per * 2; i++) { g.beginPath(); const x = (i + 0.5) * w; g.moveTo(x, 0); g.lineTo(x + n, n); g.moveTo(x, n); g.lineTo(x + n, 0); g.stroke(); }
      break;
    }
    case 'nordic': drawNordic(g, n, base, acc); break;
    case 'sukajan': drawSukajan(g, n); break;
    case 'melon': // the red flesh: black seeds, teardrops pointing up
      g.fillStyle = acc;
      for (const [x, y] of [[0.15, 0.2], [0.55, 0.12], [0.85, 0.4], [0.35, 0.5], [0.7, 0.75], [0.12, 0.8], [0.45, 0.9]]) {
        for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) { g.beginPath(); g.ellipse(x * n + dx, y * n + dy, n * 0.024, n * 0.04, 0, 0, Math.PI * 2); g.fill(); }
      }
      break;
    case 'rind': { // the green rind: dark zigzag stripes running down
      g.fillStyle = acc;
      for (let i = 0; i < 4; i++) {
        const cx = (i + 0.5) * (n / 4), w = n * 0.035, zig = n * 0.03;
        g.beginPath();
        for (let y = 0; y <= n; y += n / 8) g.lineTo(cx - w + ((y / (n / 8)) % 2 ? zig : -zig), y);
        for (let y = n; y >= 0; y -= n / 8) g.lineTo(cx + w + ((y / (n / 8)) % 2 ? zig : -zig), y);
        g.closePath();
        g.fill();
      }
      break;
    }
    default: // solid: a soft fold shadow so it doesn't look flat
      g.fillStyle = 'rgba(0,0,0,0.06)';
      g.fillRect(0, 0, n / 2, n);
  }
}

// Patterns drawn once round the skirt, at twice the size, not tiled.
const ONCE_ROUND = new Set(['apron', 'leather', 'cargo', 'sukajan', 'nordic']);
const mats = new Map();
export function skirtMaterial(id) {
  if (mats.has(id)) return mats.get(id);
  const s = skirtById(id);
  if (!s || typeof document === 'undefined') return null;
  const n = s.pattern === 'sukajan' ? 1024 : ONCE_ROUND.has(s.pattern) ? 512 : 256;
  const c = document.createElement('canvas');
  c.width = c.height = n;
  drawPattern(c.getContext('2d'), n, s);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(...(ONCE_ROUND.has(s.pattern) ? [1, 1] : (SHAPE[s.length] || SHAPE.mini).repeat)); // (an apron is drawn once round)
  tex.anisotropy = 4;
  const m = new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide });
  mats.set(id, m);
  return m;
}

// The same print for a printed top (core/outfit-mesh.js o.print), whose
// texture coordinates already count the repeats.
const prints = new Map();
export function printMaterial(id) {
  if (prints.has(id)) return prints.get(id);
  const base = skirtMaterial(id);
  if (!base) return null;
  const tex = base.map.clone();
  tex.repeat.set(1, 1);
  tex.needsUpdate = true;
  // Both sides, like the clothes' atlas: some of the outfit's rings run
  // inward (the wide trousers' hem), and one-sided they showed the shoes
  // through the trousers.
  const m = new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide });
  prints.set(id, m);
  return m;
}

// Puts the skirt on a character model (a fresh clone, still in its rest
// pose, already scaled). o: the outfit's shape options. Returns the mesh.
const rigs = new Map();
export function addSkirt(model, id, o) {
  const s = skirtById(id);
  const material = s && skirtMaterial(id);
  if (!material) return null;
  model.updateMatrixWorld(true);
  const bones = [];
  let parent = null;
  model.traverse((b) => {
    if (b.isBone) bones.push(b);
    if (!parent && b.isSkinnedMesh && /^Outfit_/.test(b.name)) parent = b.parent;
  });
  if (!bones.length) return null;
  parent ||= model;
  const key = [s.length, s.pattern === 'pleats', o?.coat || 0, o?.bulk || 0, fitOf(s)].join('|');
  if (!rigs.has(key)) rigs.set(key, skirtRig(s.length, s.pattern === 'pleats', o || {}, fitOf(s)));
  const rig = rigs.get(key);
  const at = new Map(bones.map((b, i) => [b.name, i]));
  const geo = rigGeometry(rig);
  const si = [], sw = [];
  for (const w of rig.wts) for (let j = 0; j < 4; j++) { si.push(w[j] ? at.get(w[j][0]) ?? 0 : 0); sw.push(w[j] ? w[j][1] : 0); }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  // Rig space -> the model's world (its scale) -> the parent's space.
  const toParent = parent.matrixWorld.clone().invert().multiply(model.matrixWorld);
  geo.applyMatrix4(toParent);
  // The sitting shape, a morph the character turns on on a seat.
  geo.morphAttributes.position = [new THREE.Float32BufferAttribute(rig.sit, 3).applyMatrix4(toParent)];
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  const mesh = new THREE.SkinnedMesh(geo, material);
  mesh.name = 'Skirt';
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  parent.add(mesh);
  mesh.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);
  skeleton.calculateInverses();
  mesh.bind(skeleton, mesh.matrixWorld.clone());
  return mesh;
}

// A skirt on a shop rail: the same shape, smaller, hanging by its waist.
export function skirtDisplay(id) {
  const s = skirtById(id);
  const material = s && skirtMaterial(id);
  if (!material) return null;
  const geo = rigGeometry(skirtRig(s.length, s.pattern === 'pleats', {}, fitOf(s)));
  geo.translate(0, -(SHAPE[s.length]?.top ?? WAIST_Y), 0);
  const mesh = new THREE.Mesh(geo, material);
  mesh.scale.setScalar(s.length === 'chima' ? 0.75 : 0.9); // a chima is floor length
  mesh.position.y = 0.68; // the waist where trousers on a rail hang from
  return mesh;
}
