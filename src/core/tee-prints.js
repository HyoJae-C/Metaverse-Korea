// T-shirt prints: drawn on a canvas and put on the chest (see character.js).
// Prints are worn from the bag once you own the shirt item (core/inventory.js).

// 시무룩이 (Simurugi): an original fluffy pastel critter with a droopy,
// grumpy "ugly-cute" face.
function drawSimurugi(g, S) {
  const k = S / 256;
  g.save();
  g.scale(k, k);
  const cx = 128, cy = 140;
  // Fluffy body: lots of soft tufts around a round blob.
  g.fillStyle = '#fbf7f2';
  g.strokeStyle = '#e4dcd2';
  g.lineWidth = 3;
  const tuft = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  // ears (small, round, a mint inner)
  for (const s of [-1, 1]) {
    g.fillStyle = '#fbf7f2';
    tuft(cx + 58 * s, cy - 78, 22);
    g.fillStyle = '#bfe6dc';
    tuft(cx + 58 * s, cy - 76, 11);
  }
  g.fillStyle = '#fbf7f2';
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    tuft(cx + Math.cos(a) * 88, cy + Math.sin(a) * 80, 16 + (i % 3) * 3);
  }
  g.beginPath(); g.ellipse(cx, cy, 92, 84, 0, 0, Math.PI * 2); g.fill();
  // a fuzzy outline hint at the bottom
  g.beginPath(); g.ellipse(cx, cy + 4, 96, 86, 0, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();

  // blush
  g.fillStyle = 'rgba(255, 150, 160, 0.55)';
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + 52 * s, cy + 18, 16, 10, 0, 0, Math.PI * 2); g.fill(); }

  g.lineCap = 'round';
  g.strokeStyle = '#2b2630';
  // brows: low and tilted up in the middle (a sulky, tired look)
  g.lineWidth = 5;
  for (const s of [-1, 1]) {
    g.beginPath(); g.moveTo(cx + 18 * s, cy - 30); g.quadraticCurveTo(cx + 34 * s, cy - 24, cx + 52 * s, cy - 20); g.stroke();
  }
  // frown wrinkles between the eyes
  g.lineWidth = 2.5;
  for (const dx of [-5, 0, 5]) { g.beginPath(); g.moveTo(cx + dx, cy - 30); g.lineTo(cx + dx * 0.6, cy - 16); g.stroke(); }
  // half-shut eyes: a heavy flat lid over a small pupil at the bottom
  for (const s of [-1, 1]) {
    const ex = cx + 34 * s, ey = cy - 6;
    g.fillStyle = '#fff';
    g.beginPath(); g.ellipse(ex, ey, 17, 10, 0, 0, Math.PI); g.fill();
    g.fillStyle = '#2b2630';
    g.beginPath(); g.ellipse(ex + 3 * s, ey + 5, 6, 5, 0, 0, Math.PI * 2); g.fill();
    g.lineWidth = 5;
    g.beginPath(); g.moveTo(ex - 19, ey); g.lineTo(ex + 19, ey); g.stroke(); // the lid
    g.lineWidth = 2;
    for (let i = 0; i < 2; i++) { // eye bags
      g.beginPath(); g.arc(ex, ey + 8 + i * 6, 14 - i * 2, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
    }
  }
  // small round nose and a pouting mouth
  g.fillStyle = '#9fd8cc';
  g.beginPath(); g.ellipse(cx, cy + 16, 7, 5, 0, 0, Math.PI * 2); g.fill();
  g.lineWidth = 3.5;
  g.beginPath(); g.moveTo(cx - 12, cy + 38); g.quadraticCurveTo(cx, cy + 28, cx + 12, cy + 38); g.stroke();
  g.restore();
}

// A small happy face (claw machine prizes share it).
function face(g, x, y, k = 1) {
  g.fillStyle = '#2b2630';
  for (const s of [-1, 1]) { g.beginPath(); g.arc(x + 12 * k * s, y, 4 * k, 0, Math.PI * 2); g.fill(); }
  g.strokeStyle = '#2b2630'; g.lineWidth = 3 * k; g.lineCap = 'round';
  g.beginPath(); g.arc(x, y + 5 * k, 6 * k, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
  g.fillStyle = 'rgba(255, 150, 160, 0.6)';
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + 22 * k * s, y + 8 * k, 7 * k, 4 * k, 0, 0, Math.PI * 2); g.fill(); }
}

