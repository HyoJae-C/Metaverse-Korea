// The view from the home's windows (Modumodu Foret, the towers by Seoul
// Forest Station: core/modu-foret-shape.js). The same kind of made-up
// painting as Modu Sky's (core/sky-deck.js paintView: our own drawing, no
// photos or map images), from about 150 m up in tower A, looking south-west:
// the Han River and Gangnam beyond it in the left window, Seoul Forest right
// below and Namsan with its tower in the right one. Real directions and
// distances (metres east, north of the tower, from published coordinates,
// rounded: this is a painting).
//
// Each window is a flat crop of the painting on its own small canvas,
// coloured for the game's time of day (skyAt: morning, day, sunset, night)
// with the city's lights at night, redrawn only when the colours move. The
// room's own light follows: sunlight on the floor under the windows by day,
// a dim blue from the city at night with the room lamp doing the work (Yozi
// 2026-11-29).
//
// Loaded with the room builder (core/interior.js), not in the first download.
import * as THREE from 'three';
import { SITES, paintView, skyAt, viewPixel } from './sky-deck.js';

// Namsan Tower from here: 4.9 km west, 0.7 km north. The river and its
// bridges are Namsan's own list (sky-deck.js SITES.namsan), moved over.
const NAMSAN = [-4895, 690];
const moved = ([x, y]) => [x + NAMSAN[0], y + NAMSAN[1]];
export const FORET_VIEW = { river: 180, forest: 250, namsan: 278, modu: 125, yeouido: 253 }; // bearings (degrees from north)
export const FORET_SITE = {
  high: 150,
  view: FORET_VIEW,
  river: SITES.namsan.river.map(moved), // (Seongsu Bridge's middle comes out 0.8 km south-west of the tower: right)
  lakes: [],
  // Seoul Forest right below, Namsan's woods, Children's Grand Park, Seonjeongneung, Olympic Park.
  parks: [[[-520, -160], 430], [[-4895, 690], 1000], [[3300, 500], 400], [[500, -4000], 350], [[7000, -2800], 700]],
  ridges: [
    [325, 350, 12000, 836, 6], // Bukhansan
    [15, 40, 13500, 630, 4], // Suraksan and Buramsan
    [65, 90, 5000, 295, 2], // Achasan and Yongmasan
    [110, 135, 13000, 520, 3], // Namhansanseong
    [150, 178, 8000, 293, 1], // Daemosan and Guryongsan
    [165, 195, 12000, 618, 2], // Cheonggyesan
    [205, 226, 12500, 632, 3], // Gwanaksan
    [270, 286, 4900, 262, 1], // Namsan
  ],
  // Gangnam across the river, Jamsil, Yeouido, downtown past Namsan, Seongsu's own new towers.
  towers: [[165, 215, 2800, 6000, 180], [116, 132, 5500, 7200, 150], [246, 258, 8800, 10500, 200], [286, 312, 5000, 7500, 120], [40, 110, 300, 1600, 70]],
  marks: [
    { b: FORET_VIEW.namsan - 0.12, w: 0.24, D: 4900, lo: 262 * 1.6, hi: 262 * 1.6 + 236 * 1.3, col: '#e8e2d8', k: 0.8, red: true }, // Namsan's tower
    { b: FORET_VIEW.namsan - 0.4, w: 0.8, D: 4900, lo: 262 * 1.6 + 130, hi: 262 * 1.6 + 165, col: '#e8e2d8', k: 0.8 }, // its deck
    { b: FORET_VIEW.modu - 0.45, w: 0.9, D: 6320, lo: 0, hi: 555 * 0.8, col: '#dfe5ec', k0: 0.3, dots: 40 }, // Modu Tower in Jamsil
    { b: FORET_VIEW.modu - 0.2, w: 0.5, D: 6320, lo: 555 * 0.8, hi: 555 * 1.25, col: '#dfe5ec', k0: 0.3, dots: 16, red: true },
    { b: FORET_VIEW.yeouido - 0.2, w: 0.4, D: 9500, lo: 0, hi: 249 * 1.2, col: '#d8b45a', k0: 0.4 }, // 63 Building, gold
  ],
  bridges: { xs: SITES.namsan.bridges.xs.map((x) => x + NAMSAN[0]), y0: SITES.namsan.bridges.y0 + NAMSAN[1], y1: SITES.namsan.bridges.y1 + NAMSAN[1] },
  ground: '#7e9a6a', seed: 20261129,
};

// What each window shows: SPAN degrees round, from TOP degrees up to as far
// down as the pane's shape gives (the canvas is linear in tan e, like a flat pane).
export const PANES = [{ from: 176, to: 222 }, { from: 232, to: 278 }]; // left: the river and Gangnam; right: the forest and Namsan
const TOP = 12; // (the horizon a little above the middle: the sky, the skyline, then the river or the forest below)
const PX = [512, 300]; // a pane's canvas (the windows are 2.4 x 1.4 m)

