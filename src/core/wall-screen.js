// A big screen (대형 전광판) fixed to a building's wall, high up. For now it
// shows a "coming soon" card; ads can be drawn on the same canvas later.
//
// Placed from region.json "screens": [{ at: [x, z], along, w, h, y, image,
// city, text, wave }]: the screen goes on the building wall nearest `at` (moved
// `along` metres sideways; `wall`: the shortest wall to take, 8 m unless given,
// for the 1/4 city's small buildings; `quarter`: its building is on the 1/4 map
// only), facing out of the building. It shows `image`, a
// `city` card ({ name, local }) for a tall screen, a line of `text`, or the
// sea (`wave`: a big wave rolling inside a box, KONEXT's media wall).
import * as THREE from 'three';
import { boxAway, inPoly } from './geom.js';
import { buildingsNear } from './buildings-near.js';
import { wallK } from './world-scale.js';

const FONT = '"Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif';
const SMALL = 64; // px, a sleeping screen's still copy (longer side)


// The wall nearest (x, z) that is at least `minLen` long: its middle point
// nearest (x, z), the outward normal, and the building height.
export function wallNear(buildings, x, z, minLen = 8) {
  // (almost always there is one close by)
  const near = nearestWall(buildingsNear(buildings, x, z, 40), x, z, minLen);
  return near?.d <= 40 ? near : nearestWall(buildings, x, z, minLen);
}
function nearestWall(buildings, x, z, minLen) {
  let best = null;
  for (const b of buildings) {
    const p = b.p;
    if (best && boxAway(x, z, p) >= best.d) continue;
    for (let i = 0; i < p.length; i++) {
      const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % p.length];
      const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
      if (len < minLen) continue;
      const t = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / (len * len)));
      const px = x1 + dx * t, pz = z1 + dz * t, d = Math.hypot(px - x, pz - z);
      if (best && d >= best.d) continue;
      let nx = -dz / len, nz = dx / len;
      const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
      if (inPoly(mx + nx * 0.5, mz + nz * 0.5, p)) { nx = -nx; nz = -nz; }
      best = { d, x: px, z: pz, nx, nz, len, h: b.h || 10, ax: dx / len, az: dz / len, x1, z1, x2, z2, b };
    }
  }
  return best;
}

// Where a region.json screen goes on the wall wallNear found: kept inside the
// wall's two ends and under its roof. A screen past the corner or over the
// roof hangs in the air with nothing behind it (one by Jogyesa did, 2026-11-16).
// Too tall for the building: shrunk whole, keeping its shape.
// Returns { x, z, w, h, y } (the screen's middle on the wall, its size, its bottom).
export const SCREEN_LOW = 3, SCREEN_ROOF = 2; // lowest bottom; gap kept under the roof
export function screenSpot(wall, sc) {
  const k = wallK(wall.b); // (a building made smaller: its screen with it)
  // On the roof's edge instead, on two legs (`roof`: their height in m; low streets, whose walls are full of shop signs).
  if (sc.roof) return { x: wall.x - wall.nx * 0.8, z: wall.z - wall.nz * 0.8, w: Math.min((sc.w || 9) * k, wall.len), h: (sc.h || 5) * k, y: wall.h + sc.roof * k };
  let w = Math.min((sc.w || 20) * k, wall.len - 2 * k), h = sc.h ? sc.h * k : w / 2;
  const room = wall.h - (SCREEN_ROOF + SCREEN_LOW) * k;
  if (h > room) { w *= room / h; h = room; }
  const y = Math.min((sc.y ?? 10) * k, Math.max(SCREEN_LOW * k, wall.h - h - SCREEN_ROOF * k));
  const t0 = (wall.x - wall.x1) * wall.ax + (wall.z - wall.z1) * wall.az; // how far along the wall
  const t = Math.max(w / 2 + 0.5 * k, Math.min(wall.len - w / 2 - 0.5 * k, t0 + (sc.along || 0)));
  return { x: wall.x1 + wall.ax * t, z: wall.z1 + wall.az * t, w, h, y };
}

