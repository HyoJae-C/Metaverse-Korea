// Night at the Shrine's close-ups (신당의 밤): the puzzle things drawn alone
// and large at the top of their panel, turned by a drag, parts tapped. The
// kit is the first room's (game/escape-closeup.js); a model is
// (root, s, fx) → { fit, y }, s: { open, lock, act }.
// Yozi 2026-12-14 asked every room for the detail of the secret study's
// furniture: each thing has the parts a real one has (a drawer's ring pull,
// a chest's hinges and nail heads, a bell's slits), the parts that move do
// move when tapped, and lacquer, pine, brass, paper, cloth and porcelain
// read apart (brass and porcelain shine; wood and paper do not).
// Loaded with the room's screens (game/escape-shaman-ui.js), never in the
// first download.
import * as THREE from 'three';
import { box, cyl, group, wheels, geo, mat } from './escape-closeup.js';

// (Helpers by name, never the KIT object: importing KIT keeps all of three.js in the first download.)
const K = {
  lacquer: '#5a1f17', lacquerDark: '#3a140f', lacquerLight: '#7a2c20', pine: '#a8794a', pineDark: '#6e4a2c', pineLight: '#c49766',
  brass: '#c9a23f', brassDark: '#8a6a22', brassLight: '#e6c86a', iron: '#2f2c2a', hanji: '#efe6cf', hanjiOld: '#d9caa2',
  red: '#b0251b', jade: '#4f8a6e', ink: '#1c1c1e', rice: '#f4efe2', bamboo: '#c8b46a', bambooDark: '#8f7d3c', bambooLight: '#e0d08e',
  blue: '#2c5aa0', redFlag: '#c0392b', yellow: '#e2b93b', white: '#f4f1ea', black: '#23262b', flame: '#ffcf6b', flameCore: '#fff3c4', face: '#d8d4c8',
  porcelain: '#f2f0ea', water: '#8fb7c9', apple: '#b8322a', pear: '#d9b25a', cake: '#f1ece0', cakeGreen: '#9cb36a', string: '#d8c7a0', wick: '#2a2420',
};
const FIVE_HEX = [K.blue, K.redFlag, K.yellow, K.white, K.black];

// Brass, porcelain, glassy lacquer: a shine the kit's flat paint has not.
const shinies = new Map();
const shiny = (color, shininess = 60) => {
  const key = color + shininess;
  if (!shinies.has(key)) shinies.set(key, new THREE.MeshPhongMaterial({ color, shininess, specular: 0x8a7a5a }));
  return shinies.get(key);
};
const shine = (m, color, s) => { m.material = shiny(color, s); return m; };
const ball = (g, r, color, x, y, z, sc = [1, 1, 1]) => {
  const m = new THREE.Mesh(geo(`s${r}`, () => new THREE.SphereGeometry(r, 18, 12)), mat(color));
  m.position.set(x, y, z);
  m.scale.set(...sc);
  g.add(m);
  return m;
};
const ring = (g, r, t, color, x, y, z, o = {}) => {
  const m = new THREE.Mesh(geo(`t${r},${t},${o.arc || 0}`, () => new THREE.TorusGeometry(r, t, 8, 28, o.arc || Math.PI * 2)), mat(color));
  m.position.set(x, y, z);
  if (o.rx) m.rotation.x = o.rx;
  if (o.ry) m.rotation.y = o.ry;
  if (o.rz) m.rotation.z = o.rz;
  g.add(m);
  return m;
};
// A turned shape (a candlestick, a bowl, a finial): its outline spun round.
const turned = (g, key, pts, color, x, y, z) => {
  const m = new THREE.Mesh(geo(`l${key}`, () => new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), 24)), mat(color));
  m.material = new THREE.MeshPhongMaterial({ color, shininess: 50, specular: 0x8a7a5a, side: THREE.DoubleSide });
  m.position.set(x, y, z);
  g.add(m);
  return m;
};
const glow = (fx, m, color) => { m.material = new THREE.MeshBasicMaterial({ color }); fx.trash.push(m.material); return m; };
const tapAll = (obj, fn) => obj.traverse((m) => { m.userData.tap = fn; });
// Round-headed nails in a row (a chest's fittings are nailed on).
const nails = (g, pts, color = K.brassLight) => { for (const [x, y, z] of pts) shine(ball(g, 0.012, color, x, y, z, [1, 1, 0.5]), color, 90); };
// A ring pull on a round plate, which swings up when tapped.
function ringPull(g, fx, x, y, z, r = 0.05) {
  shine(cyl(g, r * 0.9, 0.01, K.brass, x, y, z, 'z', 20), K.brass, 80);
  shine(ball(g, r * 0.25, K.brassLight, x, y, z + 0.012, [1, 1, 0.7]), K.brassLight, 90);
  const swing = group(g, x, y, z + 0.02);
  shine(ring(swing, r, r * 0.14, K.brass, 0, -r, 0), K.brass, 80);
  tapAll(swing, () => { fx.sound('tock'); fx.tween(swing.rotation, 'x', -0.9, 140, true); });
  return swing;
}
// A candle in a brass stick with a drip pan; its flame flickers when tapped.
function candle(g, fx, x, y, z, color, h, lit, k = 1) {
  const c = group(g, x, y, z);
  turned(c, `stick${k}`, [[0, 0], [0.09 * k, 0], [0.09 * k, 0.015 * k], [0.03 * k, 0.03 * k], [0.022 * k, 0.12 * k], [0.035 * k, 0.15 * k], [0.07 * k, 0.16 * k], [0.07 * k, 0.175 * k], [0.03 * k, 0.18 * k], [0, 0.18 * k]], K.brass, 0, 0, 0);
  cyl(c, 0.035 * k, h, color, 0, 0.18 * k + h / 2, 0, 'y', 14);
  for (const [a, d] of [[0.4, 0.3], [2.6, 0.45], [4.3, 0.25]]) cyl(c, 0.008 * k, h * d, color, Math.cos(a) * 0.033 * k, 0.18 * k + h - h * d / 2, Math.sin(a) * 0.033 * k, 'y', 6); // (wax run down)
  const top = 0.18 * k + h;
  cyl(c, 0.004, 0.03 * k, K.wick, 0, top + 0.012 * k, 0, 'y', 5);
  if (lit) {
    const f = group(c, 0, top + 0.05 * k, 0);
    glow(fx, ball(f, 0.022 * k, K.flame, 0, 0, 0, [1, 2, 1]), K.flame);
    glow(fx, ball(f, 0.01 * k, K.flameCore, 0, -0.012 * k, 0.004, [1, 1.6, 1]), K.flameCore);
    tapAll(c, () => { fx.sound('tock'); fx.tween(f.scale, 'y', 0.5, 120, true); fx.tween(f.rotation, 'z', 0.3, 120, true); });
  } else tapAll(c, () => { fx.sound('tock'); fx.tween(c.rotation, 'z', 0.08, 80, true); });
  return c;
}

