// 모두증권 (Modu Securities), in the lobby of the 63 tower: where you invest
// in themes (game/invest.js). The lobby follows Yozi's photo of the real one
// (2026-12-02): a tall hall with a pale polished stone floor, a dark ceiling
// crossed by warm light strips, a glass wall on one side and a big openwork
// sphere standing on the floor. The securities desk and its price board are
// the game's own (the real tower's tenants aren't shown).
//
// Loaded with the room builder (core/interior.js), not in the first download.
//
//   built.investBoard.draw(rows, title)   rows: [{ name, price, change }]
//                                         (game/invest.js, with the server's prices)
//   built.investChart.draw(chart)         chart: { title, price, pct, change, points: [number], from, to }
//                                         (one theme's price graph; game/invest.js shows them in turn)
//   built.investNews.draw(title, lines, foot)   lines: [{ when, text, dir }] (rumours and how they came out)
import * as THREE from 'three';
import { Batch } from './cathedral-hall.js';
import { BOARD_LINES } from './invest.js';
import { COUNTER_H } from './counter-face.js'; // (the clerk's face shows over it)

export const ROOM_INVEST = { w: 18, d: 14, h: 6 };

export const INVEST_LAYOUT = {
  desk: { z: -4.4, w: 9, d: 0.9 }, // the counter across the back
  // The back wall is two screens side by side (Yozi 2026-12-03): the price
  // board on the left, one company's graph on the right, both big enough to
  // read from the door.
  board: { x: -4.4, w: 8.4, h: 3.6, y: 3.9 },
  sphere: { x: -5.6, z: 2.6, r: 1.15 }, // the openwork sphere
  sofas: [{ x: 5.6, z: 0.4 }, { x: 5.6, z: 3.0 }], // waiting sofas, facing the board
  chart: { x: 4.4, w: 8.4, h: 3.6, y: 3.9 },
  // the news screen on the east wall, south of the lift (it was on the glass
  // wall, where it was read at a slant against the light)
  news: { w: 6.4, h: 3.4, y: 3.3, z: 3.0 },
  lift: { z: -2.4 }, // the lift up to the deck (stores.json sky63-deck), in the east wall
};

const SEAT_H = 0.38; // the same seat height as every chair in the game
const C = {
  floor: '#e9e4da', floorLine: '#d3ccbf', wall: '#f1ede4', ceiling: '#2a2b2f', strip: '#ffd9a0',
  frame: '#3a3d42', glass: '#cfe6ee', desk: '#17324d', deskTop: '#c9a045', sofa: '#3f4a5a', sphere: '#2b2622',
  pot: '#d9d4c7', leaf: '#3f8f5a', screen: '#0d1117',
};

function floorTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = C.floor; g.fillRect(0, 0, 256, 256);
  const sheen = g.createLinearGradient(0, 0, 256, 256); // a polished look
  sheen.addColorStop(0, 'rgba(255,255,255,0.35)'); sheen.addColorStop(0.5, 'rgba(255,255,255,0)'); sheen.addColorStop(1, 'rgba(180,170,150,0.25)');
  g.fillStyle = sheen; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = C.floorLine; g.lineWidth = 2;
  g.strokeRect(1, 1, 254, 254);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// The price board: a dark screen (red up, blue down, as on Korean boards).
