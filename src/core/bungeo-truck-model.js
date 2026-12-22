// The bungeoppang truck's model (game/bungeo-truck.js puts it out, in the
// snow, by a subway station; core/bungeo-truck.js says where and when).
// Downloaded the first time you come near it while it is out.
//
// A small blue one-ton truck: the cab at +x, and on its bed a stall under an
// orange and white tarp: a steel counter with the fish irons and a tray of
// pastries along the kerb side (+z), where you stand to buy. The seller
// stands on the bed, so the counter is low for him (core/counter-face.js)
// and the name board hangs above his head. Everything still is baked into
// one mesh a colour; the board, the lamp's glow and the steam stay apart.
import * as THREE from 'three';
import { mergeStatic } from './merge-static.js';
import { localName } from './i18n.js';
import { COUNTER_H, SIGN_ABOVE } from './counter-face.js';
import { TRUCK, SELLER, BUY_Z, WAITING, BUNGEO_STORE, BUNGEO_SIGN, drawFish } from './bungeo-truck.js';

const BLUE = '#2f6db3', TARP = '#f08a3c', CREAM = '#fff6e6', STEEL = '#b9bec6', IRON = '#2b2b2e', GOLD = '#d9963a';
const ROOF_Y = TRUCK.bedY + 1.85;
const COUNTER_TOP = TRUCK.bedY + COUNTER_H - 0.11; // (the irons and the pastries on it stay under COUNTER_H)
const BOARD = { w: 3.2, h: 0.42, y: TRUCK.bedY + SIGN_ABOVE + 0.34, z: TRUCK.hz + 0.42 };

// One pastry: a plump fish lying flat, nose to -x.
function fish(mat, s = 1) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6).scale(0.085 * s, 0.02 * s, 0.045 * s), mat);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * s, 0.012 * s, 0.06 * s, 3).rotateZ(-Math.PI / 2).scale(1, 0.3, 1), mat);
  tail.position.x = 0.1 * s;
  g.add(body, tail);
  return g;
}

