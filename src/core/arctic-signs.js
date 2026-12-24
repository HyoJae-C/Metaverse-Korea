// The signs of Santa Claus Village (Yozi 12-25: "간판디자인같은것도 이쁘게 해주고
// 핀란드어도 있으면 더좋고"): painted wooden boards with a carved gold edge, snow on
// top, a picture in a medallion, the name in Finnish in large letters and
// under it your own language. Drawn on canvases, so nothing but the letters
// (public/assets/rovaniemi/sign-*.woff2, cut down to these words) is downloaded.
import * as THREE from 'three';
import { getLanguage, localName } from './i18n.js';

const N = (en, ko, ja, zh) => ({ en, ko, ja, zh });
const RED = '#b3202c', GREEN = '#1c7040', BLUE = '#1c4f94', BROWN = '#7d4220', NAVY = '#152f66', PLUM = '#7a2358', TEAL = '#146f78', AMBER = '#c26a10';
// h: the canvas' height for 1024 of width. New words need a new cut of the
// letters (signWords; until then a missing one comes out in the plain font).
export const SIGNS = {
  post: { fi: 'JOULUPUKIN PÄÄPOSTI', sub: N("Santa Claus' Main Post Office", '산타 중앙우체국', 'サンタの中央郵便局', '圣诞老人中央邮局'), icon: 'letter', color: RED },
  office: { fi: 'JOULUPUKIN KAMMARI', sub: N("Santa Claus' Office", '산타 사무실', 'サンタのオフィス', '圣诞老人办公室'), icon: 'santa', color: GREEN },
  gift: { fi: 'MATKAMUISTOT', sub: N('Souvenirs', '기념품 가게', 'おみやげ屋', '纪念品店'), icon: 'hat', color: BLUE },
  xmas: { fi: 'JOULUTALO', sub: N('Christmas House', '크리스마스 하우스', 'クリスマスハウス', '圣诞屋'), icon: 'tree', color: GREEN },
  sauna: { fi: 'SAUNA', sub: N('Warm up, then the ice hole!', '데우고 나서 얼음 구멍으로!', '温まったら氷の穴へ！', '热身后去冰洞！'), icon: 'sauna', color: AMBER },
  clinic: { fi: 'TONTTUSAIRAALA', sub: N('Elf Hospital', '엘프 병원', 'エルフ病院', '精灵医院'), icon: 'heart', color: TEAL },
  cafe: { fi: 'IGLUKAHVILA', sub: N('Igloo Café', '이글루 카페', 'イグルーカフェ', '冰屋咖啡馆'), icon: 'cup', color: BROWN },
  fish: { fi: 'TONTUN KALAKAUPPA', sub: N('Elf Fish Shop', '엘프 생선 가게', 'エルフの魚屋', '精灵鱼店'), icon: 'fish', color: BLUE },
  wrap: { fi: 'LAHJAPAKETOINTI', sub: N('Gift wrapping job', '선물 포장 아르바이트', 'ギフト包装バイト', '礼物包装打工'), icon: 'gift', color: RED },
  pilkki: { fi: 'PILKKIMINEN', sub: N('Ice fishing', '얼음낚시', '氷上釣り', '冰钓'), icon: 'fish', color: TEAL },
  circle: { fi: "NAPAPIIRI 66°33'", sub: N('The Arctic Circle', '여기부터 북극권', 'ここから北極圏', '由此进入北极圈'), icon: 'flake', color: NAVY, h: 200 },
  sleigh: { fi: 'POROAJELU', sub: N('Reindeer sleigh ride', '순록 썰매 타는 곳', 'トナカイのそり', '驯鹿雪橇'), icon: 'deer', color: BROWN },
  husky: { fi: 'HUSKYPUISTO', sub: N('Husky Park', '허스키 공원', 'ハスキーパーク', '哈士奇公园'), icon: 'husky', color: BLUE },
  race: { fi: 'LÄHTÖ · MAALI', sub: N('Husky race start & finish', '허스키 경주 출발·도착', 'ハスキーレース スタート・ゴール', '哈士奇比赛 起点・终点'), icon: 'husky', color: RED, h: 236 },
  lane: { fi: 'TONTTUKUJA', sub: N('Elf Lane', '엘프 골목', 'エルフ小路', '精灵小巷'), icon: 'hat', color: GREEN },
  toys: { fi: 'LELUPAJA', sub: N('Toy workshop', '장난감 공방', 'おもちゃ工房', '玩具工坊'), icon: 'bear', color: PLUM },
  bakery: { fi: 'LEIPOMO', sub: N('Bakery', '엘프 빵집', 'エルフのパン屋', '精灵面包房'), icon: 'cookie', color: BROWN },
  airport: { fi: 'ROVANIEMEN LENTOASEMA', sub: N('Rovaniemi Airport', '로바니에미 공항', 'ロヴァニエミ空港', '罗瓦涅米机场'), icon: 'plane', color: BLUE, h: 200 },
  hello: { fi: 'TERVETULOA!', sub: N("Welcome to Santa's village", '산타의 마을에 온 걸 환영해요', 'サンタの村へようこそ', '欢迎来到圣诞老人村'), icon: 'santa', color: RED, h: 200 },
  gate: { fi: 'PORTTI', sub: N('Gate to Seoul Gimpo', '서울 김포행 타는 곳', 'ソウル金浦行き', '前往首尔金浦'), icon: 'plane', color: BLUE, h: 172 },
  pass: { fi: 'PASSINTARKASTUS', sub: N('Passport control', '핀란드 입국 심사', '入国審査', '入境检查'), icon: 'stamp', color: NAVY, h: 272 },
  bags: { fi: 'MATKATAVARAT', sub: N('Baggage', '짐 찾는 곳', '手荷物', '行李提取'), icon: 'bag', color: AMBER, h: 272 },
  apron: { fi: 'EI PÄÄSYÄ', sub: N('Planes only · board through the airport', '비행기 구역 · 공항 안으로 타요', '飛行機エリア・空港から搭乗', '飞机区域・请从机场登机'), icon: 'plane', color: RED },
  santa: { fi: 'JOULUPUKKI', sub: N('Santa Claus', '산타클로스', 'サンタクロース', '圣诞老人'), icon: 'santa', color: RED },
  records: { fi: 'TULOSTAULU', sub: N('Husky race records', '허스키 경주 순위', 'ハスキーレース順位', '哈士奇比赛排行'), icon: 'cup1', color: RED },
};
const EMPTY = N('Set the first record!', '첫 기록을 남겨 봐요!', '最初の記録を残そう！', '来创造第一个纪录吧！');
export const signWords = (lang) => [...Object.values(SIGNS).map((s) => s.sub[lang]), EMPTY[lang]].join('');