// 몽글이: a cloud sheep on a blue circle.
function drawMongle(g, S) {
  g.save(); g.scale(S / 256, S / 256);
  g.fillStyle = '#9fd0f2'; g.beginPath(); g.arc(128, 128, 110, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffffff';
  for (const [x, y, r] of [[80, 130, 40], [120, 100, 48], [168, 120, 42], [100, 160, 40], [150, 165, 42], [185, 155, 30]]) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = '#2b2630';
  for (const x of [95, 165]) g.fillRect(x - 4, 190, 8, 26); // legs
  face(g, 128, 135, 1.3);
  g.restore();
}

// 만두: a dumpling with pleats.
function drawMandu(g, S) {
  g.save(); g.scale(S / 256, S / 256);
  g.fillStyle = '#fff6e6'; g.strokeStyle = '#e8cfa8'; g.lineWidth = 5;
  g.beginPath(); g.moveTo(30, 170); g.quadraticCurveTo(128, 20, 226, 170); g.quadraticCurveTo(128, 215, 30, 170); g.fill(); g.stroke();
  g.lineWidth = 4;
  for (let i = 0; i < 6; i++) { const x = 70 + i * 23; g.beginPath(); g.moveTo(x, 92 + Math.abs(i - 2.5) * 10); g.quadraticCurveTo(x + 6, 110, x + 2, 125); g.stroke(); }
  face(g, 128, 160, 1.2);
  g.restore();
}

// 떡꼬치: three rice cakes on a skewer, each with a face.
function drawDdeok(g, S) {
  g.save(); g.scale(S / 256, S / 256);
  g.strokeStyle = '#c99a5b'; g.lineWidth = 8; g.lineCap = 'round';
  g.beginPath(); g.moveTo(128, 20); g.lineTo(128, 240); g.stroke();
  [['#ffb3c7', 62], ['#fffaf0', 128], ['#a6d97a', 194]].forEach(([c, y]) => {
    g.fillStyle = c; g.beginPath(); g.ellipse(128, y, 52, 30, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.08)'; g.lineWidth = 3; g.stroke();
    face(g, 128, y - 2, 0.9);
  });
  g.restore();
}

// The Moon of Seoul's crew (game/escape-jewel-ui.js), on the chest of the
// black tights: a pale full moon with the tiger's face, or the magpie, on it.
function moon(g) {
  g.fillStyle = '#f3e9c4';
  g.beginPath(); g.arc(128, 128, 104, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(200, 180, 120, 0.35)';
  for (const [x, y, r] of [[80, 84, 16], [176, 150, 20], [108, 190, 10]]) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
}
function drawCrewTiger(g, S) {
  const k = S / 256, dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  g.save();
  g.scale(k, k);
  moon(g);
  for (const s of [-1, 1]) { dot(128 + 54 * s, 78, 24, '#e8862e'); dot(128 + 54 * s, 80, 12, '#fff1dc'); } // ears
  dot(128, 136, 74, '#e8862e');
  g.fillStyle = '#fff1dc';
  g.beginPath(); g.ellipse(128, 166, 40, 28, 0, 0, Math.PI * 2); g.fill(); // muzzle
  g.strokeStyle = '#1d1d22'; g.lineCap = 'round'; g.lineWidth = 9;
  for (const x of [-22, 0, 22]) { g.beginPath(); g.moveTo(128 + x, 66 + Math.abs(x) * 0.3); g.lineTo(128 + x * 0.8, 96); g.stroke(); } // forehead
  for (const s of [-1, 1]) for (const y of [124, 148]) { g.beginPath(); g.moveTo(128 + 72 * s, y); g.lineTo(128 + 48 * s, y + 4); g.stroke(); } // cheeks
  for (const s of [-1, 1]) { dot(128 + 28 * s, 122, 13, '#fff'); dot(128 + 28 * s, 123, 7, '#1d1d22'); }
  g.fillStyle = '#3a2a2a';
  g.beginPath(); g.moveTo(116, 150); g.lineTo(140, 150); g.lineTo(128, 162); g.closePath(); g.fill(); // nose
  g.lineWidth = 4;
  g.beginPath(); g.moveTo(128, 162); g.lineTo(128, 172); g.moveTo(114, 176); g.quadraticCurveTo(128, 186, 142, 176); g.stroke();
  g.restore();
}
function drawCrewMagpie(g, S) {
  const k = S / 256, dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  g.save();
  g.scale(k, k);
  moon(g);
  g.fillStyle = '#2a4fa8'; // the long tail, blue-black
  g.beginPath(); g.moveTo(150, 150); g.lineTo(226, 206); g.lineTo(214, 218); g.lineTo(136, 172); g.closePath(); g.fill();
  g.fillStyle = '#1d1d22';
  g.beginPath(); g.ellipse(124, 140, 52, 40, -0.35, 0, Math.PI * 2); g.fill(); // body
  dot(88, 96, 32, '#1d1d22'); // head
  g.fillStyle = '#fbfbf6';
  g.beginPath(); g.ellipse(112, 160, 32, 20, -0.35, 0, Math.PI * 2); g.fill(); // white belly
  g.beginPath(); g.ellipse(150, 124, 22, 9, 0.5, 0, Math.PI * 2); g.fill(); // white on the wing
  g.fillStyle = '#3f3f47';
  g.beginPath(); g.moveTo(60, 88); g.lineTo(30, 100); g.lineTo(62, 106); g.closePath(); g.fill(); // beak
  dot(80, 90, 8, '#fff'); dot(79, 90, 4, '#111');
  g.strokeStyle = '#3f3f47'; g.lineWidth = 5; g.lineCap = 'round';
  for (const x of [108, 128]) { g.beginPath(); g.moveTo(x, 178); g.lineTo(x - 4, 204); g.stroke(); } // legs
  g.restore();
}

export const TEE_PRINTS = {
  'crew-tiger': { draw: drawCrewTiger },
  'crew-magpie': { draw: drawCrewMagpie },
  simurugi: { draw: drawSimurugi },
  mongle: { draw: drawMongle },
  mandu: { draw: drawMandu },
  ddeok: { draw: drawDdeok },
};

export function drawTeePrint(id, size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  TEE_PRINTS[id]?.draw(c.getContext('2d'), size);
  return c;
}
