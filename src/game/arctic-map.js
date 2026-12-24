// The map of Santa Claus Village (Yozi 12-23: "지도는 로바니에미 지도로 대체되는 거야"):
// what the map button opens in Rovaniemi. Drawn from the village's own layout
// (core/arctic-site.js), so it is always where things are; you and the friends
// there move on it live.
import { ARCTIC_LAYOUT as V, ROOM_ARCTIC } from '../core/arctic-site.js';
import { TRAIL, LAP, trailAt } from '../core/husky-trail.js';
import { getLanguage, localName } from '../core/i18n.js';

const N = (en, ko, ja, zh) => ({ en, ko, ja, zh });
const L = (o) => localName(o, getLanguage());
export const MAP_TITLE = N('Santa Claus Village, Rovaniemi', '로바니에미 산타 마을 지도', 'サンタクロース村の地図', '圣诞老人村地图');
const PLACES = [
  ['🎅', N("Santa's office", '산타 사무실', 'サンタのオフィス', '圣诞老人办公室'), V.cabin, -62],
  ['📮', N('Main post office', '중앙우체국', '中央郵便局', '中央邮局'), V.post],
  ['🎁', N('Souvenirs', '기념품 가게', 'おみやげ屋', '纪念品店'), V.shops[0]],
  ['🎄', N('Christmas House', '크리스마스 하우스', 'クリスマスハウス', '圣诞屋'), V.shops[1], -62],
  ['🏥', N('Elf Hospital', '엘프 병원', 'エルフ病院', '精灵医院'), V.clinic],
  ['🎣', N('Ice fishing', '얼음낚시', '氷上釣り', '冰钓'), V.lake],
  ['🔥', N('Campfire', '모닥불', 'たき火', '篝火'), V.fire],
  ['☕', N('Igloo Café', '이글루 카페', 'イグルーカフェ', '冰屋咖啡馆'), V.igloo],
  ['🎀', N('Gift wrapping', '선물 포장', 'ギフト包装', '礼物包装'), V.wrap],
  ['🐟', N('Fish shop', '생선 가게', '魚屋', '鱼店'), V.stall],
  ['🦌', N('Reindeer sleigh', '순록 썰매', 'トナカイのそり', '驯鹿雪橇'), V.track],
  ['🐕', N('Husky race', '허스키 경주', 'ハスキーレース', '哈士奇比赛'), V.husky],
  ['🧖', N('Sauna', '사우나', 'サウナ', '桑拿'), V.sauna, -62],
  ['🧊', N('Ice hole', '얼음물 입수', '氷の穴', '冰洞'), V.avanto],
  ['🛂', N('Airport', '공항', '空港', '机场'), V.airport],
  ['✈️', N('To Gimpo', '김포행 비행기', '金浦行き', '飞往金浦'), V.plane],
];
const S = 9, W = 140, Z0 = -50, Z1 = ROOM_ARCTIC.d / 2 + 8; // canvas pixels a metre; what it shows, in metres
// The village to scale; the husky trail in the woods round it drawn nearer than it is.
const near = (v, a, b) => (v < a ? a + (v - a) * 0.24 : v > b ? b + (v - b) * 0.24 : v);
const EX = ROOM_ARCTIC.w / 2, NZ = -39, SZ = ROOM_ARCTIC.d / 2;
const X = (x) => (near(x, -EX, EX) + W / 2) * S, Y = (z) => (near(z, NZ, SZ) - Z0) * S;