function drawSoon(g, t) {
  const { width: W, height: H } = g.canvas;
  const sky = g.createLinearGradient(0, 0, W, H);
  const k = (Math.sin(t * 0.4) + 1) / 2;
  sky.addColorStop(0, `hsl(${250 + k * 30}, 55%, 16%)`);
  sky.addColorStop(1, `hsl(${200 + k * 40}, 60%, 22%)`);
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  // A slow light sweep across the screen.
  const sx = ((t * 160) % (W + 400)) - 200;
  const sweep = g.createLinearGradient(sx - 120, 0, sx + 120, 0);
  sweep.addColorStop(0, 'rgba(255,255,255,0)'); sweep.addColorStop(0.5, 'rgba(255,255,255,0.10)'); sweep.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = sweep; g.fillRect(0, 0, W, H);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#fff';
  g.font = `900 120px ${FONT}`;
  g.fillText('광고 준비 중', W / 2, H * 0.42);
  g.globalAlpha = 0.6 + 0.4 * Math.sin(t * 2.4);
  g.font = `800 46px ${FONT}`;
  g.fillStyle = '#ffd36e';
  g.fillText('COMING SOON', W / 2, H * 0.68);
  g.globalAlpha = 1;
  // LED dots.
  g.fillStyle = 'rgba(0,0,0,0.18)';
  for (let y = 0; y < H; y += 8) g.fillRect(0, y, W, 2);
}

// A picture (e.g. the game's link-preview image), cover-fitted, with a slow
// light sweep and LED lines so it reads as a screen.
function drawImage(g, img, t) {
  const { width: W, height: H } = g.canvas;
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const k = Math.max(W / img.width, H / img.height);
  const w = img.width * k, h = img.height * k;
  g.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
  const sx = ((t * 160) % (W + 400)) - 200;
  const sweep = g.createLinearGradient(sx - 120, 0, sx + 120, 0);
  sweep.addColorStop(0, 'rgba(255,255,255,0)'); sweep.addColorStop(0.5, 'rgba(255,255,255,0.12)'); sweep.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = sweep; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(0,0,0,0.14)';
  for (let y = 0; y < H; y += 8) g.fillRect(0, y, W, 2);
}

function sweepAndLines(g, t, W, H) {
  const sx = ((t * 160) % (W + 400)) - 200;
  const sweep = g.createLinearGradient(sx - 120, 0, sx + 120, 0);
  sweep.addColorStop(0, 'rgba(255,255,255,0)'); sweep.addColorStop(0.5, 'rgba(255,255,255,0.10)'); sweep.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = sweep; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(0,0,0,0.16)';
  for (let y = 0; y < H; y += 8) g.fillRect(0, y, W, 2);
}
// Shrink the font until the text fits.
function fit(g, text, px, maxW, weight = 900) {
  do g.font = `${weight} ${px}px ${FONT}`; while (g.measureText(text).width > maxW && (px -= 4) > 12);
}

// A tall screen: the next city, in its own script and in English (city.top:
// the line over it, "COMING NEXT" unless given).
function drawCity(g, city, t) {
  const { width: W, height: H } = g.canvas;
  const sky = g.createLinearGradient(0, 0, 0, H);
  const k = (Math.sin(t * 0.5 + city.hue) + 1) / 2;
  sky.addColorStop(0, `hsl(${city.hue}, 70%, ${12 + k * 6}%)`);
  sky.addColorStop(1, `hsl(${city.hue + 40}, 75%, ${26 + k * 8}%)`);
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  // City lights: little windows twinkling along the bottom.
  for (let i = 0; i < 26; i++) {
    const bx = (i * 97) % W, bh = 120 + ((i * 53) % 260);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(bx, H - bh, 40 + (i % 3) * 14, bh);
    g.fillStyle = `rgba(255,220,140,${0.35 + 0.35 * Math.sin(t * 2 + i)})`;
    for (let y = H - bh + 14; y < H - 10; y += 26) g.fillRect(bx + 8, y, 8, 10);
  }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const top = city.top ?? 'COMING NEXT'; // (Seoul Square's: "WELCOME TO")
  g.globalAlpha = 0.65 + 0.35 * Math.sin(t * 2.2);
  g.fillStyle = '#ffd36e';
  fit(g, top, 64, W - 60, 800);
  g.fillText(top, W / 2, H * 0.12);
  g.globalAlpha = 1;
  g.fillStyle = '#fff';
  fit(g, city.local, 260, W - 60);
  g.fillText(city.local, W / 2, H * 0.36);
  fit(g, city.name, 120, W - 50);
  g.fillText(city.name, W / 2, H * 0.55);
  sweepAndLines(g, t, W, H);
}