export function buildBungeoTruck() {
  const group = new THREE.Group();
  group.name = 'bungeo-truck';
  const still = new THREE.Group();
  group.add(still);
  const mats = {};
  const mat = (c) => (mats[c] ||= new THREE.MeshLambertMaterial({ color: c }));
  const box = (sx, sy, sz, x, y, z, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat(c)); m.position.set(x, y, z); still.add(m); return m; };
  const { x0, x1, bedX1, hz, bedY } = TRUCK;
  const bedLen = bedX1 - x0, bedX = (x0 + bedX1) / 2;

  // The truck: chassis, wheels, the bed with its low sides (the kerb side
  // gate folded down), and the cab.
  box(x1 - x0 - 0.2, 0.22, 1.3, (x0 + x1) / 2, 0.45, 0, IRON);
  for (const x of [x0 + 0.7, x1 - 0.65]) for (const z of [-hz + 0.08, hz - 0.08]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.18, 14).rotateX(Math.PI / 2), mat('#1d1d22'));
    w.position.set(x, 0.3, z);
    still.add(w);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.2, 10).rotateX(Math.PI / 2), mat(STEEL));
    hub.position.set(x, 0.3, z);
    still.add(hub);
  }
  box(bedLen, 0.1, hz * 2, bedX, bedY - 0.05, 0, '#8f969e');
  box(bedLen, 0.34, 0.05, bedX, bedY + 0.17, -hz + 0.025, BLUE);
  box(0.05, 0.34, hz * 2, x0 + 0.025, bedY + 0.17, 0, BLUE);
  box(bedLen, 0.34, 0.04, bedX, bedY - 0.27, hz + 0.02, BLUE); // (the gate, hanging open)
  const cabX = (bedX1 + x1) / 2, cabLen = x1 - bedX1;
  box(cabLen, 1.3, hz * 2 - 0.06, cabX, 1.2, 0, BLUE);
  box(cabLen - 0.1, 0.06, hz * 2 - 0.1, cabX, 1.88, 0, '#255a96'); // its roof
  box(0.04, 0.5, hz * 2 - 0.3, x1 + 0.01, 1.45, 0, '#9fd0ee'); // windscreen
  for (const s of [-1, 1]) {
    box(0.6, 0.42, 0.03, cabX + 0.1, 1.48, s * (hz - 0.02), '#9fd0ee'); // side windows
    box(0.05, 0.14, 0.24, x1 + 0.01, 0.82, s * 0.55, '#ffe9a8'); // headlights
  }
  box(0.1, 0.16, hz * 2, x1 + 0.03, 0.55, 0, STEEL); // bumper

  // The stall on the bed: four posts, the tarp roof in orange and cream
  // stripes (out over the customers), and tarp walls at the back and the end.
  for (const x of [x0 + 0.06, bedX1 - 0.06]) for (const z of [-hz + 0.06, hz - 0.06]) box(0.05, ROOF_Y - bedY, 0.05, x, (ROOF_Y + bedY) / 2, z, '#5c5f66');
  const STRIPES = 8, roofLen = bedLen + 0.4, roofD = hz * 2 + 0.9;
  for (let i = 0; i < STRIPES; i++) box(roofLen / STRIPES, 0.05, roofD, bedX - roofLen / 2 + (i + 0.5) * roofLen / STRIPES, ROOF_Y + 0.02, 0.3, i % 2 ? CREAM : TARP);
  box(bedLen, ROOF_Y - bedY - 0.34, 0.03, bedX, (ROOF_Y + bedY + 0.34) / 2, -hz + 0.03, TARP);
  box(0.03, ROOF_Y - bedY - 0.34, hz * 2 - 0.1, x0 + 0.03, (ROOF_Y + bedY + 0.34) / 2, 0, CREAM);

  // The counter along the kerb side: the black fish irons (two rows of
  // pastries baking) and a tray of ones just out. The gas bottle and the
  // batter kettle behind.
  const cz = hz - 0.24;
  box(2.5, COUNTER_TOP - bedY, 0.46, bedX - 0.15, (COUNTER_TOP + bedY) / 2, cz, STEEL);
  box(1.25, 0.035, 0.4, bedX - 0.72, COUNTER_TOP + 0.018, cz, IRON);
  const gold = mat(GOLD), pale = mat('#e8b860');
  for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) {
    const f = fish(i % 2 ? gold : pale);
    f.position.set(bedX - 1.18 + i * 0.3, COUNTER_TOP + 0.05, cz - 0.09 + k * 0.18);
    still.add(f);
  }
  box(0.7, 0.03, 0.4, bedX + 0.5, COUNTER_TOP + 0.015, cz, '#e9e4d8'); // the tray
  for (let i = 0; i < 6; i++) {
    const f = fish(gold);
    f.position.set(bedX + 0.3 + (i % 3) * 0.2, COUNTER_TOP + 0.045 + (i > 2 ? 0.03 : 0), cz - 0.08 + (i > 2 ? 0.12 : 0) + (i % 2) * 0.05);
    f.rotation.y = 0.5 + i * 0.4;
    still.add(f);
  }
  const gas = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.6, 12), mat('#8a8f96'));
  gas.position.set(bedX1 - 0.35, bedY + 0.3, -hz + 0.3);
  still.add(gas);
  const kettle = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.2, 10), mat('#ffd23a'));
  kettle.position.set(bedX + 0.95, COUNTER_TOP + 0.1, cz - 0.05);
  still.add(kettle);
  mergeStatic(still);

  // The name board on the tarp's front edge, over the seller's head: two
  // fish, the name, and "three for 2,000 won".
  const canvas = document.createElement('canvas');
  canvas.width = 768; canvas.height = 100;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(BOARD.w, BOARD.h), new THREE.MeshBasicMaterial({ map: tex }));
  board.position.set(bedX, BOARD.y, BOARD.z);
  board.name = 'bungeo-board';
  group.add(board);
  const backing = new THREE.Mesh(new THREE.BoxGeometry(BOARD.w, BOARD.h, 0.03), mat(TARP));
  backing.position.set(bedX, BOARD.y, BOARD.z - 0.02);
  group.add(backing);
  const price = BUNGEO_STORE.products[0].price.toLocaleString('en-US');
  const drawBoard = (lang) => {
    const g = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
    g.fillStyle = TARP; g.fillRect(0, 0, W, H);
    g.strokeStyle = CREAM; g.lineWidth = 5; g.strokeRect(6, 6, W - 12, H - 12);
    const name = lang ? localName(BUNGEO_SIGN, lang) : BUNGEO_SIGN.ko;
    const text = `${name}  ${!lang || lang === 'ko' ? `3개 ${price}원` : `×3 ₩${price}`}`;
    let px = 56;
    const font = () => `800 ${px}px "Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif`;
    g.font = font();
    while (g.measureText(text).width > W - 230 && px > 18) { px--; g.font = font(); }
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, W / 2, H / 2 + 3);
    for (const s of [-1, 1]) drawFish(g, W / 2 + s * (W / 2 - 62), H / 2, 38, s);
    tex.needsUpdate = true;
  };
  // On the tarp behind (the side the street sees) and on the truck's tail:
  // the name in gold, big, over a big pastry.
  const backC = document.createElement('canvas');
  backC.width = 512; backC.height = 256;
  const backTex = new THREE.CanvasTexture(backC);
  backTex.colorSpace = THREE.SRGBColorSpace;
  const backMat = new THREE.MeshBasicMaterial({ map: backTex });
  const wallH = ROOF_Y - bedY - 0.34;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.3), backMat);
  back.position.set(bedX, bedY + 0.34 + wallH / 2, -hz + 0.01);
  back.rotation.y = Math.PI;
  const tail = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.75), backMat);
  tail.position.set(x0 + 0.01, bedY + 0.34 + wallH / 2, 0);
  tail.rotation.y = -Math.PI / 2;
  group.add(back, tail);
  const drawBack = (lang) => {
    const g = backC.getContext('2d'), W = backC.width, H = backC.height;
    g.fillStyle = TARP; g.fillRect(0, 0, W, H);
    g.strokeStyle = CREAM; g.lineWidth = 6; g.strokeRect(8, 8, W - 16, H - 16);
    const name = lang ? localName(BUNGEO_SIGN, lang) : BUNGEO_SIGN.ko;
    let px = 84;
    const font = () => `900 ${px}px "Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif`;
    g.font = font();
    while (g.measureText(name).width > W - 60 && px > 20) { px--; g.font = font(); }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 8; g.strokeStyle = '#8a4b14'; g.strokeText(name, W / 2, 70);
    g.fillStyle = '#ffd94a'; g.fillText(name, W / 2, 70);
    drawFish(g, W / 2 - 14, 180, 88);
    backTex.needsUpdate = true;
  };
  const setSignLang = (lang) => { drawBoard(lang); drawBack(lang); };
  setSignLang(null);

  // A bulb under the tarp and its warm light on the snow, for the night.
  const bulbMat = new THREE.MeshBasicMaterial({ color: '#d9cdb8' });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), bulbMat);
  bulb.position.set(bedX + 1.2, ROOF_Y - 0.2, hz + 0.1);
  group.add(bulb);
  const glowC = document.createElement('canvas');
  glowC.width = glowC.height = 64;
  const gg = glowC.getContext('2d'), grad = gg.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,190,110,1)'); grad.addColorStop(0.45, 'rgba(255,160,80,0.4)'); grad.addColorStop(1, 'rgba(255,140,60,0)');
  gg.fillStyle = grad; gg.fillRect(0, 0, 64, 64);
  const glowMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(glowC), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(5, 5).rotateX(-Math.PI / 2), glowMat);
  glow.position.set(bedX, 0.12, BUY_Z);
  glow.renderOrder = 1;
  group.add(glow);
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

  // Steam off the irons: three soft puffs rising in turn.
  const steamMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.3, depthWrite: false });
  const puffs = [0, 1, 2].map((i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), steamMat);
    m.userData.at = [bedX - 1.1 + i * 0.4, cz];
    group.add(m);
    return m;
  });
  // (cooking: false while it is driving, the irons cold)
  const tick = (t, cooking = true) => {
    puffs.forEach((m, i) => {
      const u = (t * 0.45 + i / 3) % 1;
      m.position.set(m.userData.at[0] + Math.sin(t * 1.3 + i * 2) * 0.05, COUNTER_TOP + 0.1 + u * 0.75, m.userData.at[1]);
      m.scale.setScalar(0.5 + u * 1.3);
      m.visible = cooking && u < 0.9;
    });
  };
  tick(0);

  // (in the truck's own frame; game/bungeo-truck.js turns them to the street)
  const products = BUNGEO_STORE.products.map((product) => ({ product, x: product.at, z: BUY_Z }));
  const seller = { x: SELLER.x, y: bedY, z: SELLER.z, ry: 0, stall: 'bungeo' };
  return { group, products, seller, waiting: WAITING, setSignLang, setNight, tick };
}