// ---- the letters: Lilita One for the Finnish, your language's own display font under it ----
const PLAIN = '"Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif';
const asked = {}, waiting = new Set();
function letters(name) {
  if (asked[name] || typeof FontFace === 'undefined') return;
  const base = import.meta.env?.BASE_URL || '/';
  const f = asked[name] = new FontFace('village-' + name, `url(${base}assets/rovaniemi/sign-${name}.woff2)`);
  f.load().then(() => { document.fonts.add(f); for (const draw of waiting) draw(); }).catch(() => {});
}
const own = () => { const l = getLanguage(); return ['ko', 'ja', 'zh'].includes(l) ? l : 'fi'; };
const face = (px, name = 'fi') => `400 ${px}px "village-${name}", "village-fi", ${PLAIN}`;
const words = (o) => localName(o, getLanguage()) || o.en;

// A canvas material that is painted again when the letters arrive.
function painted(w, h, draw) {
  letters('fi'); if (own() !== 'fi') letters(own());
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const paint = () => { const g = c.getContext('2d'); g.clearRect(0, 0, w, h); g.save(); draw(g, w, h); g.restore(); t.needsUpdate = true; };
  paint(); waiting.add(paint); t.addEventListener('dispose', () => waiting.delete(paint));
  const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.3 });
  m.userData.paint = paint;
  return m;
}