// The painting, cut into the two windows' pieces once (the big canvas is let go).
let crops = null;
function cropsOf() {
  if (crops) return crops;
  const W = 4096, { canvas, lights } = paintView(W, FORET_SITE), P = viewPixel(W);
  crops = PANES.map(({ from, to }) => {
    // A flat pane `to - from` degrees wide is that wide in tan too (near enough), and as high as its shape says.
    const bot = (Math.atan(Math.tan((TOP * Math.PI) / 180) - (((to - from) * Math.PI) / 180) * (PX[1] / PX[0])) * 180) / Math.PI;
    const x0 = P.col(from), x1 = P.col(to) + (P.col(to) < P.col(from) ? W : 0), y0 = P.row(TOP), y1 = P.row(bot), hgt = y1 - y0; // (x1 past W: the pane crosses the canvas's seam, due south)
    const c = document.createElement('canvas');
    c.width = PX[0]; c.height = PX[1];
    const sy = Math.max(0, y0), k = PX[1] / hgt; // (the painting stops a little below TOP: the sky fills the rest)
    const kx = PX[0] / (x1 - x0), g = c.getContext('2d');
    for (const [a, z, off] of x1 > W ? [[x0, W, 0], [0, x1 - W, W - x0]] : [[x0, x1, 0]]) g.drawImage(canvas, a, sy, z - a, y1 - sy, off * kx, (sy - y0) * k, (z - a) * kx, (y1 - sy) * k);
    const dots = [];
    let far = 0;
    for (const l of lights) {
      if (l.e > -1.5 && !l.red && far++ % 4) continue; // (thin the far lights: they bunch into a white line at the horizon)
      let x = P.col(l.b);
      if (x < x0) x += W;
      const y = P.row(l.e);
      if (x >= x0 && x < x1 && y >= y0 && y < y1) dots.push([((x - x0) / (x1 - x0)) * PX[0], ((y - y0) / hgt) * PX[1], l.red ? '#ff5040' : l.warm || dots.length % 10 < 7 ? '#ffdb99' : '#c0d9ff']);
    }
    return { base: c, dots, horizon: ((P.row(0) - y0) / hgt) * PX[1] };
  });
  canvas.width = canvas.height = 0;
  return crops;
}

const hex = (c) => '#' + c.getHexString();

// → { panes: a material for each window, floor: the light on the floor
// (meshes to add; null when there is no room for them), update(now, lights):
// call now and then, lights = { hemi, ambient, lamp } of the room }.
export function createHomeView(w, d) {
  const look = { top: new THREE.Color(), hor: new THREE.Color(), city: new THREE.Color() };
  const tmp = document.createElement('canvas');
  tmp.width = PX[0]; tmp.height = PX[1];
  const panes = cropsOf().map((crop) => {
    const c = document.createElement('canvas');
    c.width = PX[0]; c.height = PX[1];
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { crop, c, tex, mat: new THREE.MeshBasicMaterial({ map: tex }) };
  });
  // Light through the windows on the floor: a soft patch under each.
  const patchTex = (() => {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const g = c.getContext('2d'), grd = g.createLinearGradient(0, 0, 0, 64);
    grd.addColorStop(0, 'rgba(255,255,255,0.9)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(6, 0, 52, 64);
    g.clearRect(30, 0, 4, 64); // the window's middle bar
    return new THREE.CanvasTexture(c);
  })();
  const patchMat = new THREE.MeshBasicMaterial({ map: patchTex, transparent: true, depthWrite: false });
  const floor = [-w / 4, w / 4].map((x) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, Math.min(3.2, d / 2 - 0.4)).rotateX(-Math.PI / 2), patchMat);
    m.position.set(x, 0.012, -d / 2 + 0.15 + m.geometry.parameters.height / 2);
    m.renderOrder = 1;
    return m;
  });
  let last = '';
  const DAY = { hemi: new THREE.Color(0xfff6e8), amb: new THREE.Color(0xfff0e0), sun: new THREE.Color('#fff6cc') };
  const NIGHT = { hemi: new THREE.Color(0x8fa2e6), amb: new THREE.Color(0x9fb0e8), sun: new THREE.Color('#7f9cff') };
  function update(now, L) {
    skyAt(now, look);
    const key = [hex(look.top), hex(look.hor), hex(look.city), look.lights.toFixed(2)].join();
    if (key === last) return false;
    last = key;
    for (const p of panes) {
      const g = p.c.getContext('2d'), hz = p.crop.horizon;
      const sky = g.createLinearGradient(0, 0, 0, hz);
      sky.addColorStop(0, hex(look.top.clone().lerp(look.hor, 0.45))); // (a window shows only the low sky)
      sky.addColorStop(1, hex(look.hor));
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = sky; g.fillRect(0, 0, PX[0], PX[1]);
      // The city, tinted: multiply by the look's colour, keeping its own outline.
      const t = tmp.getContext('2d');
      t.globalCompositeOperation = 'source-over';
      t.clearRect(0, 0, PX[0], PX[1]);
      t.drawImage(p.crop.base, 0, 0);
      t.globalCompositeOperation = 'multiply';
      t.fillStyle = hex(look.city); t.fillRect(0, 0, PX[0], PX[1]);
      t.globalCompositeOperation = 'destination-in';
      t.drawImage(p.crop.base, 0, 0);
      g.drawImage(tmp, 0, 0);
      if (look.lights > 0.02) {
        g.globalCompositeOperation = 'lighter';
        g.globalAlpha = look.lights;
        for (const [x, y, col] of p.crop.dots) { g.fillStyle = col; g.fillRect(x, y, 2.4, 2.4); }
        g.globalAlpha = 1;
        g.globalCompositeOperation = 'source-over';
      }
      p.tex.needsUpdate = true;
    }
    // The room: day light in through the windows; at night a dim blue from
    // the city, and the lamp carries the room.
    const n = Math.min(1, look.lights); // 0 by day .. 1 at night
    patchMat.color.copy(DAY.sun).lerp(NIGHT.sun, n);
    patchMat.opacity = 0.8 - 0.45 * n;
    if (L) {
      L.hemi.color.copy(DAY.hemi).lerp(NIGHT.hemi, n);
      L.hemi.intensity = 1.7 - 1.0 * n;
      L.ambient.color.copy(DAY.amb).lerp(NIGHT.amb, n);
      L.ambient.intensity = 0.6 - 0.25 * n;
      L.lamp.intensity = 25 - 5 * n;
    }
    return true;
  }
  return { panes: panes.map((p) => p.mat), floor, update, night: () => Math.min(1, look.lights) };
}
