// The map of Santa Claus Village (Yozi 12-23: "지도는 로바니에미 지도로 대체되는 거야"):
// what the map button opens in Rovaniemi. Drawn from the village's own layout
// (core/arctic-site.js), so it is always where things are; you and the friends
// there move on it live. Painted like a tourist's picture map at night (Yozi
// 12-24: "지도를 조금만 성의있게"): every building with its own look, lit windows.
import { ARCTIC_LAYOUT as V, ROOM_ARCTIC } from '../core/arctic-site.js';
import { TRAIL, LAP, trailAt } from '../core/husky-trail.js';
import { getLanguage, localName } from '../core/i18n.js';

const N = (en, ko, ja, zh) => ({ en, ko, ja, zh });
const L = (o) => localName(o, getLanguage());
export const MAP_TITLE = N('Santa Claus Village, Rovaniemi', '로바니에미 산타 마을 지도', 'サンタクロース村の地図', '圣诞老人村地图');
// name, where it is, how far its name tag hangs below (or above) that, in metres
const PLACES = [
  [N("Santa's office", '산타 사무실', 'サンタのオフィス', '圣诞老人办公室'), V.cabin, 6.6],
  [N('Main post office', '중앙우체국', '中央郵便局', '中央邮局'), V.post, -7.4],
  [N('Souvenirs', '기념품 가게', 'おみやげ屋', '纪念品店'), V.shops[0], 5],
  [N('Christmas House', '크리스마스 하우스', 'クリスマスハウス', '圣诞屋'), V.shops[1], -10.6],
  [N('Elf Hospital', '엘프 병원', 'エルフ病院', '精灵医院'), V.clinic, 5],
  [N('Fish shop', '생선 가게', '魚屋', '鱼店'), V.stall, 2.6],
  [N('Ice fishing', '얼음낚시', '氷上釣り', '冰钓'), V.lake, 3.4],
  [N('Sauna', '사우나', 'サウナ', '桑拿'), V.sauna, -8.6],
  [N('Ice hole', '얼음물 입수', '氷の穴', '冰洞'), V.avanto, 5.4],
  [N('Gift wrapping', '선물 포장', 'ギフト包装', '礼物包装'), V.wrap, 2.6],
  [N('Igloo Café', '이글루 카페', 'イグルーカフェ', '冰屋咖啡馆'), V.igloo, 4.8],
  [N('Husky race', '허스키 경주', 'ハスキーレース', '哈士奇比赛'), V.husky, 8.4],
  [N('Campfire', '모닥불', 'たき火', '篝火'), V.fire, 3.6],
  [N('Reindeer sleigh', '순록 썰매', 'トナカイのそり', '驯鹿雪橇'), V.track, 7.6],
  [N('Elf Lane', '엘프 골목', 'エルフ小路', '精灵小巷'), { x: -15.6, z: 27.6 }, 0],
  [N('Toy workshop', '장난감 공방', 'おもちゃ工房', '玩具工坊'), V.toys, -9],
  [N('Elf bakery', '엘프 빵집', 'エルフのパン屋', '精灵面包房'), V.bakery, 4.4],
  [N('Airport', '공항', '空港', '机场'), V.airport, 6.4],
  [N('To Gimpo', '김포행 비행기', '金浦行き', '飞往金浦'), V.plane, 4.2],
];
const S = 12, W = 144, Z0 = -72, Z1 = ROOM_ARCTIC.d / 2 + 10; // pixels a metre; what it shows, in metres
// The village to scale; the husky trail in the woods round it drawn nearer than it is.
const near = (v, a, b) => (v < a ? a + (v - a) * 0.24 : v > b ? b + (v - b) * 0.24 : v);
const EX = ROOM_ARCTIC.w / 2, NZ = -39, SZ = ROOM_ARCTIC.d / 2, SKY = -57.5; // SKY: where the fells begin
const X = (x) => (near(x, -EX, EX) + W / 2) * S, Y = (z) => (near(z, NZ, SZ) - Z0) * S;
const PW = W * S, PH = (Z1 - Z0) * S;
const LOG = '#c98a4b', LOG2 = '#a96b35', SNOW = '#f7fbff', SHADE = '#b9cdf0', LIT = '#ffd76a', INK = '#12304f';