function base() {
  const c = document.createElement('canvas');
  c.width = W * S; c.height = (Z1 - Z0) * S;
  const g = c.getContext('2d');
  g.fillStyle = '#e8f0f8'; g.fillRect(0, 0, c.width, c.height);
  const tree = (x, z, k) => { for (const [r, h, y, f] of [[1.5, 2.6, 0, '#2c5a4a'], [1, 1.5, -1.3, '#f8fbff']]) { g.fillStyle = f; g.beginPath(); g.moveTo(X(x), Y(z + (y - h) * k)); g.lineTo(X(x + r * k), Y(z + y * k)); g.lineTo(X(x - r * k), Y(z + y * k)); g.fill(); } };
  for (let i = 0; i < 38; i++) tree(-61 + i * 3.3, -34 + (i * 7 % 4), 1 + (i * 3 % 4) * 0.12);
  for (let i = 0; i < 24; i++) for (const s of [-1, 1]) if (s < 0 || Math.abs(-28 + i * 3.3 - V.start.z) > 7) tree(s * (60.4 - (i * 5 % 3) * 0.5), -28 + i * 3.3, 0.9);
  // Trodden ways.
  g.lineCap = g.lineJoin = 'round';
  const hub = [0, 5], ways = [[[V.airport.x, V.airport.z - 4], [3, 24], [0, 14], hub], [hub, [-6, 0], [-4, -12], [V.cabin.x, V.cabin.z + 6]], [hub, [6, 0], [5, -12], [V.cabin.x, V.cabin.z + 6]], [[-4, -12], [V.post.x, V.post.z + 5]], [[5, -12], [V.shops[0].x, V.shops[0].z + 5], [V.shops[1].x, V.shops[1].z + 5]], [[-6, 0], [V.lake.x + 9, V.lake.z + 4]], [[-6, 4], [-18, 12], [V.fire.x + 3, V.fire.z]], [[6, 2], [V.igloo.x - 5, V.igloo.z]], [[6, 0], [V.wrap.x, V.wrap.z + 2]], [[1, 16], [9, 19], [V.track.x - 9, V.track.z - 3]], [[6, 0], [30, -1], [V.gate.x, V.gate.z], [V.start.x, V.start.z]], [[-18, 12], [-36, 9.5], [-51, 6], [-53, -5], [V.sauna.x, V.sauna.z + 5]], [[V.sauna.x, V.sauna.z + 5], [V.avanto.x, -9]], [[-6, 0], [-16.5, -4], [-17, -13], [V.stall.x, V.stall.z + 1.6]]];
  for (const [w, col] of [[3, '#c3d0e2'], [2.2, '#f7f2e6']]) { g.strokeStyle = col; g.lineWidth = w * S; for (const p of ways) { g.beginPath(); p.forEach(([x, z], i) => (i ? g.lineTo(X(x), Y(z)) : g.moveTo(X(x), Y(z)))); g.stroke(); } }
  const disc = (o, r, f, st) => { g.beginPath(); g.arc(X(o.x), Y(o.z), r * S, 0, 7); g.fillStyle = f; g.fill(); if (st) { g.strokeStyle = st; g.lineWidth = 3; g.stroke(); } };
  disc(V.square, V.square.r, '#f7f2e6', '#c3d0e2');
  disc(V.lake, V.lake.r, '#a9d4ee', '#ffffff'); disc(V.pond, V.pond.r, '#a9d4ee', '#ffffff');
  const A = V.avanto; g.fillStyle = '#1f4a74'; g.fillRect(X(A.x - A.w / 2), Y(A.z - A.d / 2), A.w * S, A.d * S);
  g.fillStyle = '#c08a55'; g.fillRect(X(A.x - 1), Y(-9.4), 2 * S, (A.z - A.d / 2 + 9.4) * S);
  // The husky trail, its start and the park's yard.
  for (const [w, col] of [[4.6, '#b9c9de'], [3, '#ffffff']]) { g.strokeStyle = col; g.lineWidth = w * S * 0.6; g.beginPath(); for (let s = 0; s <= LAP; s += 3) { const p = trailAt(s); if (s) g.lineTo(X(p.x), Y(p.z)); else g.moveTo(X(p.x), Y(p.z)); } g.closePath(); g.stroke(); }
  g.strokeStyle = '#d7262e'; g.lineWidth = 7; g.beginPath(); g.moveTo(X(TRAIL[0][0] - 9), Y(TRAIL[0][1])); g.lineTo(X(TRAIL[0][0] + 9), Y(TRAIL[0][1])); g.stroke();
  const H0 = V.husky; g.fillStyle = '#f7f2e6'; g.fillRect(X(H0.x - H0.w / 2), Y(H0.z - H0.d / 2), H0.w * S, H0.d * S); g.strokeStyle = '#8a5a34'; g.lineWidth = 4; g.strokeRect(X(H0.x - H0.w / 2), Y(H0.z - H0.d / 2), H0.w * S, H0.d * S);
  for (const h of V.holes) disc(h, 0.7, '#1f4a74', '#ffffff');
  g.strokeStyle = '#a97b50'; g.lineWidth = 9; g.beginPath(); g.ellipse(X(V.track.x), Y(V.track.z), V.track.rx * S, V.track.rz * S, 0, 0, 7); g.stroke();
  // The Arctic Circle.
  g.strokeStyle = '#2f74c0'; g.lineWidth = 4; g.setLineDash([16, 10]); g.beginPath(); g.moveTo(0, Y(V.circleZ)); g.lineTo(c.width, Y(V.circleZ)); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#2f74c0'; g.font = '800 17px system-ui, sans-serif'; g.textAlign = 'left'; g.fillText('66°33′07″N ' + L(N('Arctic Circle', '북극권', '北極圏', '北极圈')), 60, Y(V.circleZ) - 9);
  const house = (H, f, roof) => { g.fillStyle = f; g.fillRect(X(H.x - H.w / 2), Y(H.z - H.d / 2), H.w * S, H.d * S); g.fillStyle = roof; g.fillRect(X(H.x - H.w / 2) - 4, Y(H.z - H.d / 2) - 4, H.w * S + 8, H.d * S * 0.55); g.strokeStyle = '#6b4327'; g.lineWidth = 3; g.strokeRect(X(H.x - H.w / 2), Y(H.z - H.d / 2), H.w * S, H.d * S); };
  house(V.cabin, '#c08a55', '#ffffff'); house(V.post, '#b8402f', '#ffffff'); for (const H of V.shops) house(H, '#c08a55', '#ffffff'); house(V.sauna, '#c08a55', '#ffffff'); house(V.clinic, '#8fcdb0', '#ffffff'); house(V.airport, '#c08a55', '#ffffff');
  disc(V.igloo, V.igloo.r, '#ffffff', '#a9c4de');
  g.fillStyle = '#ffffff'; g.strokeStyle = '#2f8fe0'; g.lineWidth = 3; // the plane, nose to the west
  g.beginPath(); g.ellipse(X(V.plane.x), Y(V.plane.z), 10.5 * S, 1.5 * S, 0, 0, 7); g.fill(); g.stroke();
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(X(V.plane.x - 2), Y(V.plane.z + s * 1.2)); g.lineTo(X(V.plane.x + 2.5), Y(V.plane.z + s * 5)); g.lineTo(X(V.plane.x + 4), Y(V.plane.z + s * 5)); g.lineTo(X(V.plane.x + 2), Y(V.plane.z + s * 1.2)); g.fill(); g.stroke(); }
  // Names: a picture and a word on a white tag.
  for (const [e, name, o, up = 0] of PLACES) { // up: its name above, clear of the next one
    const y = Y(o.z), text = L(name);
    let x = X(o.x);
    g.textAlign = 'center'; g.font = '36px serif'; g.fillText(e, x, y + 8);
    g.font = '800 25px system-ui, sans-serif';
    const w = g.measureText(text).width + 16;
    x = Math.min(Math.max(x, w / 2 + 4), c.width - w / 2 - 4); // (a long name near the edge)
    g.fillStyle = 'rgba(255,255,255,.93)'; g.beginPath(); g.roundRect?.(x - w / 2, y + 14 + up, w, 33, 9); g.fill();
    g.fillStyle = '#12304f'; g.fillText(text, x, y + 39 + up);
  }
  return c;
}

// here(): { x, z, ry } of me in the village; others(): [{ x, z }].
export function villageMap({ here, others }) {
  const c = document.createElement('canvas'), under = base(), g = c.getContext('2d');
  c.width = under.width; c.height = under.height;
  c.className = 'arc-map';
  const draw = () => {
    g.drawImage(under, 0, 0);
    for (const o of others()) { g.beginPath(); g.arc(X(o.x), Y(o.z), 9, 0, 7); g.fillStyle = '#2fa84f'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); }
    const me = here();
    if (!me) return;
    g.save(); g.translate(X(me.x), Y(me.z)); g.beginPath(); g.arc(0, 0, 24, 0, 7); g.fillStyle = 'rgba(226,38,58,.22)'; g.fill();
    g.rotate(Math.PI - me.ry); g.beginPath(); g.moveTo(0, -18); g.lineTo(13, 13); g.lineTo(0, 6); g.lineTo(-13, 13); g.closePath(); g.fillStyle = '#e2263a'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); g.restore();
  };
  draw();
  const timer = setInterval(() => (c.isConnected ? draw() : clearInterval(timer)), 250);
  return c;
}