// The title on top; under it the pinned rows (the indexes) side by side,
// always there; then one page of the rest in two columns, read across (a
// sector's two companies share a line). `per` lines to a page keep the text
// big enough to read from the floor: game/invest.js turns the pages.
export function drawBoard(g, w, h, rows, title, { pinned = [], page = '', foot = '' } = {}) {
  g.fillStyle = C.screen; g.fillRect(0, 0, w, h);
  g.textBaseline = 'middle';
  g.fillStyle = '#ffd24a'; g.font = `800 ${Math.round(h * 0.095)}px system-ui, sans-serif`; g.textAlign = 'left';
  g.fillText(title, w * 0.03, h * 0.09, foot ? w * 0.4 : w * 0.8);
  if (page) { g.textAlign = 'right'; g.fillStyle = '#aab2bd'; g.font = `700 ${Math.round(h * 0.07)}px system-ui, sans-serif`; g.fillText(page, w * 0.97, h * 0.09); }
  // (the market's mood and its source, between the title and the page number)
  if (foot) { g.textAlign = 'right'; g.fillStyle = '#c9d1db'; g.font = `600 ${Math.round(h * 0.055)}px system-ui, sans-serif`; g.fillText(foot, w * (page ? 0.89 : 0.97), h * 0.09, w * 0.44); }
  const cell = (r, x0, y, size) => {
    const c = Number(r.change) || 0;
    g.font = `700 ${size}px system-ui, sans-serif`;
    g.textAlign = 'left'; g.fillStyle = '#f2f4f7';
    g.fillText(r.name, x0, y, w * 0.21);
    g.textAlign = 'right';
    g.fillText(r.price, x0 + w * 0.335, y, w * 0.11);
    g.fillStyle = c > 0.0005 ? '#ff5a5f' : c < -0.0005 ? '#4aa3ff' : '#aab2bd';
    g.fillText((c > 0.0005 ? '▲ ' : c < -0.0005 ? '▼ ' : '') + r.pct, x0 + w * 0.455, y, w * 0.11);
  };
  const top = pinned.length ? 0.3 : 0.17, rh = (h * (0.97 - top)) / BOARD_LINES, size = Math.round(Math.min(rh * 0.62, h * 0.085));
  pinned.slice(0, 2).forEach((r, i) => cell(r, w * (0.03 + i * 0.49), h * 0.215, size));
  if (pinned.length) { g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 2; g.beginPath(); g.moveTo(w * 0.03, h * 0.285); g.lineTo(w * 0.97, h * 0.285); g.stroke(); }
  (rows || []).slice(0, BOARD_LINES * 2).forEach((r, i) => cell(r, w * (0.03 + (i % 2) * 0.49), h * top + Math.floor(i / 2) * rh + rh / 2, size));
}