// A wide banner with one line of text, the trailing dots blinking in turn.
function drawText(g, text, t) {
  const { width: W, height: H } = g.canvas;
  const sky = g.createLinearGradient(0, 0, W, 0);
  const k = (t * 0.08) % 1;
  sky.addColorStop(0, `hsl(${(k * 360) | 0}, 70%, 18%)`);
  sky.addColorStop(1, `hsl(${((k * 360) + 90) | 0}, 70%, 24%)`);
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  const base = text.replace(/\.+$/, '');
  const dots = '.'.repeat(1 + (Math.floor(t * 2.5) % 3));
  g.textAlign = 'left'; g.textBaseline = 'middle';
  fit(g, base + '...', 150, W - 120);
  const full = g.measureText(base + '...').width;
  const x0 = (W - full) / 2;
  g.shadowColor = 'rgba(255,210,110,0.8)'; g.shadowBlur = 24;
  g.fillStyle = '#fff';
  g.fillText(base, x0, H / 2 + 4);
  g.fillStyle = '#ffd36e';
  g.fillText(dots, x0 + g.measureText(base).width, H / 2 + 4);
  g.shadowBlur = 0;
  sweepAndLines(g, t, W, H);
}

// The sea inside a box: the screen is drawn as the inside of a deep glass
// box (its side walls in perspective), and a big wave rolls across it, rises
// and crashes in foam against the near wall, over and over.
export function drawWave(g, t) {
  const { width: W, height: H } = g.canvas;
  const ix = W * 0.1, iy = H * 0.12; // how far in the box's back wall starts
  // The box: dark walls, a lighter back.
  g.fillStyle = '#05121f'; g.fillRect(0, 0, W, H);
  const back = g.createLinearGradient(0, iy, 0, H - iy);
  back.addColorStop(0, '#0b3557'); back.addColorStop(1, '#06223a');
  g.fillStyle = back; g.fillRect(ix, iy, W - 2 * ix, H - 2 * iy);
  g.strokeStyle = 'rgba(140,200,255,0.35)'; g.lineWidth = 3;
  for (const [x0, y0, x1, y1] of [[0, 0, ix, iy], [W, 0, W - ix, iy], [0, H, ix, H - iy], [W, H, W - ix, H - iy]]) {
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  }
  g.strokeRect(ix, iy, W - 2 * ix, H - 2 * iy);
  // The wave: a 9-second cycle; it builds on the left, rolls right and breaks.
  const cyc = (t % 9) / 9;
  const crest = W * (-0.1 + cyc * 1.25); // where the crest is
  const rise = Math.sin(Math.min(1, cyc * 1.4) * Math.PI) * H * 0.42;
  const level = H * 0.66;
  for (let layer = 0; layer < 3; layer++) {
    const k = 1 - layer * 0.28;
    g.beginPath();
    g.moveTo(0, H);
    for (let x = 0; x <= W; x += 8) {
      const swell = Math.sin(x * 0.012 - t * 1.6 + layer) * 10 * k;
      const near = Math.exp(-(((x - crest) / (W * 0.16)) ** 2));
      const y = level + layer * H * 0.06 - near * rise * k + swell;
      g.lineTo(x, y);
    }
    g.lineTo(W, H); g.closePath();
    const sea = g.createLinearGradient(0, level - rise, 0, H);
    sea.addColorStop(0, `hsla(${190 + layer * 8}, 85%, ${58 - layer * 12}%, ${0.95 - layer * 0.15})`);
    sea.addColorStop(1, `hsla(${210 + layer * 6}, 80%, ${22 - layer * 4}%, 1)`);
    g.fillStyle = sea; g.fill();
  }
  // Foam on the crest, and spray when it breaks near the right wall.
  const top = level - rise;
  g.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 40; i++) {
    const a = i * 2.39996, r = (i % 7) * 6 + 4;
    const fx = crest + Math.cos(a + t * 3) * W * 0.05 * ((i % 5) / 5 + 0.4);
    const fy = top + 10 + Math.sin(a * 1.3 + t * 2) * 14;
    g.beginPath(); g.arc(fx, fy, r * 0.5, 0, Math.PI * 2); g.fill();
  }
  if (cyc > 0.7) {
    const k = (cyc - 0.7) / 0.3;
    for (let i = 0; i < 70; i++) {
      const a = (i * 0.37) % 1, sx = W - ix - a * W * 0.25 * k;
      const sy = level - rise * 0.6 - Math.sin(a * Math.PI) * H * 0.35 * k + k * k * H * 0.3;
      g.globalAlpha = 1 - k * 0.8;
      g.beginPath(); g.arc(sx, sy, 3 + (i % 4) * 2, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
  }
  // The mall's word in a corner, small.
  g.textAlign = 'right'; g.textBaseline = 'top';
  g.fillStyle = 'rgba(255,255,255,0.8)';
  g.font = `900 ${Math.round(H * 0.07)}px ${FONT}`;
  g.fillText('KONEXT', W - ix - 12, iy + 10);
  g.fillStyle = 'rgba(0,0,0,0.16)';
  for (let y = 0; y < H; y += 8) g.fillRect(0, y, W, 2);
}

export class WallScreen {
  // image: a picture to show (url), instead of the "coming soon" card.
  // city / text: see the region.json note at the top.
  // px: the canvas's longer side (phones: 512, a quarter of the pixels to
  // draw and send to the graphics chip each time it changes).
  constructor({ w = 20, h = 10, image = null, city = null, text = null, wave = false, roof = 0, px = 1024 } = {}) {
    this.t = 0;
    this.frameT = 0;
    this.city = city; this.text = text; this.wave = wave;
    this.canvas = document.createElement('canvas');
    // The longer side gets `px` pixels; the canvas has the screen's shape.
    const k = px / Math.max(w, h);
    this.canvas.width = Math.round(w * k); this.canvas.height = Math.round(h * k);
    this.g = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    if (wave) drawWave(this.g, 0);
    else drawSoon(this.g, 0);
    this.img = null;
    this.image = image; // (downloaded the first time someone sees the screen: update)
    const root = new THREE.Group();
    const rim = Math.min(0.8, Math.min(w, h) * 0.1); // (thinner round a small screen)
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + rim, h + rim, 0.4), new THREE.MeshLambertMaterial({ color: 0x1f1f24 }));
    frame.position.z = 0.2;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: this.tex }));
    screen.position.z = 0.42;
    root.add(frame, screen);
    if (roof) for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.35, roof + 0.4, 0.35), frame.material); leg.position.set(s * w * 0.36, -h / 2 - roof / 2 - 0.2, 0.2); root.add(leg); }
    this.draw = null; // an ad's own picture (game/arctic-ads.js), (g, t) => drawn over all below
    this.root = root;
    this.screen = screen;
  }

  // Fix it on a wall from wallNear(), its bottom edge `y` metres up.
  mount(wall, y, h) {
    this.root.position.set(wall.x + wall.nx * 0.05, y + h / 2, wall.z + wall.nz * 0.05);
    this.root.rotation.y = Math.atan2(wall.nx, wall.nz);
  }

  // Far away (past the distance it's drawn at) the screen keeps only a small
  // still copy and lets its 1024 px canvas go: 12 screens were 30 MB of
  // canvas memory, the biggest share on iPhone Safari, which closes the page
  // past its canvas limit. Coming back near, the full canvas returns and is
  // drawn again on the next frame (every frame redraws it all anyway).
  sleep() {
    if (this.asleep) return;
    const c = this.canvas;
    const k = SMALL / Math.max(c.width, c.height);
    const small = document.createElement('canvas');
    small.width = Math.max(1, Math.round(c.width * k)); small.height = Math.max(1, Math.round(c.height * k));
    small.getContext('2d').drawImage(c, 0, 0, small.width, small.height);
    this.size = [c.width, c.height];
    this.tex.dispose();
    this.tex.image = small;
    this.tex.needsUpdate = true;
    c.width = c.height = 0;
    this.asleep = true;
  }

  wake() {
    if (!this.asleep) return;
    [this.canvas.width, this.canvas.height] = this.size; // (same 2D context, now blank: the next update fills it)
    this.tex.dispose();
    this.tex.image = this.canvas;
    this.asleep = false;
    this.frameT = 1; // draw at once
  }

  // dt; fps: how often to redraw (15 is plenty for a sign near you; a far
  // one gets fewer: each redraw sends the whole canvas to the graphics chip).
  update(dt, fps = 15) {
    this.wake();
    this.t += dt;
    this.frameT += dt;
    if (this.frameT < 1 / fps) return;
    this.frameT = 0;
    if (this.image && typeof Image !== 'undefined') {
      const img = new Image();
      img.onload = () => { this.img = img; };
      img.src = this.image;
      this.image = null;
    }
    if (this.draw) this.draw(this.g, this.t);
    else if (this.img) drawImage(this.g, this.img, this.t);
    else if (this.city) drawCity(this.g, this.city, this.t);
    else if (this.text) drawText(this.g, this.text, this.t);
    else if (this.wave) drawWave(this.g, this.t);
    else drawSoon(this.g, this.t);
    this.tex.needsUpdate = true;
  }
}