// ---- the brush: everything stands on (x, y) in pixels, u pixels a metre ----
function brush(g) {
  const fill = (f) => { g.fillStyle = f; g.fill(); };
  const line = (c, w) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  const poly = (f, ...p) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); fill(f); };
  const path = (c, w, ...p) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); line(c, w); };
  const oval = (f, x, y, rx, ry = rx) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); fill(f); };
  const box = (f, x, y, w, h) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
  const glow = (x, y, r, c = '255,196,92', k = 0.6) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${c},${k})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const shadow = (x, y, rx, ry) => oval('rgba(38,66,128,.28)', x, y, rx, ry);
  const pine = (x, y, h) => {
    shadow(x + h * 0.1, y, h * 0.32, h * 0.09);
    box('#5a3a26', x - h * 0.04, y - h * 0.12, h * 0.08, h * 0.13);
    for (const [b, t, w] of [[0.08, 0.5, 0.34], [0.32, 0.74, 0.26], [0.56, 1, 0.18]]) {
      poly('#17573f', [x, y - h * t], [x + h * w, y - h * b], [x - h * w, y - h * b]);
      poly('#0f4231', [x, y - h * t], [x + h * w, y - h * b], [x + h * w * 0.2, y - h * b]);
      const m = b + (t - b) * 0.45, k = w * 0.55; // snow on the branch
      poly(SNOW, [x, y - h * t], [x + h * k, y - h * m], [x + h * k * 0.45, y - h * (m + 0.04)], [x, y - h * (m - 0.03)], [x - h * k * 0.5, y - h * (m + 0.04)], [x - h * k, y - h * m]);
    }
  };
  const pane = (x, y, w, h, frame = '#6b3f20') => { glow(x, y, w * 1.5, '255,200,90', 0.45); box(frame, x - w / 2 - 2, y - h / 2 - 2, w + 4, h + 4); box(LIT, x - w / 2, y - h / 2, w, h); box(frame, x - 1, y - h / 2, 2, h); box(frame, x - w / 2, y - 1, w, 2); };
  const door = (x, y, w, h, c) => { g.beginPath(); g.roundRect(x - w / 2, y - h, w, h, [w / 3, w / 3, 0, 0]); fill(c); line(SNOW, 2.5); oval('#2f8f4a', x, y - h * 0.66, w * 0.24); oval(c, x, y - h * 0.66, w * 0.11); oval('#ffd84a', x + w * 0.3, y - h * 0.38, 1.8); };
  const logs = (x, y, w, h, a, b) => { box(a, x - w / 2, y - h, w, h); for (let i = 5; i < h; i += 7) box(b, x - w / 2, y - i, w, 2); for (const s of [-1, 1]) for (let i = 4; i < h; i += 7) oval(b, x + s * w / 2, y - i, 3.6); };
  const bulbs = (p, n) => { const C = ['#ff4a4a', '#ffd84a', '#4ae07a', '#5ab4ff']; for (let k = 0, i = 0; k + 1 < p.length; k++) for (let j = 0; j < n; j++, i++) { const t = (j + 0.5) / n, x = p[k][0] + (p[k + 1][0] - p[k][0]) * t, y = p[k][1] + (p[k + 1][1] - p[k][1]) * t; oval(C[i % 4], x, y, 2.6); } };
  const smoke = (x, y, k = 1) => { for (let i = 0; i < 4; i++) oval(`rgba(255,255,255,${0.62 - i * 0.12})`, x + i * 5 * k, y - i * 9 * k, (4 + i * 2.6) * k); };
  const chimney = (x, y, h) => { box('#7d6a63', x - 6, y - h, 12, h); g.beginPath(); g.roundRect(x - 8, y - h - 5, 16, 7, 4); fill(SNOW); smoke(x + 2, y - h - 12); };
  // Snow lying on a roof edge, thick, from one point to the next.
  const rim = (p, w = 11) => { g.lineCap = g.lineJoin = 'round'; path(SHADE, w + 3, ...p.map(([x, y]) => [x, y + 3])); path(SNOW, w, ...p); };
  // A house with its gable to the front.
  const gable = (x, y, w, h, r, a, b, trim, stack = 0) => {
    shadow(x + 8, y, w * 0.62, 9); glow(x, y, w * 1.1, '255,190,90', 0.35);
    if (stack) chimney(x + w * 0.27, y - h - r * 0.35, r * 0.75);
    logs(x, y, w, h, a, b);
    poly(trim, [x - w / 2, y - h], [x + w / 2, y - h], [x, y - h - r]); box(b, x - w / 2, y - h - 2, w, 4);
    const o = 9, e = [[x - w / 2 - o, y - h + o * r * 2 / w], [x, y - h - r - 3], [x + w / 2 + o, y - h + o * r * 2 / w]];
    rim(e); bulbs(e.map(([ex, ey]) => [ex, ey + 9]), 7);
  };
  // A house with its ridge along the front: the roof's whole snowy side.
  const long = (x, y, w, h, r, a, b, stack = 0) => {
    shadow(x + 8, y, w * 0.6, 9); glow(x, y, w * 0.95, '255,190,90', 0.35);
    if (stack) chimney(x + w * stack, y - h - r + 4, 16);
    logs(x, y, w, h, a, b);
    const q = g.createLinearGradient(0, y - h - r, 0, y - h); q.addColorStop(0, '#ffffff'); q.addColorStop(1, '#c9daf6');
    g.beginPath(); g.moveTo(x - w / 2 + 4, y - h - r); g.lineTo(x + w / 2 - 4, y - h - r); g.lineTo(x + w / 2 + 11, y - h + 5);
    const n = Math.round(w / 15); for (let i = n; i > 0; i--) { const x1 = x - w / 2 - 11 + (w + 22) * (i / n), x0 = x - w / 2 - 11 + (w + 22) * ((i - 1) / n); g.quadraticCurveTo((x0 + x1) / 2, y - h + 14, x0, y - h + 5); }
    g.closePath(); g.lineJoin = 'round'; fill(q); line(SHADE, 2);
    bulbs([[x - w / 2 - 6, y - h + 13], [x + w / 2 + 6, y - h + 13]], Math.round(w / 11));
  };
  const tag = (t, x, y, f = '#c8102e', c = '#fff', size = 13) => { g.font = `900 ${size}px system-ui, sans-serif`; g.textAlign = 'center'; const w = g.measureText(t).width + 12; g.beginPath(); g.roundRect(x - w / 2, y - size * 0.75, w, size * 1.45, 4); fill(f); g.fillStyle = c; g.fillText(t, x, y + size * 0.35); };
  const dog = (x, y, k = 1, c = '#5b6b80') => { // a husky, looking left
    oval(c, x, y - 8 * k, 10 * k, 5.5 * k); oval('#fff', x - 1, y - 5.5 * k, 8 * k, 3 * k); for (const s of [-7, -3, 4, 7]) box('#fff', x + s * k, y - 5 * k, 2.4 * k, 6 * k);
    oval(c, x - 10 * k, y - 14 * k, 5.6 * k); oval('#fff', x - 12 * k, y - 12.4 * k, 3.8 * k, 3 * k); oval('#111', x - 15.4 * k, y - 13 * k, 1.4 * k); oval('#2f8fe0', x - 11.6 * k, y - 15.4 * k, 1.2 * k);
    for (const s of [-13, -8]) poly(c, [x + s * k, y - 17 * k], [x + (s + 1.6) * k, y - 23 * k], [x + (s + 4.4) * k, y - 17 * k]);
    path(c, 4 * k, [x + 9 * k, y - 10 * k], [x + 14 * k, y - 16 * k], [x + 10 * k, y - 19 * k]);
  };
  const deer = (x, y, k = 1, red = false) => { // a reindeer, looking left
    for (const s of [-8, -4, 5, 9]) path('#6d4527', 2.6 * k, [x + s * k, y - 10 * k], [x + s * k, y]);
    oval('#8a5a34', x, y - 13 * k, 12 * k, 6 * k); oval('#f3e4cf', x - 9 * k, y - 15 * k, 4.6 * k, 6 * k);
    oval('#8a5a34', x - 14 * k, y - 23 * k, 6 * k, 4.4 * k); oval(red ? '#ff3030' : '#3a2618', x - 19.4 * k, y - 22.4 * k, (red ? 2.8 : 1.8) * k); oval('#1c120b', x - 14 * k, y - 24.4 * k, 1.1 * k);
    for (const s of [-1, 1]) { const ax = x - 11 * k + s * 2 * k; path('#e8cfa6', 2 * k, [ax, y - 26 * k], [ax + s * 5 * k, y - 33 * k], [ax + s * 4 * k, y - 40 * k]); path('#e8cfa6', 2 * k, [ax + s * 5 * k, y - 33 * k], [ax + s * 10 * k, y - 37 * k]); }
  };
  const sleigh = (x, y, k = 1) => { // red, full of parcels
    path('#ffd84a', 2.6 * k, [x - 22 * k, y - 5 * k], [x - 18 * k, y], [x + 18 * k, y], [x + 21 * k, y - 3 * k]);
    for (const [dx, dy, w, c] of [[6, -22, 10, '#2f9a4a'], [-2, -20, 9, '#ffd84a'], [12, -19, 8, '#3f8fe0']]) { box(c, x + dx * k, y + dy * k, w * k, 10 * k); box('#fff', x + (dx + w / 2 - 1) * k, y + dy * k, 2 * k, 10 * k); }
    poly('#d8203a', [x - 18 * k, y - 14 * k], [x + 22 * k, y - 18 * k], [x + 18 * k, y - 3 * k], [x - 14 * k, y - 3 * k]); path('#ffd84a', 2 * k, [x - 18 * k, y - 14 * k], [x + 22 * k, y - 18 * k]);
  };
  const snowman = (x, y, k = 1) => { shadow(x, y, 11 * k, 3 * k); oval(SNOW, x, y - 8 * k, 9 * k); oval(SNOW, x, y - 21 * k, 6.4 * k); box('#d8203a', x - 6 * k, y - 17.6 * k, 12 * k, 3.4 * k); box('#23303f', x - 5 * k, y - 33 * k, 10 * k, 7 * k); box('#23303f', x - 8 * k, y - 27 * k, 16 * k, 2.4 * k); poly('#ff8a2a', [x, y - 22 * k], [x - 9 * k, y - 20 * k], [x, y - 19.6 * k]); oval('#23303f', x - 2.6 * k, y - 23.4 * k, 1.2 * k); oval('#23303f', x + 2.6 * k, y - 23.4 * k, 1.2 * k); };
  return { fill, line, poly, path, oval, box, glow, shadow, pine, pane, door, logs, bulbs, smoke, chimney, rim, gable, long, tag, dog, deer, sleigh, snowman };
}