// The graph screen: one theme (or the index) at a time. Its name, the price
// and the day's change on top, the line of its last prices under them (red
// when it ends above where it began, blue below, as on Korean boards), the
// highest and lowest price at the side and the first and last time below.
export function drawChart(g, w, h, c) {
  g.fillStyle = C.screen; g.fillRect(0, 0, w, h);
  g.textBaseline = 'middle';
  if (!c) return;
  const ch = Number(c.change) || 0, tone = ch > 0.0005 ? '#ff5a5f' : ch < -0.0005 ? '#4aa3ff' : '#aab2bd';
  g.textAlign = 'left'; g.fillStyle = '#ffd24a'; g.font = `800 ${Math.round(h * 0.085)}px system-ui, sans-serif`;
  g.fillText(c.title || '', w * 0.04, h * 0.1, w * 0.5);
  g.textAlign = 'right'; g.fillStyle = '#f2f4f7'; g.font = `800 ${Math.round(h * 0.085)}px system-ui, sans-serif`;
  g.fillText(c.price || '', w * 0.78, h * 0.1, w * 0.22);
  g.fillStyle = tone; g.font = `700 ${Math.round(h * 0.07)}px system-ui, sans-serif`;
  g.fillText((ch > 0.0005 ? '▲ ' : ch < -0.0005 ? '▼ ' : '') + (c.pct || ''), w * 0.96, h * 0.1, w * 0.17);
  const x0 = w * 0.04, x1 = w * 0.84, y0 = h * 0.24, y1 = h * 0.86;
  g.strokeStyle = 'rgba(255,255,255,0.09)'; g.lineWidth = 1;
  for (let i = 0; i <= 4; i++) { const y = y0 + (y1 - y0) * i / 4; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); }
  const ps = (c.points || []).map(Number).filter((v) => v > 0);
  if (ps.length < 2) return;
  const lo = Math.min(...ps), hi = Math.max(...ps), span = hi - lo || 1;
  const at = (i) => [x0 + (x1 - x0) * i / (ps.length - 1), y1 - (y1 - y0) * (ps[i] - lo) / span];
  const line = ps[ps.length - 1] >= ps[0] ? '#ff5a5f' : '#4aa3ff';
  g.beginPath();
  ps.forEach((_, i) => { const [x, y] = at(i); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
  g.strokeStyle = line; g.lineWidth = Math.max(3, h * 0.008); g.lineJoin = 'round'; g.stroke();
  g.lineTo(x1, y1); g.lineTo(x0, y1); g.closePath();
  g.globalAlpha = 0.14; g.fillStyle = line; g.fill(); g.globalAlpha = 1;
  const [ex, ey] = at(ps.length - 1);
  g.beginPath(); g.arc(ex, ey, h * 0.014, 0, Math.PI * 2); g.fillStyle = line; g.fill(); // now
  const num = (v) => v.toLocaleString('en-US', { minimumFractionDigits: c.places || 0, maximumFractionDigits: c.places || 0 });
  g.fillStyle = '#aab2bd'; g.font = `600 ${Math.round(h * 0.05)}px system-ui, sans-serif`; g.textAlign = 'left';
  g.fillText(num(hi), x1 + w * 0.015, y0, w * 0.13);
  g.fillText(num(lo), x1 + w * 0.015, y1, w * 0.13);
  g.fillText(c.from || '', x0, h * 0.93, w * 0.3);
  g.textAlign = 'right';
  g.fillText(c.to || '', x1, h * 0.93, w * 0.3);
}

// The news screen: the rumours going round and how the last ones came out,
// newest on top. A line is red when it pushed the price up, blue when down
// (as the board), pale while it is still only a rumour.
export const NEWS_LINES = 5;
export function drawNews(g, w, h, title, lines, foot = '') {
  g.fillStyle = C.screen; g.fillRect(0, 0, w, h);
  g.textBaseline = 'middle';
  g.textAlign = 'left'; g.fillStyle = '#ffd24a'; g.font = `800 ${Math.round(h * 0.085)}px system-ui, sans-serif`;
  g.fillText(title || '', w * 0.04, h * 0.1, w * 0.92);
  g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 2; g.beginPath(); g.moveTo(w * 0.04, h * 0.19); g.lineTo(w * 0.96, h * 0.19); g.stroke();
  const rh = (h * 0.68) / NEWS_LINES;
  (lines || []).slice(0, NEWS_LINES).forEach((r, i) => {
    const y = h * 0.22 + i * rh + rh / 2;
    g.fillStyle = '#8f98a3'; g.font = `600 ${Math.round(h * 0.046)}px system-ui, sans-serif`;
    g.fillText(r.when || '', w * 0.04, y, w * 0.13);
    g.fillStyle = r.dir > 0 ? '#ff7a7e' : r.dir < 0 ? '#6cb4ff' : '#f2f4f7'; g.font = `700 ${Math.round(h * 0.072)}px system-ui, sans-serif`;
    g.fillText(r.text || '', w * 0.18, y, w * 0.79);
  });
  if (foot) { g.fillStyle = '#aab2bd'; g.font = `600 ${Math.round(h * 0.042)}px system-ui, sans-serif`; g.fillText(foot, w * 0.04, h * 0.94, w * 0.92); }
}

export function buildInvestHall(store, ROOM, EXIT) {
  const { w, d, h } = ROOM;
  const Lo = INVEST_LAYOUT;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#dfe6ea');
  scene.add(new THREE.HemisphereLight(0xfff6e8, 0xcfc6b8, 1.7), new THREE.AmbientLight(0xfff0e0, 0.55));
  const lamp = new THREE.PointLight(0xffe2b8, 22, 26);
  lamp.position.set(0, h - 0.5, 0);
  scene.add(lamp);
  const colliders = [];
  const block = (x, z, sx, sz) => colliders.push({ p: [[x - sx / 2, z - sz / 2], [x + sx / 2, z - sz / 2], [x + sx / 2, z + sz / 2], [x - sx / 2, z + sz / 2]] });
  const b = new Batch();

  // Floor (2 m stone slabs), walls facing in, the dark ceiling and its strips.
  const ft = floorTexture();
  ft.repeat.set(w / 2, d / 2);
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: ft })));
  b.add(new THREE.PlaneGeometry(w, h), C.wall, 0, h / 2, -d / 2);
  b.add(new THREE.PlaneGeometry(d, h), C.wall, w / 2, h / 2, 0, { ry: -Math.PI / 2 });
  b.add(new THREE.PlaneGeometry(w, h), C.wall, 0, h / 2, d / 2, { ry: Math.PI });
  b.add(new THREE.PlaneGeometry(w, d).rotateX(Math.PI / 2), C.ceiling, 0, h, 0);
  for (let z = -d / 2 + 1.5; z < d / 2; z += 2.2) b.box(w - 1.2, 0.05, 0.28, 0, h - 0.04, z, C.strip, { basic: true });
  // The glass wall on the west side: daylight behind dark frames.
  b.add(new THREE.PlaneGeometry(d, h), '#eaf4f7', -w / 2, h / 2, 0, { ry: Math.PI / 2, basic: true });
  for (let z = -d / 2; z <= d / 2 + 0.01; z += 2) b.box(0.1, h, 0.12, -w / 2 + 0.06, h / 2, z, C.frame);
  for (const y of [2.6, 4.4]) b.box(0.1, 0.1, d, -w / 2 + 0.06, y, 0, C.frame);
  // The door you came in by: glass in a steel frame, a mat in front of it.
  // (one-sided and facing in, like the walls: a camera behind you looks through it)
  b.add(new THREE.PlaneGeometry(2.2, 2.5), C.glass, EXIT.x, 1.25, d / 2 - 0.03, { ry: Math.PI });
  for (const s of [-1, 0, 1]) b.add(new THREE.PlaneGeometry(0.08, 2.5), C.frame, EXIT.x + s * 1.1, 1.25, d / 2 - 0.04, { ry: Math.PI });
  b.box(2.4, 0.02, 1.1, EXIT.x, 0.011, d / 2 - 0.7, '#55585c');

  // The securities desk: a navy counter with a gold top and three places.
  const D = Lo.desk;
  b.box(D.w, COUNTER_H - 0.03, D.d, 0, (COUNTER_H - 0.03) / 2, D.z, C.desk);
  b.box(D.w + 0.12, 0.06, D.d + 0.1, 0, COUNTER_H, D.z, C.deskTop);
  for (const x of [-3, 0, 3]) {
    b.box(0.46, 0.3, 0.05, x + 0.7, COUNTER_H + 0.2, D.z - 0.15, C.screen); // a monitor beside each clerk
    b.box(0.06, 0.1, 0.06, x + 0.7, COUNTER_H + 0.05, D.z - 0.15, C.frame);
  }
  block(0, D.z, D.w, D.d);
  // The price board on the wall behind it (drawn by game/invest.js).
  const B = Lo.board;
  const canvas = document.createElement('canvas');
  canvas.width = 1024; canvas.height = Math.round(1024 * B.h / B.w);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const draw = (rows, title = '모두증권 · MODU SECURITIES', opts) => { drawBoard(canvas.getContext('2d'), canvas.width, canvas.height, rows, title, opts); tex.needsUpdate = true; };
  draw(null);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(B.w, B.h), new THREE.MeshBasicMaterial({ map: tex }));
  board.position.set(B.x, B.y, -d / 2 + 0.06);
  scene.add(board);
  b.box(B.w + 0.3, B.h + 0.3, 0.04, B.x, B.y, -d / 2 + 0.03, C.frame);

  // The graph screen beside it, in a dark frame (drawn by game/invest.js).
  const G = Lo.chart;
  const gCanvas = document.createElement('canvas');
  gCanvas.width = 1024; gCanvas.height = Math.round(1024 * G.h / G.w);
  const gTex = new THREE.CanvasTexture(gCanvas);
  gTex.colorSpace = THREE.SRGBColorSpace;
  gTex.anisotropy = 4;
  const drawGraph = (chart) => { drawChart(gCanvas.getContext('2d'), gCanvas.width, gCanvas.height, chart); gTex.needsUpdate = true; };
  drawGraph(null);
  const graph = new THREE.Mesh(new THREE.PlaneGeometry(G.w, G.h), new THREE.MeshBasicMaterial({ map: gTex }));
  graph.position.set(G.x, G.y, -d / 2 + 0.06);
  scene.add(graph);
  b.box(G.w + 0.3, G.h + 0.3, 0.04, G.x, G.y, -d / 2 + 0.03, C.frame);

  // The news screen on the east wall (drawn by game/invest.js).
  const N = Lo.news;
  const nCanvas = document.createElement('canvas');
  nCanvas.width = 1024; nCanvas.height = Math.round(1024 * N.h / N.w);
  const nTex = new THREE.CanvasTexture(nCanvas);
  nTex.colorSpace = THREE.SRGBColorSpace;
  nTex.anisotropy = 4;
  const drawNewsWall = (title, lines, foot) => { drawNews(nCanvas.getContext('2d'), nCanvas.width, nCanvas.height, title, lines, foot); nTex.needsUpdate = true; };
  drawNewsWall('', null);
  const newsWall = new THREE.Mesh(new THREE.PlaneGeometry(N.w, N.h), new THREE.MeshBasicMaterial({ map: nTex }));
  newsWall.position.set(w / 2 - 0.06, N.y, N.z);
  newsWall.rotation.y = -Math.PI / 2;
  scene.add(newsWall);
  b.box(0.04, N.h + 0.3, N.w + 0.3, w / 2 - 0.03, N.y, N.z, C.frame);

  // Waiting sofas facing the board, a low table between them.
  const seats = [];
  for (const s of Lo.sofas) {
    b.box(2.6, SEAT_H, 0.8, s.x, SEAT_H / 2, s.z, C.sofa);
    b.box(2.6, 0.45, 0.16, s.x, SEAT_H + 0.22, s.z + 0.4, C.sofa);
    for (const dx of [-0.8, 0, 0.8]) seats.push({ x: s.x + dx, z: s.z - 0.05, ry: Math.PI, stand: [s.x + dx, s.z - 0.85] });
    block(s.x, s.z + 0.05, 2.7, 0.9);
  }
  // Plants in the corners by the back wall.
  for (const x of [-w / 2 + 1.1, w / 2 - 1.1]) {
    b.add(new THREE.CylinderGeometry(0.32, 0.26, 0.6, 12), C.pot, x, 0.3, -d / 2 + 1);
    b.add(new THREE.SphereGeometry(0.55, 10, 8), C.leaf, x, 1.15, -d / 2 + 1, { sy: 1.5 });
    block(x, -d / 2 + 1, 0.8, 0.8);
  }
  // The lift up to the 60th-floor deck (Yozi 2026-12-02): two steel doors
  // in the east wall, a dark frame, the floor sign over them and a call
  // button beside them. Walk up to it and the deck's button shows
  // (stations.liftUp, main.js: the room under it, stores.json "below").
  const LZ = Lo.lift.z, LX = w / 2 - 0.03;
  b.box(0.06, 2.9, 2.5, LX, 1.45, LZ, C.frame);
  for (const s of [-1, 1]) b.box(0.05, 2.6, 0.98, LX - 0.04, 1.3, LZ + s * 0.5, '#b9bdc2');
  b.box(0.05, 2.6, 0.03, LX - 0.07, 1.3, LZ, '#6d7177'); // the gap between the doors
  b.box(0.04, 0.24, 0.16, LX - 0.04, 1.15, LZ - 1.5, C.frame); // the call button's plate
  b.box(0.03, 0.06, 0.06, LX - 0.07, 1.15, LZ - 1.5, '#ffd24a', { basic: true });
  b.box(2.4, 0.02, 1.2, LX - 0.65, 0.011, LZ, '#55585c'); // the mat
  b.flush(scene);
  const liftSign = document.createElement('canvas');
  liftSign.width = 512; liftSign.height = 128;
  const lg = liftSign.getContext('2d');
  lg.fillStyle = '#17324d'; lg.fillRect(0, 0, 512, 128);
  lg.fillStyle = '#ffd24a'; lg.textAlign = 'center'; lg.textBaseline = 'middle';
  lg.font = '800 50px system-ui, sans-serif'; lg.fillText('▲ 60F  63 전망대', 256, 46, 490);
  lg.fillStyle = '#ffffff'; lg.font = '600 34px system-ui, sans-serif'; lg.fillText('OBSERVATION DECK', 256, 98, 490);
  const signTex = new THREE.CanvasTexture(liftSign);
  signTex.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.55), new THREE.MeshBasicMaterial({ map: signTex }));
  sign.position.set(LX - 0.05, 3.25, LZ);
  sign.rotation.y = -Math.PI / 2;
  scene.add(sign);
  scene.traverse((o) => { if (o.isMesh) { o.matrixAutoUpdate = false; o.updateMatrix(); } });

  // The openwork sphere: a dark lattice ball you can see through, turning slowly.
  const S = Lo.sphere;
  const ball = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(S.r, 3)), new THREE.LineBasicMaterial({ color: C.sphere }));
  ball.position.set(S.x, S.r + 0.02, S.z);
  scene.add(ball);
  block(S.x, S.z, S.r * 1.7, S.r * 1.7);
  const animate = (dt) => { ball.rotation.y += dt * 0.08; };

  const visitors = [
    { x: -3, z: D.z + 0.95, ry: Math.PI },
    { x: 3, z: D.z + 0.95, ry: Math.PI },
    { x: S.x + 2, z: S.z + 0.4, ry: -Math.PI / 2 },
  ];
  for (const v of visitors) block(v.x, v.z, 0.5, 0.5);
  return {
    scene, products: [], colliders, turntable: null, room: ROOM, exit: EXIT, seats,
    clerk: { x: 0, z: D.z - 0.85, ry: 0 }, // the middle place: the one you talk to
    stations: {
      // Already here: a customer at each side place, one looking at the sphere.
      visitors,
      liftUp: [{ x: w / 2 - 1, z: Lo.lift.z }], // in front of the lift's doors
    },
    animate,
    investBoard: { draw },
    investChart: { draw: drawGraph },
    investNews: { draw: drawNewsWall },
  };
}