const mix = (hex, k) => { const c = new THREE.Color(hex); return '#' + (k > 0 ? c.lerp(new THREE.Color('#ffffff'), k) : c.lerp(new THREE.Color('#000000'), -k)).getHexString(); };
const dot = (g, c, x, y, rx, ry = rx, rot = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fill(); };
const poly = (g, c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
const line = (g, c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
const rect = (g, c, x, y, w, h, r = 0) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };

// The medallions' pictures, 100 across around (0, 0).
const ICONS = {
  letter(g) { rect(g, '#fff', -36, -22, 72, 48, 5); line(g, '#c8a878', 4, [-34, -20], [0, 8], [34, -20]); dot(g, '#d8203a', 0, 10, 10); dot(g, '#ff7a86', -2, 8, 3.5); },
  santa(g) { dot(g, '#ffd9b8', 0, 2, 23); dot(g, '#fff', 0, 20, 25, 20); dot(g, '#ffd9b8', 0, 4, 17, 12); poly(g, '#d8203a', [-25, -6], [25, -6], [10, -34], [34, -22], [30, -14], [16, -40], [-6, -38]); rect(g, '#fff', -28, -13, 56, 12, 6); dot(g, '#fff', 33, -14, 7.5); dot(g, '#22170f', -8, 3, 2.8); dot(g, '#22170f', 8, 3, 2.8); dot(g, '#ff9a8a', 0, 9, 4); dot(g, '#fff', -7, 15, 8, 4, 0.3); dot(g, '#fff', 7, 15, 8, 4, -0.3); },
  hat(g) { poly(g, '#1f9a4c', [-28, 16], [28, 16], [14, -16], [30, -34], [2, -30], [-14, -10]); rect(g, '#d8203a', -33, 11, 66, 16, 8); for (let i = 0; i < 5; i++) dot(g, '#fff', -26 + i * 13, 19, 3); dot(g, '#ffd84a', 30, -34, 8); },
  tree(g) { rect(g, '#7a4a2e', -5, 26, 10, 14); for (const [y, w] of [[30, 32], [12, 26], [-6, 19]]) poly(g, '#1f8a4a', [-w, y], [w, y], [0, y - 32]); poly(g, '#ffd23c', ...Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 5 : 12; return [Math.cos(a) * r, -36 + Math.sin(a) * r]; })); for (const [x, y, c] of [[-12, 22, '#ff4a4a'], [8, 24, '#ffd84a'], [0, 6, '#5ab4ff'], [-7, -8, '#ff4a4a'], [12, 8, '#ffd84a']]) dot(g, c, x, y, 4); },
  sauna(g) { for (const [x, c] of [[-18, '#ff9a3a'], [0, '#ffd23c'], [18, '#ff9a3a']]) { g.strokeStyle = c; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, 6); g.bezierCurveTo(x - 12, -8, x + 12, -20, x, -36); g.stroke(); } poly(g, '#a86a38', [-30, 12], [30, 12], [23, 38], [-23, 38]); line(g, '#6b3f20', 3.5, [-27, 21], [27, 21]); line(g, '#6b3f20', 3.5, [-25, 31], [25, 31]); },
  heart(g) { g.fillStyle = '#e8324a'; g.beginPath(); g.moveTo(0, 34); g.bezierCurveTo(-54, -4, -30, -42, 0, -16); g.bezierCurveTo(30, -42, 54, -4, 0, 34); g.fill(); g.save(); g.rotate(-0.5); rect(g, '#ffe2bd', -26, -9, 52, 18, 9); rect(g, '#f3c48f', -9, -9, 18, 18); g.restore(); },
  cup(g) { rect(g, '#d8203a', -27, -8, 46, 40, [4, 4, 16, 16]); g.strokeStyle = '#d8203a'; g.lineWidth = 7; g.beginPath(); g.arc(20, 8, 11, -1.4, 1.4); g.stroke(); dot(g, '#5a2f16', -4, -8, 23, 6); dot(g, '#fff', -11, -10, 7, 4.5); dot(g, '#fff', 3, -9, 7, 4.5); for (const x of [-13, 3]) { g.strokeStyle = '#b9c8dc'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, -19); g.bezierCurveTo(x - 8, -26, x + 8, -30, x, -38); g.stroke(); } },
  fish(g) { poly(g, '#2f7fd8', [18, 0], [40, -20], [36, 0], [40, 20]); dot(g, '#3f9be8', -4, 0, 31, 18); dot(g, '#d9f0ff', -6, 7, 24, 8); poly(g, '#2f7fd8', [-6, -16], [12, -28], [14, -12]); dot(g, '#fff', -21, -4, 6); dot(g, '#12233a', -22, -4, 3); },
  gift(g) { rect(g, '#d8203a', -28, -8, 56, 42, 4); rect(g, '#f0485a', -33, -18, 66, 15, 4); rect(g, '#ffd84a', -6, -18, 12, 52); for (const s of [-1, 1]) dot(g, '#ffd84a', s * 13, -27, 13, 8, s * 0.5); dot(g, '#e2a51e', 0, -22, 6); },
  flake(g) { for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * Math.PI / 3); line(g, '#2f8fe0', 6, [0, 0], [0, -37]); line(g, '#2f8fe0', 5, [-11, -33], [0, -22], [11, -33]); g.restore(); } dot(g, '#8fd0ff', 0, 0, 7); },
  deer(g) { for (const s of [-1, 1]) { line(g, '#a8743c', 6, [s * 9, -14], [s * 20, -28], [s * 17, -41]); line(g, '#a8743c', 5, [s * 20, -28], [s * 34, -33]); dot(g, '#8a5a34', s * 23, -8, 11, 5.5, s * -0.4); } dot(g, '#9a683c', 0, 4, 18, 26); dot(g, '#e8cfa6', 0, 19, 13, 12); dot(g, '#e8202c', 0, 14, 8); dot(g, '#fff', -2.5, 11, 2.4); dot(g, '#22170f', -8, -4, 3); dot(g, '#22170f', 8, -4, 3); },
  husky(g) { for (const s of [-1, 1]) { poly(g, '#46566c', [s * 30, -6], [s * 27, -40], [s * 4, -22]); poly(g, '#f2b8b0', [s * 25, -14], [s * 23, -31], [s * 12, -21]); } dot(g, '#46566c', 0, 0, 31, 28); for (const s of [-1, 1]) { dot(g, '#fff', s * 13, 10, 15, 19, s * 0.35); dot(g, '#fff', s * 12, -13, 6, 4, s * 0.4); } dot(g, '#fff', 0, 18, 15, 14); for (const s of [-1, 1]) { dot(g, '#2f9bf0', s * 12, -2, 5.2); dot(g, '#0f1a28', s * 12, -2, 2.6); } dot(g, '#1a1f28', 0, 11, 7, 5); poly(g, '#ff7486', [-5, 20], [5, 20], [3, 33], [-3, 33]); },
  bear(g) { for (const s of [-1, 1]) { dot(g, '#a8683a', s * 22, -22, 12); dot(g, '#e8b88a', s * 22, -22, 6); } dot(g, '#b87844', 0, 0, 31, 28); dot(g, '#f3d3ac', 0, 11, 16, 12); dot(g, '#22170f', 0, 5, 6, 4.4); dot(g, '#22170f', -12, -5, 3.6); dot(g, '#22170f', 12, -5, 3.6); poly(g, '#d8203a', [0, 32], [-18, 24], [-18, 40]); poly(g, '#d8203a', [0, 32], [18, 24], [18, 40]); },
  cookie(g) { dot(g, '#b5692e', 0, -20, 16); for (const [x, y] of [[-27, -2], [27, -2], [-15, 32], [15, 32]]) line(g, '#b5692e', 17, [0, 4], [x, y]); dot(g, '#b5692e', 0, 8, 15, 18); dot(g, '#fff', -6, -23, 2.8); dot(g, '#fff', 6, -23, 2.8); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(0, -18, 7, 0.4, 2.7); g.stroke(); dot(g, '#d8203a', 0, 0, 4); dot(g, '#1f9a4c', 0, 12, 4); },
  plane(g) { g.save(); g.rotate(-0.5); poly(g, '#8fc4f2', [-6, -4], [-16, -36], [-6, -36], [14, -4]); poly(g, '#5a9fe0', [-6, 4], [-16, 36], [-6, 36], [14, 4]); poly(g, '#5a9fe0', [-28, 0], [-38, -16], [-30, -16], [-16, 0]); dot(g, '#2f7fd8', 0, 0, 36, 8.5); dot(g, '#fff', 24, -2, 5, 3); g.restore(); },
  stamp(g) { rect(g, '#7a1f2a', -26, -36, 52, 72, 6); g.strokeStyle = '#ffd84a'; g.lineWidth = 4; g.beginPath(); g.arc(0, -6, 15, 0, 7); g.stroke(); line(g, '#ffd84a', 3, [-15, -6], [15, -6]); line(g, '#ffd84a', 3, [0, -21], [0, 9]); line(g, '#ffd84a', 4, [-13, 22], [13, 22]); },
  bag(g) { g.strokeStyle = '#5a3218'; g.lineWidth = 7; g.strokeRect(-12, -35, 24, 16); rect(g, '#c8602a', -34, -22, 68, 52, 9); rect(g, '#8a3a16', -20, -22, 7, 52); rect(g, '#8a3a16', 13, -22, 7, 52); dot(g, '#ffd84a', 0, 4, 5); },
  cup1(g) { for (const s of [-1, 1]) { g.strokeStyle = '#e2a51e'; g.lineWidth = 7; g.beginPath(); g.arc(s * 22, -16, 11, 0, 7); g.stroke(); } rect(g, '#ffcb2e', -22, -34, 44, 40, [4, 4, 22, 22]); rect(g, '#e2a51e', -5, 4, 10, 18); rect(g, '#7a4a2e', -20, 20, 40, 14, 4); dot(g, '#fff3b8', -10, -18, 4, 10); },
};