export const MODELS = {
  // The low table where fortunes were read (a lacquered table on bent legs, a
  // raised rim): rice tray, coin bowl, the book of days, a candle; the small
  // drawer with a four-wheel date lock and a ring pull.
  fortuneTable(root, s, fx) {
    shine(box(root, 2.0, 0.07, 1.2, K.lacquer, 0, 0, 0), K.lacquer, 30);
    for (const [w, d, x, z] of [[2.0, 0.04, 0, 0.58], [2.0, 0.04, 0, -0.58], [0.04, 1.2, 0.98, 0], [0.04, 1.2, -0.98, 0]]) box(root, w, 0.04, d, K.lacquerLight, x, 0.05, z); // the rim
    box(root, 1.9, 0.16, 1.1, K.lacquerDark, 0, -0.12, 0); // the apron
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      // Bent legs ("dog legs"): out at the knee, in at the foot.
      box(root, 0.09, 0.22, 0.09, K.lacquerDark, sx * 0.86, -0.3, sz * 0.47, { rz: sx * 0.18 });
      box(root, 0.08, 0.24, 0.08, K.lacquerDark, sx * 0.86, -0.52, sz * 0.47, { rz: -sx * 0.12 });
      shine(box(root, 0.11, 0.03, 0.11, K.brass, sx * 0.85, -0.65, sz * 0.47), K.brass, 80); // (brass shoes)
      shine(box(root, 0.14, 0.012, 0.14, K.brass, sx * 0.91, 0.04, sz * 0.53), K.brass, 80); // (brass corners)
    }
    for (const sz of [-1, 1]) box(root, 1.6, 0.04, 0.04, K.lacquerDark, 0, -0.5, sz * 0.47); // the stretchers
    // The drawer.
    const drawer = group(root, 0, -0.12, 0.55);
    box(drawer, 0.8, 0.15, 0.04, K.lacquer, 0, 0, 0.02);
    box(drawer, 0.72, 0.1, 0.01, K.lacquerLight, 0, 0, 0.045); // (its raised panel)
    box(drawer, 0.74, 0.12, 0.5, K.pineDark, 0, -0.01, -0.25);
    wheels(drawer, 4, -0.12, 0, 0.055, s, fx);
    ringPull(drawer, fx, 0.27, 0.01, 0.05, 0.035);
    if (s.open) {
      drawer.position.z = 0.95;
      box(drawer, 0.5, 0.06, 0.36, K.hanjiOld, -0.05, 0.06, -0.25, { ry: 0.1 }); // the clients' book
      for (let i = 0; i < 4; i++) box(drawer, 0.012, 0.062, 0.006, K.red, -0.28 + 0.005 * i, 0.06, -0.38 + i * 0.07, { ry: 0.1 }); // (its stitched spine)
      box(drawer, 0.22, 0.01, 0.16, K.white, 0.22, 0.1, -0.2, { ry: -0.3 }); // the photo
    }
    const front = drawer.children[0];
    for (const m of [front, drawer.children[1], drawer.children[2]]) m.userData.tap = () => { fx.sound(s.open ? 'pop' : 'bump'); if (!s.open) fx.tween(drawer.position, 'z', 0.6, 70, true); };
    // The rice tray: a pine tray with sides, the grains in a little heap.
    const tray = group(root, -0.55, 0.06, -0.15);
    box(tray, 0.6, 0.02, 0.44, K.pine, 0, 0, 0);
    for (const [w, d, x, z] of [[0.6, 0.02, 0, 0.21], [0.6, 0.02, 0, -0.21], [0.02, 0.44, 0.29, 0], [0.02, 0.44, -0.29, 0]]) box(tray, w, 0.05, d, K.pineLight, x, 0.025, z);
    for (let i = 0; i < 70; i++) {
      const a = i * 2.4, r = 0.02 + (i % 9) * 0.017;
      box(tray, 0.016, 0.01, 0.009, K.rice, Math.cos(a) * r, 0.016 + Math.max(0, 0.04 - r * 0.25) + (i % 3) * 0.004, Math.sin(a) * r * 0.8, { ry: a });
    }
    tapAll(tray, () => { fx.sound('tock'); fx.tween(tray.rotation, 'z', 0.05, 70, true); });
    // The coin bowl (turned brass): three old coins with square holes.
    const bowl = group(root, 0.1, 0.04, -0.25);
    turned(bowl, 'coinBowl', [[0, 0], [0.08, 0], [0.09, 0.01], [0.15, 0.06], [0.17, 0.1], [0.16, 0.1], [0.14, 0.065], [0, 0.03]], K.brassDark, 0, 0, 0);
    const coins = [];
    for (let i = 0; i < 3; i++) {
      const c = group(bowl, -0.05 + i * 0.05, 0.05 + i * 0.006, 0.02 * i - 0.02);
      c.rotation.x = 0.15 * (i - 1);
      shine(cyl(c, 0.04, 0.008, K.brass, 0, 0, 0, 'y', 18), K.brass, 80);
      box(c, 0.016, 0.012, 0.016, K.ink, 0, 0.002, 0);
      coins.push(c);
    }
    tapAll(bowl, () => { fx.sound('tock'); coins.forEach((c, i) => fx.tween(c.position, 'y', c.position.y + 0.04 + i * 0.015, 90 + i * 20, true)); });
    // The book of days, open on its stitched spine; a page turns when tapped.
    const book = group(root, 0.55, 0.05, -0.05);
    box(book, 0.6, 0.012, 0.42, K.red, 0, 0, 0); // (its red cover)
    box(book, 0.28, 0.025, 0.4, K.hanji, -0.145, 0.018, 0, { rz: 0.05 });
    box(book, 0.28, 0.025, 0.4, K.hanji, 0.145, 0.018, 0, { rz: -0.05 });
    for (let i = 0; i < 6; i++) for (const sx of [-1, 1]) box(book, 0.01, 0.004, 0.3, K.ink, sx * (0.06 + i * 0.033), 0.034, 0);
    const page = group(book, 0, 0.034, 0);
    box(page, 0.27, 0.004, 0.39, K.hanjiOld, 0.135, 0, 0);
    tapAll(page, () => { fx.sound('tock'); fx.tween(page.rotation, 'z', 2.6, 200, true); });
    candle(root, fx, 0.78, 0.04, 0.32, K.white, 0.18, true, 0.8);
    return { fit: 1.7, y: -0.1 };
  },

  // The fortune tube (a thick bamboo stem, its nodes ringed, a carved band,
  // a turned foot) and its twelve sticks; the ones pulled stand up. Tapping
  // the tube shakes it.
  sticks(root, s, fx) {
    const tube = group(root, 0, 0, 0);
    turned(tube, 'tubeFoot', [[0, -0.5], [0.33, -0.5], [0.33, -0.46], [0.28, -0.43], [0.27, -0.4], [0, -0.4]], K.lacquerDark, 0, 0, 0);
    cyl(tube, 0.26, 0.9, K.bamboo, 0, 0, 0, 'y', 24);
    for (const y of [-0.28, 0.12]) { ring(tube, 0.262, 0.018, K.bambooDark, 0, y, 0, { rx: Math.PI / 2 }); ring(tube, 0.262, 0.008, K.bambooLight, 0, y + 0.03, 0, { rx: Math.PI / 2 }); }
    for (let i = 0; i < 10; i++) box(tube, 0.006, 0.75, 0.004, K.bambooDark, Math.cos(i * 0.63) * 0.259, 0, Math.sin(i * 0.63) * 0.259, { ry: -i * 0.63 }); // (the grain)
    shine(cyl(tube, 0.265, 0.1, K.lacquer, 0, -0.1, 0, 'y', 24), K.lacquer, 30); // the lacquered band
    for (let i = 0; i < 12; i++) shine(ball(tube, 0.014, K.brassLight, Math.cos(i * 0.52) * 0.265, -0.1, Math.sin(i * 0.52) * 0.265), K.brassLight, 90);
    ring(tube, 0.255, 0.014, K.bambooDark, 0, 0.45, 0, { rx: Math.PI / 2 }); // the mouth
    cyl(tube, 0.24, 0.02, K.ink, 0, 0.44, 0, 'y', 24);
    tapAll(tube, () => { fx.sound('tock'); fx.tween(root.rotation, 'z', 0.12, 80, true); });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, r = 0.1 + (i % 2) * 0.07;
      const st = group(root, Math.cos(a) * r, 0.45, Math.sin(a) * r);
      const lean = { rz: Math.cos(a) * 0.08, rx: Math.sin(a) * 0.08 };
      box(st, 0.035, 0.7, 0.012, K.pine, 0, 0.05, 0, lean);
      box(st, 0.037, 0.09, 0.014, K.red, 0, 0.36, 0, lean); // (a red tip, its number below)
      box(st, 0.037, 0.012, 0.014, K.ink, 0, 0.31, 0, lean);
      if (s.open && i % 4 === 0) st.position.y += 0.25;
      tapAll(st, () => { fx.sound('tock'); fx.tween(st.position, 'y', st.position.y + 0.18, 160, true); });
    }
    return { fit: 1.4, y: 0.25 };
  },

  // The chest (a half-opening chest: the upper front drops on two hinges):
  // brass corner straps, nail heads, the round "moon" lock plate with its
  // date lock, side rings, a plinth. Inside: the diary and the cassette.
  chest(root, s, fx) {
    // Built of boards round a hollow: the upper front is the flap's opening.
    box(root, 1.8, 0.95, 0.04, K.pineDark, 0, 0, -0.43); // back
    for (const sx of [-1, 1]) box(root, 0.04, 0.95, 0.9, K.pineDark, sx * 0.88, 0, 0); // sides
    box(root, 1.8, 0.04, 0.9, K.pineDark, 0, -0.455, 0); // bottom
    box(root, 1.8, 0.42, 0.04, K.pineDark, 0, -0.265, 0.43); // the lower front
    for (const sx of [-1, 1]) box(root, 0.15, 0.53, 0.04, K.pineDark, sx * 0.825, 0.21, 0.43); // (stiles beside the opening)
    const inside = box(root, 1.68, 0.85, 0.78, K.lacquerDark, 0, 0, 0.01); // (the dark inside, seen through the opening)
    inside.material = new THREE.MeshBasicMaterial({ color: '#1a0f0a', side: THREE.BackSide });
    fx.trash.push(inside.material);
    for (let i = 0; i < 2; i++) box(root, 1.78, 0.006, 0.004, K.pine, 0, -0.42 + i * 0.2, 0.452); // (the boards)
    box(root, 1.9, 0.06, 0.98, K.lacquerDark, 0, 0.5, 0); // the top board
    box(root, 1.84, 0.1, 0.94, K.lacquerDark, 0, -0.52, 0); // the plinth
    for (const sx of [-1, 1]) box(root, 0.16, 0.08, 0.16, K.lacquerDark, sx * 0.82, -0.6, 0.36);
    // Brass straps down the corners and along the bottom, nailed.
    for (const sx of [-1, 1]) {
      shine(box(root, 0.08, 0.95, 0.012, K.brass, sx * 0.86, 0, 0.456), K.brass, 70);
      nails(root, [-0.38, -0.18, 0.02, 0.22, 0.4].map((y) => [sx * 0.86, y, 0.464]));
      shine(box(root, 0.012, 0.3, 0.3, K.brass, sx * 0.906, 0.1, 0), K.brass, 70); // (the side plate)
      const handle = group(root, sx * 0.92, 0.18, 0);
      shine(ring(handle, 0.07, 0.012, K.brass, 0, -0.07, 0, { ry: Math.PI / 2 }), K.brass, 80);
      tapAll(handle, () => { fx.sound('tock'); fx.tween(handle.rotation, 'z', sx * 0.9, 140, true); });
    }
    shine(box(root, 1.6, 0.06, 0.012, K.brass, 0, -0.44, 0.456), K.brass, 70);
    nails(root, [-0.6, -0.3, 0, 0.3, 0.6].map((x) => [x, -0.44, 0.464]));
    // The flap: hinged at its bottom edge, two butterfly hinges, the lock.
    const flap = group(root, 0, -0.05, 0.47);
    box(flap, 1.5, 0.48, 0.04, K.pine, 0, 0.24, 0);
    box(flap, 1.42, 0.4, 0.008, K.pineLight, 0, 0.24, 0.022); // (its field)
    for (const sx of [-1, 1]) {
      // Butterfly hinges: a wing on the flap, a wing below it, the pin between.
      for (const sy of [1, -1]) {
        const wing = group(sy > 0 ? flap : root, sx * 0.5, sy > 0 ? 0.06 : -0.11, sy > 0 ? 0.03 : 0.47 + 0.03);
        shine(box(wing, 0.06, 0.1, 0.012, K.brass, 0, 0, 0), K.brass, 70);
        for (const wx of [-1, 1]) shine(box(wing, 0.07, 0.07, 0.012, K.brass, wx * 0.055, sy * 0.012, 0, { rz: wx * sy * 0.6 }), K.brass, 70);
        nails(wing, [[-0.06, sy * 0.02, 0.008], [0.06, sy * 0.02, 0.008]]);
      }
      shine(cyl(flap, 0.014, 0.1, K.brassDark, sx * 0.5, 0, 0.035, 'x', 8), K.brassDark, 60); // (the hinge pin)
      shine(box(flap, 0.1, 0.46, 0.012, K.brass, sx * 0.7, 0.24, 0.03), K.brass, 70);
      nails(flap, [0.08, 0.24, 0.4].map((y) => [sx * 0.7, y, 0.038]));
    }
    shine(cyl(flap, 0.2, 0.014, K.brass, 0, 0.26, 0.032, 'z', 28), K.brass, 80); // the moon plate
    ring(flap, 0.19, 0.008, K.brassDark, 0, 0.26, 0.04);
    wheels(flap, 6, 0, 0.2, 0.05, s, fx);
    shine(box(flap, 0.06, 0.1, 0.03, K.brassDark, 0, 0.42, 0.05), K.brassDark, 60); // (the hasp)
    if (s.open) {
      flap.rotation.x = 1.4;
      box(root, 1.72, 0.02, 0.84, K.pine, 0, -0.06, 0); // (the shelf)
      box(root, 0.4, 0.08, 0.3, K.red, -0.3, -0.01, 0.2, { ry: 0.15 }); // the diary
      box(root, 0.3, 0.05, 0.2, K.ink, 0.3, -0.025, 0.22, { ry: -0.2 }); // the cassette
      box(root, 0.2, 0.002, 0.1, K.hanji, 0.3, 0.001, 0.22, { ry: -0.2 }); // (its label)
    }
    for (const m of [flap.children[0], flap.children[1]]) m.userData.tap = () => { fx.sound(s.open ? 'pop' : 'bump'); if (!s.open) fx.tween(flap.rotation, 'x', 0.08, 70, true); };
    return { fit: 1.8, y: 0 };
  },

  // The shaman's bell: seven round bells (each with its slit and its pellet)
  // on a brass crown, a turned handle, five coloured cloth streamers. Tapped,
  // it shakes and every bell swings.
  bell(root, s, fx) {
    const head = group(root, 0, 0.35, 0);
    turned(head, 'bellHandle', [[0, -0.95], [0.05, -0.95], [0.055, -0.9], [0.045, -0.85], [0.04, -0.45], [0.055, -0.42], [0.06, -0.38], [0.03, -0.34], [0, -0.34]], K.lacquer, 0, 0, 0);
    for (const y of [-0.8, -0.6]) ring(head, 0.043, 0.008, K.brass, 0, y, 0, { rx: Math.PI / 2 });
    FIVE_HEX.forEach((c, i) => {
      const a = (i / 5) * Math.PI * 2;
      const st = group(head, Math.cos(a) * 0.04, -0.93, Math.sin(a) * 0.04);
      st.rotation.y = -a;
      for (let k = 0; k < 4; k++) box(st, 0.06, 0.14, 0.004, c, 0.01 * Math.sin(k * 1.7), -0.07 - k * 0.13, 0, { rz: 0.06 * Math.sin(k * 1.3 + i), ry: 0.2 * Math.sin(k + i) });
    });
    turned(head, 'bellCrown', [[0, -0.36], [0.06, -0.36], [0.2, -0.26], [0.22, -0.22], [0.2, -0.2], [0, -0.2]], K.brassDark, 0, 0, 0);
    shine(cyl(head, 0.02, 0.3, K.brass, 0, -0.08, 0, 'y', 8), K.brass, 80); // the stem
    const bells = [];
    const at = [[0, 0.1, 0]];
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; at.push([Math.cos(a) * 0.17, -0.12 + (i % 2) * 0.08, Math.sin(a) * 0.17]); }
    for (const [x, y, z] of at) {
      const b = group(head, x, y, z);
      shine(ring(b, 0.018, 0.005, K.brass, 0, 0.07, 0), K.brass, 80); // (its loop)
      shine(ball(b, 0.065, K.brass, 0, 0, 0), K.brass, 90);
      box(b, 0.1, 0.012, 0.03, K.ink, 0, -0.035, 0.045, { rx: 0.6 }); // the slit
      ball(b, 0.016, K.iron, 0, -0.03, 0.04); // (the pellet seen through it)
      bells.push(b);
    }
    for (const [x, y, z] of at.slice(1)) box(head, 0.015, 0.015, Math.hypot(x, z), K.brassDark, x / 2, y + 0.07, z / 2, { ry: -Math.atan2(z, x) + Math.PI / 2 }); // (arms to the stem)
    const shake = () => { fx.sound('tock'); fx.tween(head.rotation, 'z', 0.35, 90, true); bells.forEach((b, i) => fx.tween(b.rotation, i % 2 ? 'x' : 'z', 0.5, 70 + i * 12, true)); };
    tapAll(head, shake);
    return { fit: 1.3, y: -0.2 };
  },

  // The altar: a lacquered table under a red cloth with a hem; offerings on
  // brass stands (apples, pears, white and green rice cakes stacked), a
  // porcelain water bowl, an incense burner; the five candles in the colours
  // of the five directions, lit when the order was right; a drawer below.
  altar(root, s, fx) {
    shine(box(root, 2.2, 0.08, 0.8, K.lacquer, 0, 0, 0), K.lacquer, 30);
    box(root, 2.1, 0.5, 0.7, K.lacquerDark, 0, -0.29, 0);
    for (const sx of [-1, 1]) box(root, 0.12, 0.62, 0.12, K.lacquer, sx * 1.02, -0.34, 0.33);
    box(root, 2.24, 0.012, 0.84, K.redFlag, 0, 0.046, 0); // the cloth
    box(root, 2.24, 0.3, 0.012, K.redFlag, 0, -0.1, 0.42); // (its fall at the front)
    box(root, 2.24, 0.04, 0.016, K.yellow, 0, -0.25, 0.425); // (its hem)
    for (let i = 0; i < 11; i++) box(root, 0.02, 0.06, 0.01, K.yellow, -1.0 + i * 0.2, -0.3, 0.43); // (fringe)
    // A drawer under the cloth: a ring pull.
    const dr = group(root, 0, -0.42, 0.355);
    box(dr, 0.7, 0.14, 0.02, K.lacquer, 0, 0, 0);
    ringPull(dr, fx, 0, 0, 0.012, 0.035);
    tapAll(dr.children[0], () => { fx.sound('bump'); fx.tween(dr.position, 'z', 0.39, 70, true); });
    dr.children[0].userData.tap = () => { fx.sound('bump'); fx.tween(dr.position, 'z', 0.39, 70, true); };
    // Offerings: on turned brass stands.
    const stand = (x, z) => turned(root, 'dishStand', [[0, 0], [0.08, 0], [0.08, 0.01], [0.03, 0.03], [0.03, 0.07], [0.15, 0.09], [0.16, 0.1], [0, 0.1]], K.brass, x, 0.05, z);
    stand(-0.8, -0.18);
    for (const [x, y, z] of [[-0.05, 0, -0.05], [0.05, 0, -0.05], [-0.05, 0, 0.05], [0.05, 0, 0.05], [0, 0.08, 0]]) {
      ball(root, 0.055, K.apple, -0.8 + x, 0.21 + y, -0.18 + z, [1, 0.9, 1]);
      cyl(root, 0.004, 0.03, K.pineDark, -0.8 + x, 0.27 + y, -0.18 + z, 'y', 5);
    }
    stand(0.8, -0.18);
    for (const [x, y, z] of [[-0.05, 0, 0], [0.06, 0, -0.03], [0, 0.08, 0]]) ball(root, 0.06, K.pear, 0.8 + x, 0.22 + y, -0.18 + z, [1, 1.05, 1]);
    stand(-0.42, -0.2);
    for (let i = 0; i < 5; i++) box(root, 0.2 - i * 0.02, 0.035, 0.12 - i * 0.01, i % 2 ? K.cakeGreen : K.cake, -0.42, 0.17 + i * 0.036, -0.2); // (rice cakes stacked)
    turned(root, 'waterBowl', [[0, 0], [0.05, 0], [0.06, 0.015], [0.1, 0.05], [0.11, 0.09], [0.1, 0.09], [0.09, 0.055], [0, 0.03]], K.porcelain, 0.38, 0.05, -0.2);
    cyl(root, 0.095, 0.004, K.water, 0.38, 0.13, -0.2, 'y', 20);
    // The incense burner: three feet, two ears, three sticks.
    const burner = group(root, 0.0, 0.05, -0.24);
    turned(burner, 'burner', [[0, 0.02], [0.06, 0.02], [0.09, 0.05], [0.09, 0.1], [0.08, 0.11], [0, 0.1]], K.brassDark, 0, 0, 0);
    for (let i = 0; i < 3; i++) { const a = i * 2.09; cyl(burner, 0.012, 0.03, K.brassDark, Math.cos(a) * 0.05, 0.01, Math.sin(a) * 0.05, 'y', 6); }
    for (const sx of [-1, 1]) ring(burner, 0.02, 0.006, K.brass, sx * 0.095, 0.11, 0, { ry: Math.PI / 2 });
    for (let i = 0; i < 3; i++) { cyl(burner, 0.004, 0.22, K.pineDark, (i - 1) * 0.02, 0.2, 0, 'y', 5); glow(fx, ball(burner, 0.006, '#ff7a2a', (i - 1) * 0.02, 0.31, 0), '#ff7a2a'); }
    // The candles.
    FIVE_HEX.forEach((c, i) => candle(root, fx, -0.6 + i * 0.3, 0.05, 0.17, c, 0.26, s.open, 0.75));
    return { fit: 1.8, y: 0 };
  },

  // The five flags in their stand: poles with brass spear tips and red
  // tassels, the cloths rolled and tied until planted, then flying with a
  // stitched hem. A planted flag waves when tapped.
  flags(root, s, fx) {
    box(root, 1.6, 0.1, 0.5, K.pineDark, 0, -0.5, 0);
    box(root, 1.5, 0.04, 0.42, K.pine, 0, -0.43, 0);
    for (const sx of [-1, 1]) box(root, 0.1, 0.06, 0.5, K.lacquerDark, sx * 0.7, -0.58, 0);
    FIVE_HEX.forEach((c, i) => {
      const g = group(root, -0.6 + i * 0.3, -0.42, 0);
      ring(root, 0.03, 0.01, K.ink, -0.6 + i * 0.3, -0.408, 0, { rx: Math.PI / 2 }); // (its socket)
      cyl(g, 0.018, 1.2, K.pine, 0, 0.6, 0, 'y', 8);
      shine(cyl(g, 0.025, 0.05, K.brass, 0, 1.2, 0, 'y', 10), K.brass, 80);
      shine(cyl(g, 0.001, 0.1, K.brass, 0, 1.28, 0, 'y', 8, 0.025), K.brass, 90); // (the spear tip)
      for (let k = 0; k < 5; k++) cyl(g, 0.004, 0.08, K.red, Math.cos(k * 1.26) * 0.018, 1.15, Math.sin(k * 1.26) * 0.018, 'y', 4); // (a red tassel)
      const cloth = group(g, 0, 0.98, 0);
      if (s.open) {
        box(cloth, 0.32, 0.4, 0.01, c, 0.17, 0, 0);
        const hem = c === K.white ? K.hanjiOld : K.ink;
        for (const y of [0.19, -0.19]) box(cloth, 0.32, 0.02, 0.012, hem, 0.17, y, 0);
        box(cloth, 0.02, 0.4, 0.012, hem, 0.32, 0, 0);
        for (const y of [0.17, 0, -0.17]) ring(cloth, 0.022, 0.004, K.string, 0, y, 0, { rx: Math.PI / 2 }); // (tied to the pole)
        tapAll(cloth, () => { fx.sound('tock'); fx.tween(cloth.rotation, 'y', 0.5, 160, true); });
      } else {
        cyl(cloth, 0.04, 0.42, c, 0.03, 0, 0, 'y', 12);
        for (const y of [0.12, -0.12]) ring(cloth, 0.042, 0.006, K.string, 0.03, y, 0, { rx: Math.PI / 2 });
        g.rotation.z = (i - 2) * 0.08;
      }
      g.children.forEach((m) => { if (!m.userData.tap) tapAll(m, () => { fx.sound('tock'); fx.tween(g.rotation, 'z', g.rotation.z + 0.1, 120, true); }); });
    });
    return { fit: 1.6, y: 0.2 };
  },

  // The brass mirror on its stand: a turned rim, the polished face, two posts
  // with finials, brass pivots it tilts on, a base on feet. After the name is
  // set, a pale face in it.
  mirror(root, s, fx) {
    box(root, 0.8, 0.08, 0.34, K.lacquerDark, 0, -0.6, 0);
    box(root, 0.72, 0.03, 0.28, K.lacquer, 0, -0.545, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(root, 0.08, 0.05, 0.06, K.lacquerDark, sx * 0.34, -0.66, sz * 0.13);
    for (const sx of [-1, 1]) {
      box(root, 0.05, 0.9, 0.05, K.lacquer, sx * 0.42, -0.1, 0);
      box(root, 0.09, 0.12, 0.12, K.lacquer, sx * 0.42, -0.5, 0, { rx: 0.0 }); // (the post's foot block)
      turned(root, 'finial', [[0, 0], [0.035, 0], [0.04, 0.02], [0.02, 0.05], [0.035, 0.08], [0, 0.12]], K.brass, sx * 0.42, 0.35, 0);
      shine(cyl(root, 0.03, 0.05, K.brass, sx * 0.395, 0.05, 0, 'x', 14), K.brass, 80); // (the pivot)
    }
    const disc = group(root, 0, 0.05, 0.0);
    shine(cyl(disc, 0.38, 0.05, K.brassDark, 0, 0, 0, 'z', 40), K.brassDark, 60);
    shine(ring(disc, 0.36, 0.022, K.brass, 0, 0, 0.026), K.brass, 90);
    const glass = shine(cyl(disc, 0.34, 0.01, '#c9c2ae', 0, 0, 0.028, 'z', 40), '#c9c2ae', 120);
    shine(ball(disc, 0.05, K.brass, 0, 0, -0.03, [1, 1, 0.5]), K.brass, 80); // (the knob on its back)
    for (let i = 0; i < 12; i++) { const a = i * 0.524; shine(ball(disc, 0.014, K.brassLight, Math.cos(a) * 0.36, Math.sin(a) * 0.36, -0.03), K.brassLight, 90); }
    if (s.open) {
      const g = new THREE.MeshBasicMaterial({ color: K.face, transparent: true, opacity: 0.35 });
      fx.trash.push(g);
      const face = new THREE.Mesh(new THREE.CircleGeometry(0.16, 20), g);
      face.position.set(0, 0.02, 0.035);
      face.scale.y = 1.25;
      disc.add(face);
      fx.trash.push(face.geometry);
    }
    tapAll(disc, () => { fx.sound('bump'); fx.tween(disc.rotation, 'x', 0.35, 160, true); });
    glass.userData.tap = disc.children[0].userData.tap;
    return { fit: 1.2, y: 0 };
  },

  // The paper door to the shrine in its frame: a lattice over hanji, a solid
  // lower panel, iron hinges, a brass ring on a round plate, and the long
  // brass padlock on its hasp (its numbers are Hanja: set below). Tapped, it
  // rattles in the frame.
  shrineDoor(root, s, fx) {
    for (const sx of [-1, 1]) box(root, 0.12, 2.1, 0.14, K.pineDark, sx * 0.62, 0, -0.02); // the posts
    box(root, 1.36, 0.14, 0.16, K.pineDark, 0, 1.08, -0.02); // the lintel
    box(root, 1.36, 0.1, 0.2, K.pineDark, 0, -1.04, 0); // the sill
    const door = group(root, 0, 0, 0);
    box(door, 1.1, 1.9, 0.05, K.pine, 0, 0, 0);
    box(door, 0.96, 1.3, 0.02, K.hanji, 0, 0.18, 0.03);
    for (let i = 0; i <= 8; i++) box(door, 0.96, 0.022, 0.03, K.pineDark, 0, -0.47 + i * 0.1625, 0.045);
    for (let i = 0; i <= 6; i++) box(door, 0.022, 1.3, 0.03, K.pineDark, -0.48 + i * 0.16, 0.18, 0.045);
    box(door, 0.96, 0.4, 0.03, K.pineDark, 0, -0.68, 0.03); // the lower panel
    box(door, 0.8, 0.26, 0.01, K.pine, 0, -0.68, 0.05);
    for (const y of [0.7, -0.6]) { // iron hinges
      box(door, 0.22, 0.06, 0.01, K.iron, -0.46, y, 0.055);
      cyl(door, 0.02, 0.1, K.iron, -0.56, y, 0.04, 'y', 8);
      nails(door, [[-0.5, y, 0.063], [-0.4, y, 0.063]], K.ink);
    }
    const handle = group(door, 0.38, -0.1, 0.06);
    shine(cyl(handle, 0.07, 0.012, K.brass, 0, 0, 0, 'z', 24), K.brass, 80);
    nails(handle, [[0.05, 0.05, 0.008], [-0.05, 0.05, 0.008], [0.05, -0.05, 0.008], [-0.05, -0.05, 0.008]]);
    const loop = group(handle, 0, 0, 0.012);
    shine(ring(loop, 0.07, 0.012, K.brass, 0, -0.07, 0), K.brass, 80);
    tapAll(loop, () => { fx.sound('tock'); fx.tween(loop.rotation, 'x', -0.8, 140, true); });
    // The hasp and the long padlock (a bar through a brass case).
    shine(box(door, 0.06, 0.16, 0.012, K.brassDark, 0.5, 0.22, 0.06), K.brassDark, 60);
    shine(box(root, 0.06, 0.16, 0.012, K.brassDark, 0.61, 0.22, 0.06), K.brassDark, 60);
    const lock = group(root, 0.55, 0.22, 0.1);
    shine(box(lock, 0.3, 0.07, 0.06, K.brass, 0, 0, 0), K.brass, 90);
    for (const sx of [-1, 1]) shine(cyl(lock, 0.04, 0.02, K.brassLight, sx * 0.16, 0, 0, 'x', 12), K.brassLight, 90);
    shine(cyl(lock, 0.01, 0.3, K.brassDark, 0, 0.06, 0, 'x', 6), K.brassDark, 60); // (the bar)
    for (let i = 0; i < 3; i++) shine(cyl(lock, 0.026, 0.05, K.brassLight, -0.08 + i * 0.08, 0, 0.035, 'x', 10), K.brassLight, 90); // (its three rings)
    tapAll(lock, () => { fx.sound('bump'); fx.tween(lock.rotation, 'z', 0.15, 70, true); });
    if (s.open) { door.position.x = -0.95; lock.visible = false; }
    for (const m of door.children) if (!m.userData.tap && m !== handle) tapAll(m, () => { fx.sound(s.open ? 'pop' : 'bump'); fx.tween(door.position, 'z', 0.04, 70, true); });
    return { fit: 1.9, y: 0 };
  },
  // The wardrobe (a two-door cabinet on a stand): brass hinges and corner
  // plates, ring pulls, the round lock plate the brass key turns in; open
  // once the key was used, the grandmother's clothes folded inside.
  wardrobe(root, s, fx) {
    box(root, 1.3, 1.7, 0.04, K.pineDark, 0, 0, -0.3); // back
    for (const sx of [-1, 1]) box(root, 0.05, 1.7, 0.62, K.pineDark, sx * 0.64, 0, 0);
    box(root, 1.4, 0.06, 0.68, K.lacquerDark, 0, 0.88, 0); // top
    box(root, 1.3, 0.05, 0.62, K.pineDark, 0, -0.83, 0);
    box(root, 1.36, 0.2, 0.66, K.lacquerDark, 0, -0.96, 0); // the stand
    for (const sx of [-1, 1]) box(root, 0.12, 0.12, 0.64, K.lacquerDark, sx * 0.6, -1.1, 0);
    const inside = box(root, 1.2, 1.58, 0.54, K.lacquerDark, 0, 0, 0);
    inside.material = new THREE.MeshBasicMaterial({ color: '#1a0f0a', side: THREE.BackSide });
    fx.trash.push(inside.material);
    box(root, 1.24, 0.03, 0.56, K.pine, 0, -0.1, 0); // (a shelf)
    [K.blue, K.red, K.hanji, K.jade].forEach((c, i) => box(root, 0.5, 0.06, 0.4, c, -0.25 + (i % 2) * 0.5, -0.05 + Math.floor(i / 2) * 0.07, 0, { ry: 0.05 * (i - 1.5) })); // (clothes folded)
    for (const sx of [-1, 1]) {
      const d = group(root, sx * 0.62, 0, 0.32);
      box(d, 0.62, 1.6, 0.04, K.pine, -sx * 0.31, 0, 0);
      box(d, 0.5, 1.4, 0.01, K.pineLight, -sx * 0.31, 0, 0.022);
      for (let i = 0; i < 3; i++) box(d, 0.5, 0.004, 0.004, K.pineDark, -sx * 0.31, -0.45 + i * 0.45, 0.028); // (grain)
      for (const y of [0.6, -0.6]) { shine(box(d, 0.14, 0.1, 0.012, K.brass, -sx * 0.06, y, 0.03), K.brass, 70); nails(d, [[-sx * 0.03, y, 0.04], [-sx * 0.1, y, 0.04]]); }
      for (const y of [0.78, -0.78]) shine(box(d, 0.12, 0.04, 0.012, K.brass, -sx * 0.55, y, 0.03), K.brass, 70); // (corner plates)
      ringPull(d, fx, -sx * 0.52, -0.16, 0.025, 0.05);
      if (s.open) d.rotation.y = sx * 1.9;
      for (const m of d.children.slice(0, 2)) m.userData.tap = () => { fx.sound(s.open ? 'pop' : 'bump'); if (!s.open) fx.tween(d.rotation, 'y', sx * 0.03, 70, true); };
    }
    if (!s.open) { // the lock plate across the doors, a keyhole
      shine(cyl(root, 0.12, 0.014, K.brass, 0, 0.15, 0.35, 'z', 24), K.brass, 80);
      box(root, 0.02, 0.06, 0.004, K.ink, 0, 0.14, 0.358);
      ball(root, 0.014, K.ink, 0, 0.17, 0.357, [1, 1, 0.3]);
    }
    return { fit: 2.0, y: -0.1 };
  },

  // The calendar on the wall: a nail and string, a printed header, the
  // grid of days (what is written on it is read below). It swings on its nail when tapped.
  calendar(root, s, fx) {
    shine(ball(root, 0.03, K.brass, 0, 0.62, 0.02), K.brass, 80);
    for (const sx of [-1, 1]) box(root, 0.006, 0.28, 0.006, K.string, sx * 0.13, 0.5, 0.01, { rz: sx * 0.5 });
    box(root, 0.9, 0.06, 0.05, K.pineDark, 0, 0.38, 0); // the top strip
    for (let i = 0; i < 3; i++) box(root, 0.82, 1.0, 0.004, i ? K.hanjiOld : K.hanji, 0.004 * i, -0.15 - 0.006 * i, -0.004 * i);
    box(root, 0.82, 0.14, 0.006, K.red, 0, 0.27, 0.003); // (the month, in red)
    for (let i = 0; i < 6; i++) box(root, 0.76, 0.004, 0.006, K.hanjiOld, 0, 0.12 - i * 0.14, 0.004);
    for (let i = 0; i < 8; i++) box(root, 0.004, 0.7, 0.006, K.hanjiOld, -0.38 + i * 0.1085, -0.23, 0.004);
    box(root, 0.1, 0.7, 0.006, '#f4d6d2', -0.325, -0.23, 0.003); // (Sundays, pink)
    tapAll(root, () => { fx.sound('tock'); fx.tween(root.rotation, 'z', 0.04, 120, true); });
    return { fit: 1.2, y: -0.05 };
  },

  // The geomancer's compass: a lacquered square base, a turned wooden disc in
  // rings, a needle under glass that swings when tapped and settles north.
  compass(root, s, fx) {
    box(root, 1.0, 0.08, 1.0, K.lacquerDark, 0, -0.06, 0);
    shine(box(root, 0.96, 0.02, 0.96, K.lacquer, 0, -0.01, 0), K.lacquer, 30);
    turned(root, 'compassDisc', [[0, 0], [0.44, 0], [0.45, 0.02], [0.44, 0.04], [0, 0.04]], K.pineLight, 0, 0, 0);
    [0.42, 0.34, 0.26, 0.18].forEach((r, i) => ring(root, r, 0.005, i % 2 ? K.red : K.ink, 0, 0.045, 0, { rx: Math.PI / 2 }));
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; box(root, 0.004, 0.003, 0.08, K.ink, Math.cos(a) * 0.38, 0.045, Math.sin(a) * 0.38, { ry: -a + Math.PI / 2 }); }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; box(root, 0.004, 0.003, 0.08, K.ink, Math.cos(a) * 0.22, 0.045, Math.sin(a) * 0.22, { ry: -a + Math.PI / 2 }); }
    shine(cyl(root, 0.12, 0.03, K.brass, 0, 0.055, 0, 'y', 24), K.brass, 80);
    cyl(root, 0.1, 0.01, K.hanji, 0, 0.072, 0, 'y', 24);
    const needle = group(root, 0, 0.08, 0);
    box(needle, 0.012, 0.006, 0.09, K.red, 0, 0, -0.045);
    box(needle, 0.012, 0.006, 0.09, K.ink, 0, 0, 0.045);
    shine(ball(needle, 0.012, K.brass, 0, 0.004, 0), K.brass, 90);
    const glass = new THREE.Mesh(geo('compassGlass', () => new THREE.CylinderGeometry(0.11, 0.11, 0.01, 24)), new THREE.MeshPhongMaterial({ color: '#d7ecf2', transparent: true, opacity: 0.25, shininess: 120 }));
    glass.position.y = 0.09;
    root.add(glass);
    fx.trash.push(glass.material);
    tapAll(root, () => { fx.sound('tock'); fx.tween(needle.rotation, 'y', 1.6, 500, true); });
    return { fit: 1.1, y: 0 };
  },

  // The painting of the generals, mounted as a hanging scroll: silk border,
  // a top rod on a cord, a bottom roller with turned ends. It sways when
  // tapped. (What is painted on it is read below.)
  generals(root, s, fx) {
    const sc = group(root, 0, 0.75, 0);
    for (const sx of [-1, 1]) box(sc, 0.006, 0.3, 0.006, K.string, sx * 0.14, 0.13, 0, { rz: sx * 0.55 });
    shine(ball(sc, 0.025, K.brass, 0, 0.26, 0), K.brass, 80);
    cyl(sc, 0.025, 1.0, K.lacquerDark, 0, 0, 0, 'x', 10); // the top rod
    box(sc, 0.92, 1.55, 0.006, '#4a5e7a', 0, -0.8, 0); // (the blue silk mount)
    box(sc, 0.92, 0.18, 0.008, '#c9b27a', 0, -0.13, 0.001); // (the band above)
    box(sc, 0.74, 1.12, 0.008, K.hanjiOld, 0, -0.8, 0.002); // the painting
    // The painting, faded to browns (its colours are read below, not here): five figures in a row.
    [0, 1, 2, 3, 4].forEach((i) => {
      const x = -0.28 + i * 0.14;
      box(sc, 0.1, 0.34, 0.004, ['#8a6a4a', '#7a5a3e', '#93734f', '#806246', '#76583c'][i], x, -0.92, 0.008);
      ball(sc, 0.035, '#e8cfa8', x, -0.7, 0.008, [1, 1, 0.2]);
      box(sc, 0.09, 0.02, 0.004, K.ink, x, -0.66, 0.009);
    });
    for (let i = 0; i < 5; i++) box(sc, 0.6, 0.012, 0.004, '#bfa46a', 0, -0.4 - i * 0.03, 0.006); // (clouds)
    cyl(sc, 0.03, 0.96, K.lacquerDark, 0, -1.58, 0, 'x', 12); // the bottom roller
    for (const sx of [-1, 1]) turned(sc, 'rollerEnd', [[0, 0], [0.04, 0], [0.045, 0.02], [0.03, 0.05], [0, 0.06]], K.brass, sx * 0.48, -1.58, 0).rotation.z = -sx * Math.PI / 2;
    tapAll(sc, () => { fx.sound('tock'); fx.tween(sc.rotation, 'z', 0.06, 260, true); });
    return { fit: 1.9, y: -0.05 };
  },

  // The diary: a red cloth-bound notebook, corners worn, a ribbon marker; its
  // cover lifts when tapped.
  diary(root, s, fx) {
    box(root, 0.9, 0.12, 0.64, K.hanji, 0.01, 0, 0); // the pages
    for (let i = 0; i < 6; i++) box(root, 0.88, 0.002, 0.002, K.hanjiOld, 0.02, -0.05 + i * 0.02, 0.321);
    box(root, 0.92, 0.02, 0.66, '#8a1f1a', 0, -0.07, 0);
    box(root, 0.05, 0.16, 0.66, '#6e1712', -0.46, 0, 0); // the spine
    for (let i = 0; i < 3; i++) box(root, 0.052, 0.004, 0.66, '#c9a23f', -0.46, -0.05 + i * 0.05, 0); // (its bands)
    box(root, 0.03, 0.004, 0.36, K.yellow, 0.1, 0.06, 0.48, { ry: 0.2 }); // (the ribbon marker)
    const cover = group(root, -0.46, 0.07, 0);
    box(cover, 0.92, 0.02, 0.66, '#8a1f1a', 0.46, 0, 0);
    box(cover, 0.6, 0.004, 0.3, '#a82a22', 0.5, 0.012, 0); // (a pressed panel)
    for (const [x, z] of [[0.86, 0.29], [0.86, -0.29]]) box(cover, 0.08, 0.022, 0.08, '#d8a89a', x, 0, z, { ry: 0.78 }); // (worn corners)
    tapAll(cover, () => { fx.sound('tock'); fx.tween(cover.rotation, 'z', 0.5, 200, true); });
    return { fit: 1.1, y: 0 };
  },

  // The memorial tablet: a wooden tablet with a rounded head in a lacquered
  // seat, its paper cover, a brass dish of water before it. It rocks when
  // tapped. (The name it waits for is set below.)
  tablet(root, s, fx) {
    box(root, 0.9, 0.08, 0.5, K.lacquerDark, 0, -0.6, 0);
    shine(box(root, 0.6, 0.12, 0.3, K.lacquer, 0, -0.5, 0), K.lacquer, 30); // the seat
    const t = group(root, 0, -0.44, 0);
    box(t, 0.28, 0.86, 0.06, K.pineLight, 0, 0.43, 0);
    cyl(t, 0.14, 0.06, K.pineLight, 0, 0.86, 0, 'z', 20); // (its rounded head)
    box(t, 0.2, 0.7, 0.004, K.pine, 0, 0.42, 0.031); // (the inner face)
    if (!s.open) box(t, 0.29, 0.6, 0.004, K.hanji, 0, 0.32, 0.034); // (a paper over its face, the name not yet set)
    else for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) box(t, 0.07 - k * 0.03, 0.014, 0.004, K.ink, k * 0.01, 0.68 - i * 0.12 - k * 0.03, 0.034, { rz: 0.15 - k * 0.3 }); // (brush strokes, faint at this size)
    tapAll(t, () => { fx.sound('tock'); fx.tween(t.rotation, 'z', 0.05, 90, true); });
    turned(root, 'tabletDish', [[0, 0], [0.05, 0], [0.12, 0.03], [0.13, 0.04], [0, 0.03]], K.brass, 0, -0.56, 0.32);
    cyl(root, 0.11, 0.004, K.water, 0, -0.52, 0.32, 'y', 20);
    return { fit: 1.3, y: -0.1 };
  },

  // The mother-of-pearl box: black lacquer, shell flowers and a border that
  // catch the light, brass hinges and a clasp; the lid lifts when tapped,
  // the folded page of radicals inside.
  jagae(root, s, fx) {
    const pearl = ['#e9f1f4', '#dfe8f6', '#f2e8f0', '#e6f4ec'];
    shine(box(root, 0.9, 0.3, 0.6, K.ink, 0, 0, 0), K.ink, 90);
    box(root, 0.84, 0.02, 0.54, K.hanji, 0, 0.14, 0); // (the page inside)
    const lid = group(root, 0, 0.15, -0.3);
    shine(box(lid, 0.92, 0.08, 0.62, K.ink, 0, 0.04, 0.3), K.ink, 90);
    const inlay = (g, x, y, z, w, d, c, ry = 0) => shine(box(g, w, 0.004, d, c, x, y, z, { ry }), c, 140);
    for (let i = 0; i < 14; i++) for (const z of [0.58, 0.02]) shine(ball(lid, 0.016, pearl[i % 4], -0.42 + i * 0.065, 0.081, z, [1.6, 0.15, 1]), pearl[i % 4], 140); // (a border of shell chips)
    for (let k = 0; k < 3; k++) { // (three shell flowers)
      const cx = -0.24 + k * 0.24;
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const c = pearl[(i + k) % 4]; shine(ball(lid, 0.03, c, cx + Math.cos(a) * 0.045, 0.082, 0.3 + Math.sin(a) * 0.045, [1.4, 0.12, 0.7]), c, 140).rotation.y = -a; }
      inlay(lid, cx, 0.084, 0.3, 0.03, 0.03, '#f7f2d8');
      inlay(lid, cx + 0.06, 0.083, 0.38, 0.12, 0.008, '#cfe3d8', 0.6); // (a stem)
    }
    for (let i = 0; i < 10; i++) shine(ball(root, 0.018, pearl[i % 4], -0.4 + i * 0.09, -0.02, 0.3, [1.6, 1, 0.15]), pearl[i % 4], 140); // (the front border)
    for (const sx of [-1, 1]) shine(box(root, 0.1, 0.06, 0.012, K.brass, sx * 0.25, 0.14, -0.306), K.brass, 80); // (hinges)
    shine(box(lid, 0.07, 0.1, 0.012, K.brass, 0, 0.0, 0.615), K.brass, 80); // (the clasp)
    tapAll(lid, () => { fx.sound('tock'); fx.tween(lid.rotation, 'x', -1.2, 260, true); });
    return { fit: 1.1, y: 0 };
  },
};
