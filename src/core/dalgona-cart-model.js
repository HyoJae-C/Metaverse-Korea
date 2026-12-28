// The dalgona handcart's model (game/dalgona-cart.js puts it beside Seongsu
// Square), downloaded when you come near: a green wooden cart on two spoked
// wheels, the briquette stove and the steel tray on it, a red and yellow
// parasol, a flag with its name, and a low table where two kids are at it.
// Everything still is baked into one mesh a colour.
import * as THREE from 'three';
import { mergeStatic } from './merge-static.js';
import { localName } from './i18n.js';
import { COUNTER_H } from './counter-face.js';
import { SHAPES } from './dalgona-shapes.js';
import { CART, CART_SELLER, LOW_TABLE, CART_NAME } from './dalgona-cart.js';

const GREEN = '#0a8f5b', DARK = '#066b43', WOOD = '#a9662c', RED = '#e5301f', YELLOW = '#ffc21a', STEEL = '#c3ccd1', CANDY = '#f29a1c', CREAM = '#fff4dc';
const TOP = COUNTER_H - 0.1; // (what stands on it stays under COUNTER_H)
const FONT = '"Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif';

export function buildDalgonaCart() {
  const group = new THREE.Group(), still = new THREE.Group();
  group.name = 'dalgona-cart';
  group.add(still);
  const mats = {};
  const mat = (c) => (mats[c] ||= new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide }));
  const put = (geo, c, x, y, z) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); still.add(m); return m; };
  const box = (sx, sy, sz, x, y, z, c) => put(new THREE.BoxGeometry(sx, sy, sz), c, x, y, z);
  const { hx, hz } = CART;

  // the cart: a box in green planks, its top, the wheels, the pulling bars
  box(hx * 2, 0.24, hz * 2, 0, TOP - 0.16, 0, GREEN);
  for (const x of [-0.4, 0, 0.4]) for (const s of [-1, 1]) box(0.02, 0.24, 0.01, x, TOP - 0.16, s * (hz + 0.003), DARK);
  box(hx * 2 + 0.06, 0.04, hz * 2 + 0.06, 0, TOP - 0.02, 0, WOOD);
  for (const s of [-1, 1]) {
    const z = s * (hz + 0.05);
    put(new THREE.TorusGeometry(0.2, 0.022, 6, 20), '#25282b', 0.35, 0.22, z);
    for (let i = 0; i < 4; i++) box(0.38, 0.016, 0.016, 0.35, 0.22, z, RED).rotation.z = i * Math.PI / 4;
    box(0.55, 0.035, 0.035, -hx - 0.26, TOP - 0.12, s * (hz - 0.08), WOOD);
    box(0.04, TOP - 0.28, 0.04, -hx + 0.06, (TOP - 0.28) / 2, s * (hz - 0.06), WOOD);
  }
  box(0.03, 0.03, hz * 2 - 0.1, -hx - 0.52, TOP - 0.12, 0, WOOD);

  // on it: the stove, the tray with candies, a bowl of sugar
  put(new THREE.CylinderGeometry(0.13, 0.11, 0.07, 16), RED, 0.55, TOP + 0.035, 0.02);
  put(new THREE.CylinderGeometry(0.1, 0.1, 0.01, 16), '#ff6a1a', 0.55, TOP + 0.074, 0.02);
  put(new THREE.CylinderGeometry(0.3, 0.28, 0.02, 24), STEEL, -0.12, TOP + 0.01, 0.06);
  put(new THREE.CylinderGeometry(0.09, 0.07, 0.06, 14), '#1f63e0', -0.62, TOP + 0.03, -0.1);
  put(new THREE.CylinderGeometry(0.08, 0.08, 0.01, 14), '#ffffff', -0.62, TOP + 0.06, -0.1);
  const candy = (id, x, y, z, r) => {
    put(new THREE.CylinderGeometry(r, r, 0.012, 18), CANDY, x, y + 0.006, z);
    const s = new THREE.Shape(SHAPES[id]().map(([u, v]) => new THREE.Vector2(u * r / 100, -v * r / 100)));
    put(new THREE.ShapeGeometry(s, 4).rotateX(-Math.PI / 2), '#8f4300', x, y + 0.0135, z);
  };
  candy('star', -0.25, TOP + 0.02, 0.12, 0.1); candy('heart', -0.01, TOP + 0.02, 0.14, 0.1); candy('umbrella', -0.12, TOP + 0.02, -0.08, 0.1);

  // the parasol, over the seller and whoever is playing
  const px = 0.68, pz = -0.3, H = 2;
  put(new THREE.CylinderGeometry(0.02, 0.02, H, 8), '#e9edf0', px, H / 2, pz);
  for (let i = 0; i < 10; i++) put(new THREE.ConeGeometry(1.08, 0.32, 2, 1, true, i * Math.PI / 5, Math.PI / 5), i % 2 ? RED : YELLOW, px - 0.45, H, pz + 0.3);

  // the kids' low table, a mat under it, and their candies
  const t = LOW_TABLE;
  box(1.75, 0.012, 0.85, t.x, 0.1, t.z, RED); // (over the paving: core/world-scale.js FEET)
  box(t.hx * 2, 0.03, t.hz * 2, t.x, 0.3, t.z, WOOD);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.03, 0.2, 0.03, t.x + sx * (t.hx - 0.03), 0.19, t.z + sz * (t.hz - 0.03), WOOD);
  candy('circle', t.x - 0.14, 0.315, t.z, 0.1); candy('star', t.x + 0.15, 0.315, t.z, 0.1);
  mergeStatic(still);

  // Its name: along the front of the cart, and down a flag beside it.
  const sign = (w, h, W, HH) => {
    const c = document.createElement('canvas');
    c.width = W; c.height = HH;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { m: new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })), g: c.getContext('2d'), tex, W, H: HH };
  };
  const front = sign(1.3, 0.2, 520, 80), flag = sign(0.42, 1.26, 128, 384);
  front.m.position.set(0, TOP - 0.16, hz + 0.075);
  flag.m.position.set(-hx - 0.3, 1.28, hz - 0.1);
  group.add(front.m, flag.m);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.98, 6), mat('#e9edf0'));
  pole.position.set(-hx - 0.52, 0.99, hz - 0.1);
  group.add(pole);
  const fit = (g, text, px0, room) => { let px = px0; do g.font = `900 ${px}px ${FONT}`; while (g.measureText(text).width > room && --px > 12); };
  const setSignLang = (lang) => {
    const name = lang ? localName(CART_NAME, lang) : CART_NAME.ko;
    for (const s of [front, flag]) { s.g.setTransform(1, 0, 0, 1, 0, 0); s.g.fillStyle = s === front ? YELLOW : RED; s.g.fillRect(0, 0, s.W, s.H); s.g.textAlign = 'center'; s.g.textBaseline = 'middle'; }
    front.g.fillStyle = '#8c1408'; fit(front.g, name, 58, 480); front.g.fillText(name, front.W / 2, front.H / 2 + 3);
    const g = flag.g;
    g.strokeStyle = YELLOW; g.lineWidth = 6; g.strokeRect(7, 7, flag.W - 14, flag.H - 14);
    g.fillStyle = CREAM;
    const chars = [...name.replace(' ', '')];
    if (/^[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]+$/.test(chars.join(''))) { // read down, as such flags are
      const step = Math.min(78, 340 / chars.length);
      g.font = `900 ${Math.round(step * 0.95)}px ${FONT}`;
      chars.forEach((ch, i) => g.fillText(ch, flag.W / 2, flag.H / 2 + (i - (chars.length - 1) / 2) * step + 3));
    } else {
      g.translate(flag.W / 2, flag.H / 2); g.rotate(Math.PI / 2);
      fit(g, name, 72, 330); g.fillText(name, 0, 5);
    }
    front.tex.needsUpdate = flag.tex.needsUpdate = true;
  };
  setSignLang(null);

  // A bulb under the parasol, for the night.
  const bulbMat = new THREE.MeshBasicMaterial({ color: '#d9cdb8' });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), bulbMat);
  bulb.position.set(0.3, 1.72, 0.1);
  const gc = document.createElement('canvas');
  gc.width = gc.height = 64;
  const c2 = gc.getContext('2d'), gr = c2.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,190,110,1)'); gr.addColorStop(0.45, 'rgba(255,160,80,0.4)'); gr.addColorStop(1, 'rgba(255,140,60,0)');
  c2.fillStyle = gr; c2.fillRect(0, 0, 64, 64);
  const glowMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(gc), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4).rotateX(-Math.PI / 2), glowMat);
  glow.position.set(0.4, 0.14, 0.7);
  glow.renderOrder = 1;
  group.add(bulb, glow);
  let shown = -1;
  const lit = new THREE.Color('#fff2c0'), unlit = new THREE.Color('#d9cdb8');
  const setNight = (k) => {
    if (Math.abs(k - shown) < 0.01) return;
    shown = k;
    bulbMat.color.copy(unlit).lerp(lit, Math.min(1, k * 1.5));
    glowMat.opacity = 0.5 * k;
    glow.visible = k > 0.02;
  };
  setNight(0);
  return { group, seller: { ...CART_SELLER, ry: 0 }, setSignLang, setNight };
}