// The board: dark carved wood, a gold line, the painted panel, snow lying along the top.
function board(g, w, h, color, { snow = true } = {}) {
  const e = Math.round(h * 0.055) + 4;
  rect(g, '#4a2714', 2, 2, w - 4, h - 4, h * 0.13);
  g.strokeStyle = '#8f5a2e'; g.lineWidth = e * 0.45; g.beginPath(); g.roundRect(e * 0.6, e * 0.6, w - e * 1.2, h - e * 1.2, h * 0.11); g.stroke();
  const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, mix(color, 0.14)); q.addColorStop(0.55, color); q.addColorStop(1, mix(color, -0.4));
  rect(g, q, e * 1.5, e * 1.5, w - e * 3, h - e * 3, h * 0.08);
  g.save(); g.beginPath(); g.roundRect(e * 1.5, e * 1.5, w - e * 3, h - e * 3, h * 0.08); g.clip();
  for (let i = 1; i < 4; i++) { rect(g, 'rgba(0,0,0,.16)', 0, h * i / 4, w, 3); rect(g, 'rgba(255,255,255,.08)', 0, h * i / 4 + 3, w, 2); }
  for (let i = 0; i < 26; i++) dot(g, `rgba(255,255,255,${0.12 + (i % 4) * 0.07})`, (i * 0.618 % 1) * w, (i * 0.377 % 1) * h, 2 + i % 3);
  g.restore();
  g.strokeStyle = '#f0b93a'; g.lineWidth = Math.max(3, h * 0.016); g.beginPath(); g.roundRect(e * 2.1, e * 2.1, w - e * 4.2, h - e * 4.2, h * 0.06); g.stroke();
  if (!snow) return;
  g.fillStyle = '#c4d6f0'; edge(g, w, h, 5); g.fillStyle = '#ffffff'; edge(g, w, h, 0);
}
function edge(g, w, h, dy) { // snow with drips
  g.beginPath(); g.moveTo(4, h * 0.16 + dy); g.quadraticCurveTo(2, 1, h * 0.12, 1); g.lineTo(w - h * 0.12, 1); g.quadraticCurveTo(w - 2, 1, w - 4, h * 0.16 + dy);
  const n = Math.round(w / (h * 0.26)), s = (w - 8) / n;
  for (let i = 0; i < n; i++) { const x = w - 4 - i * s, d = h * (0.055 + ((i * 5) % 4) * 0.026) + dy; g.quadraticCurveTo(x - s * 0.1, d + h * 0.05, x - s * 0.5, d); g.quadraticCurveTo(x - s * 0.9, d - h * 0.05, x - s, (i % 2 ? h * 0.1 : h * 0.06) + dy); }
  g.closePath(); g.fill();
}
function medal(g, icon, x, y, r) {
  dot(g, 'rgba(0,0,0,.35)', x + 3, y + 5, r); dot(g, '#f0b93a', x, y, r); dot(g, '#a86a14', x, y, r * 0.93); dot(g, '#fff6de', x, y, r * 0.88);
  g.save(); g.translate(x, y); g.scale(r * 0.0185, r * 0.0185); ICONS[icon]?.(g); g.restore();
}
// One line that fits, thick-edged; `gold` fills it from cream to gold.
function says(g, text, x, y, px, max, name, gold) {
  do g.font = face(px, name); while (g.measureText(text).width > max && (px -= 2) > 12);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.strokeStyle = 'rgba(30,10,4,.85)'; g.lineWidth = px * (gold ? 0.2 : 0.22); g.strokeText(text, x, y + px * 0.05); g.strokeText(text, x, y);
  if (gold) { const q = g.createLinearGradient(0, y - px * 0.4, 0, y + px * 0.4); q.addColorStop(0, '#fffbe8'); q.addColorStop(0.5, '#ffe9a0'); q.addColorStop(1, '#ffbe32'); g.fillStyle = q; } else g.fillStyle = '#ffffff';
  g.fillText(text, x, y);
}