function base(k, numbered) {
  const c = document.createElement('canvas');
  c.width = Math.round(PW * k); c.height = Math.round(PH * k);
  const g = c.getContext('2d'); g.scale(k, k); g.lineCap = g.lineJoin = 'round';
  const B = brush(g);
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  // ---- the sky: aurora, stars, the fells, Santa on his way ----
  const hy = (SKY - Z0) * S;
  let q = g.createLinearGradient(0, 0, 0, hy); q.addColorStop(0, '#0d1b4c'); q.addColorStop(1, '#2c56a6'); B.box(q, 0, 0, PW, hy + 40);
  for (let i = 0; i < 130; i++) B.oval(`rgba(255,255,255,${0.4 + rnd() * 0.6})`, rnd() * PW, rnd() * hy * 0.85, 0.8 + rnd() * 1.5);
  for (const [y0, amp, col] of [[96, 20, '70,255,170'], [66, 16, '60,220,230'], [44, 12, '190,110,255']]) for (let x = 0; x < PW; x += 5) {
    const y = y0 + Math.sin(x / 150 + y0) * amp + Math.sin(x / 61) * amp * 0.4, h = 44 + Math.sin(x / 37) * 13 + rnd() * 16, a = 0.3 * (0.6 + 0.4 * Math.sin(x / 210 + y0));
    const r = g.createLinearGradient(0, y - h, 0, y + 8); r.addColorStop(0, `rgba(${col},0)`); r.addColorStop(0.8, `rgba(${col},${a * 1.7})`); r.addColorStop(1, `rgba(${col},0)`); B.box(r, x, y - h, 5.5, h + 8);
  }
  B.glow(PW - 150, 52, 90, '255,240,200', 0.5); B.oval('#fff3cf', PW - 150, 52, 21); B.oval('#1a3170', PW - 141, 46, 18);
  for (const [x, w, h] of [[60, 230, 66], [330, 270, 88], [640, 250, 62], [930, 300, 94], [1240, 260, 72], [1530, 290, 90]]) {
    B.poly('#5f83c6', [x - w, hy + 30], [x, hy - h], [x + w, hy + 30]); B.poly('#486bb0', [x, hy - h], [x + w, hy + 30], [x + w * 0.15, hy + 30]);
    B.poly(SNOW, [x, hy - h], [x + w * 0.36, hy - h * 0.55], [x + w * 0.17, hy - h * 0.6], [x + w * 0.04, hy - h * 0.42], [x - w * 0.12, hy - h * 0.62], [x - w * 0.34, hy - h * 0.55]);
  }
  g.save(); g.translate(1120, 74); g.rotate(0.1); B.path('rgba(255,236,170,.75)', 2, [-128, -20], [0, -8]); B.sleigh(12, 0, 1); B.oval('#d8203a', 2, -24, 7, 8); B.oval('#ffe0c0', 2, -34, 5); B.oval('#fff', 1, -30, 5, 4); B.poly('#d8203a', [-4, -37], [8, -37], [9, -47]); B.oval('#fff', 10, -47, 2.6); for (let i = 0; i < 3; i++) B.deer(-44 - i * 40, -6 - i * 3, 0.8, i === 2); g.restore();

  // ---- the snow ----
  q = g.createLinearGradient(0, hy, 0, PH); q.addColorStop(0, '#8fb0ea'); q.addColorStop(0.35, '#b4cdf6'); q.addColorStop(1, '#9fbdf0');
  g.beginPath(); g.moveTo(0, hy + 14); for (let x = 0; x <= PW; x += 24) g.lineTo(x, hy + 10 + Math.sin(x / 130) * 9); g.lineTo(PW, PH); g.lineTo(0, PH); g.closePath(); B.fill(q);
  for (let i = 0; i < 70; i++) { const x = rnd() * PW, y = hy + 40 + rnd() * (PH - hy - 60), r = 40 + rnd() * 90; B.oval(i % 2 ? 'rgba(255,255,255,.2)' : 'rgba(96,136,214,.12)', x, y, r, r * 0.26); }

  // The husky trail through the woods, flags along it, its start arch.
  const trail = []; for (let s = 0; s <= LAP; s += 3) { const p = trailAt(s); trail.push([X(p.x), Y(p.z)]); }
  for (const [w, col] of [[38, '#6f94d8'], [30, '#e9f1ff']]) { g.beginPath(); trail.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); B.line(col, w); }
  g.setLineDash([10, 9]); for (const d of [-5, 5]) { g.beginPath(); trail.forEach(([x, y], i) => (i ? g.lineTo(x + d, y + d) : g.moveTo(x + d, y + d))); g.closePath(); B.line('#b9cdf0', 2.4); } g.setLineDash([]);

  // Trodden ways.
  const hub = [0, 5], ways = [[[V.airport.x, V.airport.z - 4], [3, 24], [0, 14], hub], [hub, [-6, 0], [-4, -12], [V.cabin.x, V.cabin.z + 6]], [hub, [6, 0], [5, -12], [V.cabin.x, V.cabin.z + 6]], [[-4, -12], [V.post.x, V.post.z + 5]], [[5, -12], [V.shops[0].x, V.shops[0].z + 5], [V.shops[1].x, V.shops[1].z + 5], [V.clinic.x, V.clinic.z + 5]], [[-6, 0], [V.lake.x + 9, V.lake.z + 4]], [[-6, 4], [-18, 12], [V.fire.x + 3, V.fire.z]], [[6, 2], [V.igloo.x - 5, V.igloo.z]], [[6, 0], [V.wrap.x, V.wrap.z + 2]], [[1, 16], [9, 19], [V.track.x - 9, V.track.z - 3]], [[6, 0], [30, -1], [V.gate.x, V.gate.z], [V.start.x, V.start.z]], [[-18, 12], [-36, 9.5], [-51, 6], [-53, -5], [V.sauna.x, V.sauna.z + 5]], [[V.sauna.x, V.sauna.z + 5], [V.avanto.x, -9]], [[-6, 0], [-16.5, -4], [-17, -13], [V.stall.x, V.stall.z + 1.6]], [[V.exit.x, V.exit.z], [-3, 36], [2, 31]]];
  const way = (p) => { g.beginPath(); g.moveTo(X(p[0][0]), Y(p[0][1])); for (let i = 1; i < p.length - 1; i++) { const [a, b] = p[i], [m, n] = p[i + 1], l = i === p.length - 2; g.quadraticCurveTo(X(a), Y(b), l ? X(m) : (X(a) + X(m)) / 2, l ? Y(n) : (Y(b) + Y(n)) / 2); } if (p.length === 2) g.lineTo(X(p[1][0]), Y(p[1][1])); };
  for (const [w, col] of [[34, '#7f9fdc'], [27, '#f3e7cd']]) for (const p of ways) { way(p); B.line(col, w); }
  g.setLineDash([3, 13]); for (const p of ways) { way(p); B.line('#d9c39a', 5); } g.setLineDash([]); // footprints
  const disc = (o, r, f, st, w = 6) => { g.beginPath(); g.ellipse(X(o.x), Y(o.z), r * S, r * S, 0, 0, 7); B.fill(f); if (st) B.line(st, w); };
  disc(V.square, V.square.r, '#f3e7cd', '#7f9fdc'); disc(V.square, V.square.r - 1.6, '#f8efdc', '#e0cba0', 3);

  // The lake and its swimmers' bay: one sheet of ice, with cracks and a snowy shore.
  for (const o of [V.lake, V.pond]) disc(o, o.r + 0.5, SNOW, SHADE, 5);
  for (const o of [V.pond, V.lake]) { q = g.createLinearGradient(X(o.x - o.r), Y(o.z - o.r), X(o.x + o.r), Y(o.z + o.r)); q.addColorStop(0, '#7fd0f5'); q.addColorStop(1, '#3f94dc'); disc(o, o.r - 0.3, q); }
  for (const [x, z, r] of [[-31, -9, 3.6], [-24, -1.5, 3], [-46, 1.2, 2.4], [-34, 0, 2]]) for (let i = 0; i < 3; i++) { const a = rnd() * 6; B.path('rgba(255,255,255,.7)', 1.8, [X(x), Y(z)], [X(x + Math.cos(a) * r * 0.5), Y(z + Math.sin(a) * r * 0.4)], [X(x + Math.cos(a + 0.5) * r), Y(z + Math.sin(a + 0.5) * r)]); }
  for (const h of V.holes) { const x = X(h.x), y = Y(h.z); B.oval(SNOW, x, y, 13, 9); B.oval('#12386a', x, y, 9, 6); B.path('#6b3f20', 2.4, [x + 15, y + 4], [x + 3, y - 20]); B.path('#fff', 1, [x + 3, y - 20], [x, y]); }
  const A = V.avanto, ax = X(A.x), ay = Y(A.z), aw = A.w * S, ad = A.d * S; // the ice hole and its deck
  for (let z = Y(-10); z < ay - ad / 2; z += 7) B.box(z % 14 < 7 ? LOG : '#b87a40', ax - 13, z, 26, 6); B.box(SNOW, ax - aw / 2 - 5, ay - ad / 2 - 5, aw + 10, ad + 10); B.box('#0f3468', ax - aw / 2, ay - ad / 2, aw, ad); B.box('#1f5a9c', ax - aw / 2, ay - ad / 2, aw, 7); for (const s of [-4, 4]) B.path('#f0f4fa', 2.4, [ax + s, ay - ad / 2 - 8], [ax + s, ay - ad / 2 + 11]);
  for (const [dx, dz] of [[-3.2, 1.6], [3, 0.6], [2.6, 2.6]]) { B.box('#d9f0ff', ax + dx * S - 7, ay + dz * S - 6, 14, 9); B.box('#fff', ax + dx * S - 7, ay + dz * S - 9, 14, 4); }

  // The Arctic Circle, lit in the snow.
  const cy = Y(V.circleZ), text = '66°33′07″N  ' + L(N('Arctic Circle', '북극권', '北極圏', '北极圈'));
  B.path('rgba(40,110,230,.3)', 13, [X(-EX + 1), cy], [X(EX - 1), cy]); g.setLineDash([20, 12]); B.path('#1f5fd0', 4.5, [X(-EX + 1), cy], [X(EX - 1), cy]); g.setLineDash([]);

  // ---- all that stands, far to near ----
  const T = [], at = (x, z, f) => T.push([Y(z), () => f(X(x), Y(z))]);
  // Woods: thick on both sides of the trail, clumps inside the village's edge.
  const offTrail = (x, y, d) => trail.every(([a, b]) => Math.abs(a - x) > d || Math.abs(b - y) > d);
  const gx = X(EX - 1), gate = Y(V.start.z);
  for (let i = 0; i < 2600 && T.length < 420; i++) {
    const x = 14 + rnd() * (PW - 28), y = hy + 26 + rnd() * (PH - hy - 30), h = 40 + rnd() * 26;
    if (x > X(-EX + 1) && x < gx && y > Y(-34) && y < Y(SZ - 1)) continue; // (the village itself)
    if (x > gx - 30 && Math.abs(y - gate) < 74 || x > X(-31) && x < X(15) && y < Y(SZ) + 62 && y > gate || !offTrail(x, y - h * 0.2, 31) || T.some((t) => Math.hypot(t.x - x, (t[0] - y) * 1.5) < 23)) continue;
    const t = [y, () => B.pine(x, y, h)]; t.x = x; T.push(t);
  }
  for (const [x, z, n] of [[-55, 20, 5], [-50, 34, 6], [-56, 46, 6], [-36, 33, 4], [52, 16, 4], [54, 32, 6], [50, 46, 6], [36, 40, 4], [-9, -31, 4], [9, -31, 3], [48, -28, 4], [-38, -29, 4], [20, 13.5, 2], [-16, 27, 3]]) for (let i = 0; i < n; i++) at(x + Math.cos(i * 2.4) * Math.sqrt(i) * 2.7, z + Math.sin(i * 2.4) * Math.sqrt(i) * 1.9, (a, b) => B.pine(a, b, 44 + (i * 13) % 24));
  for (const [x, z] of [[-8, 21], [12, 8.6], [-24, 26], [40, 15]]) at(x, z, (a, b) => B.snowman(a, b, 0.95));

  const front = (H, f) => at(H.x, H.z + H.d / 2, f);
  front(V.cabin, (x, y) => { // Santa's office: wings, tower, a red door
    for (const s of [-1, 1]) { B.long(x + s * 70, y - 8, 66, 36, 26, LOG, LOG2); B.pane(x + s * 74, y - 27, 17, 17); }
    B.logs(x, y - 62, 46, 82, LOG, LOG2); for (const s of [-10, 10]) B.pane(x + s, y - 118, 11, 15); B.poly('#c8102e', [x - 32, y - 142], [x, y - 200], [x + 32, y - 142]); B.rim([[x - 32, y - 142], [x, y - 200], [x + 32, y - 142]], 9); B.glow(x, y - 210, 26, '255,226,110', 0.9); g.font = '26px serif'; g.textAlign = 'center'; g.fillText('⭐', x, y - 201);
    B.gable(x, y, 96, 46, 44, LOG, LOG2, '#b9773a'); B.door(x, y, 24, 34, '#c8102e'); for (const s of [-31, 31]) B.pane(x + s, y - 26, 18, 18); B.tag('SANTA', x, y - 57, '#c8102e', '#fff', 15);
  });
  front(V.post, (x, y) => { // red walls, a clock over the porch, the yellow postbox
    B.long(x, y, 122, 42, 34, '#b8402f', '#8f2f22', 0.33); for (const s of [-43, 43]) { B.box('#2f6b4a', x + s - 15, y - 34, 30, 20); B.pane(x + s, y - 24, 18, 18, '#fff'); }
    B.gable(x, y + 3, 50, 40, 26, '#f3ecdc', '#ddd2bb', '#a23626'); B.door(x, y + 3, 22, 32, '#2f6b4a'); B.oval('#fff7e0', x, y - 48, 8); B.path('#23303f', 2, [x, y - 53], [x, y - 48], [x + 4, y - 48]); B.box('#ffc52e', x + 66, y - 21, 15, 15); B.box('#6b4a10', x + 72, y - 6, 3, 8); B.box('#6b4a10', x + 69, y - 17, 9, 2); B.tag('✉ POSTI', x, y - 80, '#ffc52e', INK, 13);
  });
  front(V.shops[0], (x, y) => { // souvenirs: a striped awning over lit windows
    B.long(x, y, 92, 42, 32, LOG, LOG2, -0.3); for (const s of [-29, 29]) B.pane(x + s, y - 18, 25, 18); B.door(x, y, 20, 29, '#1f6b3a'); for (let i = 0; i < 12; i++) B.poly(i % 2 ? '#fff' : '#1f9a4c', [x - 46 + i * 7.67, y - 40], [x - 38.3 + i * 7.67, y - 40], [x - 40 + i * 8.2, y - 29], [x - 49 + i * 8.2, y - 29]); g.font = '24px serif'; g.textAlign = 'center'; g.fillText('🎁', x, y - 49);
  });
  front(V.shops[1], (x, y) => { // the Christmas House: two floors, candy canes
    B.gable(x, y, 84, 62, 50, '#f6e9cf', '#e2cfa8', '#f3e0ba', 1); for (const s of [-1, 1]) { B.path('#7a4a2e', 4, [x + s * 40, y - 62], [x + s * 10, y - 100]); B.pane(x + s * 27, y - 20, 18, 18); for (let i = 0; i < 6; i++) B.box(i % 2 ? '#fff' : '#d8203a', x + s * 14 - 2.5, y - 6 - i * 6, 5, 6); } B.pane(x, y - 60, 26, 18); B.box('#2f8f4a', x - 17, y - 49, 34, 6); for (let i = 0; i < 4; i++) B.oval('#e2263a', x - 12 + i * 8, y - 46, 2); B.door(x, y, 19, 30, '#1f6b3a'); g.font = '20px serif'; g.textAlign = 'center'; g.fillText('🎄', x, y - 75);
  });
  front(V.clinic, (x, y) => { // the elves' hospital: white logs, mint, a heart
    B.gable(x, y, 94, 42, 44, '#f8f4ea', '#d9d2c0', '#ece5d4'); for (const s of [-31, 31]) { B.box('#4fbf90', x + s - 14, y - 32, 28, 20); B.pane(x + s, y - 22, 17, 17, '#4f9476'); } B.door(x, y, 21, 31, '#2f9a62'); B.oval('#fff', x, y - 57, 14); B.box('#e2263a', x - 3.4, y - 67, 6.8, 20); B.box('#e2263a', x - 10, y - 60.4, 20, 6.8);
  });
  front(V.sauna, (x, y) => { // the log sauna, birch stacked on its porch, steaming
    B.gable(x, y, 104, 40, 42, '#a5432f', '#83301f', '#8c3526', 1); B.oval('#6b3f20', x, y - 54, 10); B.oval(LIT, x, y - 54, 7.5); B.door(x, y, 22, 31, '#8a4a2a'); B.pane(x + 30, y - 24, 19, 17); for (let r = 0; r < 4; r++) for (let i = 0; i < 5; i++) B.oval(i % 2 ? '#f3ead6' : '#d3ae78', x - 45 + i * 6.6, y - 3 - r * 6, 3.2); B.box('#b87a40', x - 60, y - 1, 120, 7);
  });
  // The elves' homes, each in its own colour, the toy workshop and the gingerbread bakery.
  const PAINT = { red: ['#c42f2a', '#a02420'], yellow: ['#eda320', '#cc8412'], green: ['#2b8050', '#1f6640'], blue: ['#2f6fc0', '#23589e'], logs: [LOG, LOG2], plum: ['#a23a5e', '#86294a'] };
  for (const H of V.homes) front(H, (x, y) => { const [a, b] = PAINT[H.look]; B.gable(x, y, 50, 24, 27, a, b, a, 1); B.door(x, y, 13, 19, H.look === 'red' ? '#1f6b3a' : '#d8203a'); for (const q of [-1, 1]) B.pane(x + q * 16, y - 13, 9, 10); B.oval(LIT, x, y - 33, 5); });
  front(V.toys, (x, y) => { B.long(x, y, 100, 34, 28, '#a8407a', '#8c3064', 0.2); B.door(x, y, 18, 26, '#ffc12e'); for (const q of [-1, 1]) B.pane(x + q * 30, y - 17, 26, 17); g.font = '20px serif'; g.textAlign = 'center'; g.fillText('🧸', x, y - 40); });
  front(V.bakery, (x, y) => { B.gable(x, y, 72, 30, 34, '#b56a2c', '#a05a22', '#b56a2c', 1); B.door(x, y, 16, 23, '#7a4220'); for (const q of [-1, 1]) B.pane(x + q * 22, y - 16, 14, 13); g.font = '18px serif'; g.textAlign = 'center'; g.fillText('🍪', x, y - 36); });
  front(V.airport, (x, y) => { // the log terminal
    B.long(x, y, 156, 46, 36, LOG, LOG2); B.box('#23405f', x - 66, y - 35, 132, 25); for (let i = 0; i < 7; i++) if (i !== 3) B.pane(x - 57 + i * 19, y - 22, 15, 20, '#23405f'); B.door(x, y, 25, 33, '#1f5fa8'); B.tag('✈ ROVANIEMI', x, y - 63, '#12407f', '#fff', 15);
  });
  at(V.igloo.x, V.igloo.z + 3, (x, y) => { // the igloo café
    B.shadow(x + 6, y, 62, 10); B.glow(x, y, 90, '255,190,90', 0.35); g.beginPath(); g.ellipse(x, y, 56, 58, 0, Math.PI, 0); g.closePath(); B.fill('#f4f9ff'); g.save(); g.clip(); for (let r = 0; r < 5; r++) { B.path('#a9c4ea', 2.4, [x - 58, y - r * 13], [x + 58, y - r * 13]); for (let i = -5; i < 6; i++) B.path('#a9c4ea', 2, [x + i * 20 + (r % 2) * 10, y - r * 13], [x + i * 20 * 0.96 + (r % 2) * 10, y - r * 13 - 13]); } g.restore(); g.beginPath(); g.ellipse(x, y, 56, 58, 0, Math.PI, 0); B.line('#a9c4ea', 3);
    g.beginPath(); g.ellipse(x, y, 24, 31, 0, Math.PI, 0); B.fill('#dce9fb'); B.line('#9ab7e4', 3); g.beginPath(); g.ellipse(x, y, 15, 23, 0, Math.PI, 0); B.fill('#ffc65a'); g.font = '22px serif'; g.textAlign = 'center'; g.fillText('☕', x, y - 36);
  });
  const stall = (o, a, b, sign) => at(o.x, o.z + 1.4, (x, y) => { B.shadow(x + 4, y, 40, 7); B.glow(x, y - 14, 54); B.box('#6b3f20', x - 32, y - 44, 4, 44); B.box('#6b3f20', x + 28, y - 44, 4, 44); B.box('#a96b35', x - 34, y - 20, 68, 20); B.box('#e0aa6a', x - 37, y - 23, 74, 5); g.font = '22px serif'; g.textAlign = 'center'; g.fillText(sign, x, y - 24); for (let i = 0; i < 8; i++) B.poly(i % 2 ? b : a, [x - 34 + i * 8.5, y - 60], [x - 25.5 + i * 8.5, y - 60], [x - 30 + i * 10, y - 43], [x - 40 + i * 10, y - 43]); B.rim([[x - 33, y - 61], [x + 33, y - 61]], 7); });
  stall(V.stall, '#2f7fd8', '#fff', '🐟'); stall(V.wrap, '#d8203a', '#fff', '🎀');
  at(V.fire.x, V.fire.z + 1, (x, y) => { // the campfire, logs to sit on
    B.glow(x, y - 8, 120, '255,150,50', 0.75); B.oval('#dccba8', x, y, 46, 20); for (const [dx, dy] of [[-36, 4], [36, 4], [0, 19]]) { B.path('#6b3f20', 11, [x + dx - 11, y + dy], [x + dx + 11, y + dy]); B.path('#a96b35', 5, [x + dx - 11, y + dy - 2], [x + dx + 11, y + dy - 2]); } B.path('#5a3320', 8, [x - 15, y + 3], [x + 15, y - 4]); B.path('#7a4a2e', 8, [x - 15, y - 4], [x + 15, y + 3]);
    for (const [w, h, col] of [[17, 46, '#ff5a1f'], [12, 34, '#ff9a2a'], [7, 20, '#ffe36a']]) { g.beginPath(); g.moveTo(x, y - h); g.bezierCurveTo(x + w * 0.6, y - h * 0.6, x + w * 1.3, y - h * 0.3, x + w * 0.5, y); g.lineTo(x - w * 0.5, y); g.bezierCurveTo(x - w * 1.3, y - h * 0.35, x - w * 0.3, y - h * 0.5, x, y - h); B.fill(col); }
  });
  // The reindeer's round, with one sleigh out on it.
  const R = V.track; T.push([Y(R.z - R.rz), () => { for (const [w, col] of [[24, '#7f9fdc'], [18, '#e9f1ff']]) { g.beginPath(); g.ellipse(X(R.x), Y(R.z), R.rx * S, R.rz * S, 0, 0, 7); B.line(col, w); } for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, x = X(R.x + Math.cos(a) * (R.rx - 1.7)), y = Y(R.z + Math.sin(a) * (R.rz - 1.6)); B.box('#8a5a34', x - 2, y - 11, 4, 12); B.oval(SNOW, x, y - 11, 3.4, 2.4); } }]);
  at(R.x, R.z + R.rz, (x, y) => { B.path('#6b3f20', 2.4, [x - 34, y - 12], [x + 10, y - 9]); B.deer(x - 44, y + 4, 1.05); B.sleigh(x + 26, y + 4, 1.1); });
  at(R.x, R.z + 0.8, (x, y) => { B.pine(x - 26, y, 40); B.deer(x + 22, y, 0.85); });
  // The Husky Park: a fence, kennels under coloured roofs, the dogs.
  const H = V.husky, hx = X(H.x), hz = Y(H.z), hw = H.w * S, hd = H.d * S;
  T.push([hz - hd / 2, () => { B.box('#dfe9fb', hx - hw / 2, hz - hd / 2, hw, hd); B.oval('rgba(217,195,154,.8)', hx, hz + 8, hw * 0.4, hd * 0.3); for (let i = 0; i <= 9; i++) B.box('#7a4a2e', hx - hw / 2 + (hw / 9) * i - 2.5, hz - hd / 2 - 14, 5, 18); for (const d of [-9, -2]) B.path('#9a6236', 3.4, [hx - hw / 2, hz - hd / 2 + d], [hx + hw / 2, hz - hd / 2 + d]); }]);
  ['#d8203a', '#2f7fd8', '#1f9a4c', '#f0a92a'].forEach((col, i) => T.push([hz - hd / 2 + 34, () => { const x = hx - hw / 2 + 24 + i * 40, y = hz - hd / 2 + 36; B.box('#c98a4b', x - 13, y - 18, 26, 18); g.beginPath(); g.ellipse(x, y, 6, 12, 0, Math.PI, 0); B.fill('#3a2618'); B.poly(col, [x - 18, y - 16], [x, y - 33], [x + 18, y - 16]); B.rim([[x - 10, y - 25], [x, y - 34], [x + 10, y - 25]], 5); }]));
  T.push([hz + hd / 2, () => { B.dog(hx - 42, hz + 26, 1.35); B.dog(hx + 8, hz + 46, 1.35, '#8a5a3a'); B.dog(hx + 54, hz + 20, 1.35, '#39424f'); for (let i = 0; i <= 9; i++) B.box('#7a4a2e', hx - hw / 2 + (hw / 9) * i - 2.5, hz + hd / 2 - 14, 5, 18); for (const d of [-9, -2]) B.path('#9a6236', 3.4, [hx - hw / 2, hz + hd / 2 + d], [hx + hw / 2, hz + hd / 2 + d]); }]);
  const [sx, sy] = [X(TRAIL[0][0]), Y(TRAIL[0][1])]; // the start: a chequered line under its arch
  T.push([sy + 6, () => { for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) B.box((i + j) % 2 ? '#fff' : '#1b2430', sx - 18 + i * 6, sy - 6 + j * 6, 6, 6); for (const s of [-24, 24]) B.box('#7a4a2e', sx + s - 3, sy - 46, 6, 52); B.box('#12407f', sx - 28, sy - 58, 56, 21); g.font = '900 13px system-ui, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText('START', sx, sy - 41); B.rim([[sx - 28, sy - 61], [sx + 28, sy - 61]], 5); for (const s of [-28, 28]) B.glow(sx + s, sy - 60, 16); }]);
  // The big tree in the square, the signpost to the world's cities.
  at(V.tree.x, V.tree.z + 2, (x, y) => { B.glow(x, y - 40, 130, '255,214,110', 0.55); B.pine(x, y, 158); for (let r = 0; r < 7; r++) for (let i = 0; i <= r; i++) { const px = x + (i - r / 2) * 12.5, py = y - 132 + r * 17 + Math.abs(i - r / 2) * 3; B.oval(['#ff4a4a', '#ffd84a', '#5ab4ff', '#ff7ad0'][(r * 2 + i) % 4], px, py, 3.7); } g.font = '30px serif'; g.textAlign = 'center'; B.glow(x, y - 160, 34, '255,236,140', 0.95); g.fillText('⭐', x, y - 150); for (const [dx, col] of [[-26, '#d8203a'], [-10, '#2f7fd8'], [12, '#ffd84a'], [27, '#1f9a4c']]) { B.box(col, x + dx - 7, y - 6, 14, 12); B.box('#fff', x + dx - 1.4, y - 6, 2.8, 12); } });
  at(V.signpost.x, V.signpost.z, (x, y) => { B.box('#7a4a2e', x - 3, y - 58, 6, 58); for (const [dy, s, col] of [[-54, 1, '#d8203a'], [-41, -1, '#2f7fd8'], [-28, 1, '#1f9a4c'], [-16, -1, '#f0a92a']]) B.poly(col, [x - s * 6, y + dy], [x + s * 22, y + dy], [x + s * 29, y + dy + 5], [x + s * 22, y + dy + 10], [x - s * 6, y + dy + 10]); B.oval(SNOW, x, y - 59, 7, 4); });
  // The plane on its cleared strip, nose to the west.
  T.push([Y(V.plane.z - 3), () => { const x = X(V.plane.x), y = Y(V.plane.z); g.beginPath(); g.roundRect(x - 170, y - 26, 322, 62, 20); B.fill('#7d97c8'); g.setLineDash([16, 12]); B.path('#fff', 3, [x - 152, y + 22], [x + 134, y + 22]); g.setLineDash([]); }]);
  at(V.plane.x, V.plane.z + 1, (x, y) => {
    y -= 4; B.shadow(x + 4, y + 16, 118, 8); B.poly('#c9d6ea', [x + 6, y - 12], [x + 46, y - 46], [x + 62, y - 46], [x + 40, y - 12]); // far wing
    g.beginPath(); g.moveTo(x - 128, y + 2); g.quadraticCurveTo(x - 122, y - 19, x - 88, y - 20); g.lineTo(x + 84, y - 20); g.lineTo(x + 126, y - 12); g.quadraticCurveTo(x + 92, y + 12, x + 60, y + 13); g.lineTo(x - 98, y + 13); g.quadraticCurveTo(x - 122, y + 12, x - 128, y + 2); B.fill('#fff'); B.line('#8aa4d0', 2);
    B.poly('#1f6fe0', [x + 78, y - 20], [x + 108, y - 60], [x + 128, y - 60], [x + 122, y - 12]); B.oval('#ffd84a', x + 112, y - 44, 6); B.path('#1f6fe0', 5, [x - 122, y + 5], [x + 84, y + 5]); B.poly('#23405f', [x - 116, y - 10], [x - 98, y - 14], [x - 98, y - 5], [x - 120, y - 4]); for (let i = 0; i < 12; i++) B.box(LIT, x - 80 + i * 12.5, y - 11, 6, 8);
    B.poly('#dfe8f6', [x - 10, y + 2], [x + 32, y + 2], [x + 62, y + 42], [x + 44, y + 42]); B.oval('#1f6fe0', x + 12, y + 20, 13, 6);
  });
  T.sort((a, b) => a[0] - b[0]).forEach((t) => t[1]());

  // The Arctic Circle's own sign, at the line's west end; a compass; the frame.
  B.tag(text, X(-47), cy, '#1f5fd0', '#fff', numbered ? 34 : 21);
  { const x = 96, y = PH - 104; B.oval('rgba(255,255,255,.92)', x, y, 46); g.beginPath(); g.arc(x, y, 46, 0, 7); B.line('#c8102e', 5); for (let i = 0; i < 4; i++) { g.save(); g.translate(x, y); g.rotate(i * Math.PI / 2); B.poly(i ? '#7f9fdc' : '#e2263a', [0, -36], [9, -6], [0, 0]); B.poly(i ? '#c3d3f0' : '#ff7a80', [0, -36], [-9, -6], [0, 0]); g.restore(); } g.font = '900 24px system-ui, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.strokeStyle = '#c8102e'; g.lineWidth = 7; g.strokeText('N', x, y - 48); g.fillText('N', x, y - 48); }
  for (let i = 0; i < 60; i++) B.oval('rgba(255,255,255,.75)', rnd() * PW, rnd() * PH, 1.2 + rnd() * 2);
  g.strokeStyle = '#fff'; g.lineWidth = 22; g.strokeRect(0, 0, PW, PH); g.lineCap = 'butt'; g.setLineDash([26, 26]); g.strokeStyle = '#d8203a'; g.lineWidth = 16; g.strokeRect(0, 0, PW, PH); g.setLineDash([]);

  // Names on a wide screen; on a phone they'd be too small to read, so a number, and the names are listed below.
  PLACES.forEach(([name, o, dz], i) => {
    const y = (o.z - Z0 + dz) * S; let x = X(o.x);
    g.textAlign = 'center';
    if (numbered) { const ny = Math.min(y, PH - 50); B.oval('#fff', x, ny, 39); B.oval('#c8102e', x, ny, 34); g.fillStyle = '#fff'; g.font = '900 46px system-ui, sans-serif'; g.fillText(i + 1, x, ny + 16); return; }
    const t = L(name); g.font = '800 27px system-ui, sans-serif'; const w = g.measureText(t).width + 24;
    x = Math.min(Math.max(x, w / 2 + 18), PW - w / 2 - 18); // (a long name near the edge)
    g.beginPath(); g.roundRect(x - w / 2, y - 19, w, 38, 19); B.fill('#fff'); B.line('#c8102e', 3); g.fillStyle = INK; g.fillText(t, x, y + 10);
  });
  return c;
}

// here(): { x, z, ry } of me in the village; others(): [{ x, z }].
export function villageMap({ here, others }) {
  const numbered = Math.min(innerWidth, innerHeight) < 560, k = numbered ? 0.7 : 1, R = numbered ? 1.7 : 1; // R: marks a phone can show
  const wrap = document.createElement('div'), c = document.createElement('canvas'), under = base(k, numbered), g = c.getContext('2d');
  c.width = under.width; c.height = under.height;
  wrap.className = 'arc-map-wrap'; c.className = 'arc-map'; wrap.append(c);
  let pick = null; // the place chosen in the list
  const draw = () => {
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(under, 0, 0); g.scale(k, k);
    const beat = (Date.now() % 1000) / 1000;
    if (pick) { g.beginPath(); g.arc(X(pick.x), Y(pick.z), 60 + beat * 50, 0, 7); g.strokeStyle = `rgba(226,38,58,${1 - beat * 0.8})`; g.lineWidth = 12; g.stroke(); }
    for (const o of others()) { g.beginPath(); g.arc(X(o.x), Y(o.z), 12 * R, 0, 7); g.fillStyle = '#1fae4c'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke(); }
    const me = here();
    if (!me) return;
    g.save(); g.translate(X(me.x), Y(me.z)); g.scale(R, R); g.beginPath(); g.arc(0, 0, 30 + beat * 12, 0, 7); g.fillStyle = `rgba(226,38,58,${0.4 - beat * 0.25})`; g.fill();
    g.rotate(Math.PI - me.ry); g.beginPath(); g.moveTo(0, -25); g.lineTo(18, 18); g.lineTo(0, 9); g.lineTo(-18, 18); g.closePath(); g.fillStyle = '#e2263a'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 5; g.lineJoin = 'round'; g.stroke(); g.restore();
  };
  if (numbered) {
    const list = document.createElement('div'); list.className = 'arc-map-list';
    PLACES.forEach(([name, o], i) => { const b = document.createElement('button'), n = document.createElement('b'); n.textContent = i + 1; b.append(n, L(name)); b.onclick = () => { pick = pick === o ? null : o; for (const x of list.children) x.classList.toggle('on', x === b && !!pick); draw(); }; list.append(b); });
    wrap.append(list);
  }
  draw();
  const timer = setInterval(() => (c.isConnected ? draw() : clearInterval(timer)), 125);
  return wrap;
}