/** A sign of the village as a material; its shape is signShape(id). */
export function villageSign(id) {
  const s = SIGNS[id], W = 1024, H = s.h || 256;
  return painted(W, H, (g) => {
    board(g, W, H, s.color);
    const r = H * 0.34, mx = H * 0.52, x = (mx + r + W - H * 0.12) / 2, max = W - H * 0.2 - (mx + r) - 24;
    medal(g, s.icon, mx, H * 0.53, r);
    says(g, s.fi, x, H * 0.43, H * 0.42, max, 'fi', true);
    says(g, words(s.sub), x, H * 0.755, H * 0.21, max, own(), false);
  });
}
export const signShape = (id) => (SIGNS[id].h || 256) / 1024;

// A sign with a body: the board's thickness, snow on top, iron straps, warm
// bulbs along it. b: a Batch; two: read from both sides.
export function hangSign(to, b, id, w, x, y, z, ry = 0, { two = false, bulbs = null, straps = 0 } = {}) {
  const h = w * signShape(id), c = Math.cos(ry), s = Math.sin(ry), at = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c];
  b.box(w * 0.985, h * 0.95, 0.12, x, y, z, '#4a2714', { ry });
  b.add(new THREE.CapsuleGeometry(0.11, w * 0.93, 3, 8).rotateZ(Math.PI / 2), '#f8fbff', x, y + h / 2 + 0.03, z, { ry, sy: 0.8, sz: 1.25 });
  for (const k of two ? [1, -1] : [1]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), k > 0 ? villageSign(id) : to.children[to.children.length - 1].material), [px, pz] = at(0, k * 0.075);
    m.position.set(px, y, pz); m.rotation.y = ry + (k > 0 ? 0 : Math.PI); to.add(m);
  }
  if (straps) for (const k of [-0.38, 0.38]) { const [px, pz] = at(k * w, 0); b.box(0.05, straps, 0.05, px, y + h / 2 + straps / 2, pz, '#2a2320', { ry }); }
  if (bulbs) for (let i = 0, n = Math.round(w / 0.42); i <= n; i++) { const [px, pz] = at((i / n - 0.5) * w * 0.97, 0.13); bulbs.push([px, y - h / 2 - 0.02, pz]); if (two) { const [qx, qz] = at((i / n - 0.5) * w * 0.97, -0.13); bulbs.push([qx, y - h / 2 - 0.02, qz]); } }
}

// A finger of the signpost: a painted plank cut to a point (left: it points left).
export function arrowSign(name, km, color, left = false) {
  return painted(512, 136, (g, w, h) => {
    const shape = (o) => { const p = [[o, o], [w - 74, o], [w - o * 1.4, h / 2], [w - 74, h - o], [o, h - o], [o + 18, h / 2]]; return left ? p.map(([x, y]) => [w - x, y]) : p; };
    poly(g, '#4a2714', ...shape(3)); poly(g, '#f0b93a', ...shape(11)); poly(g, color, ...shape(15));
    says(g, name, w / 2 + (left ? 20 : -20), h * 0.42, 54, w - 150, own(), true); says(g, km, w / 2 + (left ? 20 : -20), h * 0.78, 27, w - 170, 'fi', false);
  });
}

// The husky race's record board: who is fastest, readable from the way (Yozi
// 12-25: "허스키 기록표도 사람들이 그냥 나무판인줄알듯"). show(rows): [{ name, ms, me }].
export const RECORD_ROWS = 5;
const clock = (ms) => `${Math.floor(ms / 60000)}:${(ms % 60000 / 1000).toFixed(2).padStart(5, '0')}`;
export function recordBoard() {
  let rows = [];
  const mat = painted(1024, 800, (g, W, H) => {
    board(g, W, H * 0.98, NAVY, { snow: false });
    g.save(); g.translate(26, 20); g.scale((W - 52) / 1024, (W - 52) / 1024); board(g, 1024, 226, RED);
    medal(g, 'cup1', 118, 120, 80); medal(g, 'husky', 906, 120, 80);
    says(g, SIGNS.records.fi, 512, 100, 104, 620, 'fi', true); says(g, words(SIGNS.records.sub), 512, 180, 50, 600, own(), false);
    g.restore();
    const top = 262, step = 98, medals = ['#ffcb2e', '#d5dee8', '#d98b4a'];
    for (let i = 0; i < RECORD_ROWS; i++) {
      const y = top + i * step, r = rows[i];
      rect(g, r?.me ? '#1f7a44' : i % 2 ? '#1d3f80' : '#2a56a6', 112, y, W - 224, step - 12, 20);
      dot(g, medals[i] || '#5a7ec0', 162, y + 43, 34); g.font = face(44); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = i < 3 ? '#4a2714' : '#fff'; g.fillText(String(i + 1), 162, y + 46);
      g.fillStyle = r ? '#fff' : '#8fb0e4'; g.textAlign = 'left'; g.font = `800 46px ${PLAIN}`;
      g.fillText(r ? String(r.name || '?').slice(0, 16) : !rows.length && !i ? words(EMPTY) : '· · ·', 216, y + 45, 420);
      g.font = face(54); g.textAlign = 'right'; g.fillStyle = r ? '#ffd84a' : '#6f93cf'; g.fillText(r ? clock(r.ms) : '-:--.--', W - 136, y + 46);
    }
  });
  return { mat, show(list) { rows = (list || []).slice(0, RECORD_ROWS); mat.userData.paint(); } };
}
