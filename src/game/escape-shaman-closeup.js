// Night at the Shrine's close-ups (신당의 밤): the puzzle things drawn alone
// and large at the top of their panel, turned by a drag, parts tapped (Yozi
// 2026-12-11: "the detail is a little less" than the Euljiro room). The kit
// is the first room's (game/escape-closeup.js KIT); a model is
// (root, s, fx) → { fit, y }, s: { open, lock, act }.
// Loaded with the room's screens (game/escape-shaman-ui.js), never in the
// first download.
import * as THREE from 'three';
import { box, cyl, group, wheels } from './escape-closeup.js';

// (Helpers by name, never the KIT object: importing KIT keeps all of three.js in the first download.)
const K = {
  lacquer: '#5a1f17', lacquerDark: '#3a140f', pine: '#a8794a', pineDark: '#6e4a2c', brass: '#c9a23f', brassDark: '#8a6a22',
  hanji: '#efe6cf', hanjiOld: '#d9caa2', red: '#b0251b', ink: '#1c1c1e', rice: '#f4efe2', jade: '#4f8a6e', bamboo: '#c8b46a', bambooDark: '#8f7d3c',
  blue: '#2c5aa0', redFlag: '#c0392b', yellow: '#e2b93b', white: '#f4f1ea', black: '#23262b', flame: '#ffcf6b', face: '#d8d4c8',
};
const FIVE_HEX = [K.blue, K.redFlag, K.yellow, K.white, K.black];
const tapBump = (obj, fx, key = 'y', by = 0.03) => obj.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); fx.tween(obj.position, key, obj.position[key] + by, 90, true); }; });

export const MODELS = {
  // The low table where fortunes were read: rice tray, coin bowl, the book of
  // days, a candle; the small drawer with a four-wheel date lock.
  fortuneTable(root, s, fx) {
    box(root, 2.0, 0.08, 1.2, K.lacquer, 0, 0, 0);
    box(root, 1.9, 0.18, 1.1, K.lacquerDark, 0, -0.13, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      box(root, 0.1, 0.42, 0.1, K.lacquerDark, sx * 0.88, -0.42, sz * 0.48);
      box(root, 0.16, 0.04, 0.16, K.brass, sx * 0.88, -0.02, sz * 0.48); // (brass corners)
    }
    // The drawer.
    const drawer = group(root, 0, -0.13, 0.55);
    box(drawer, 0.8, 0.16, 0.04, K.lacquer, 0, 0, 0.02);
    box(drawer, 0.74, 0.12, 0.5, K.pineDark, 0, -0.01, -0.25);
    cyl(drawer, 0.03, 0.03, K.brass, 0.3, 0, 0.06, 'z', 10);
    wheels(drawer, 4, -0.08, 0, 0.045, s, fx);
    if (s.open) {
      drawer.position.z = 0.95;
      box(drawer, 0.5, 0.06, 0.36, K.hanjiOld, -0.05, 0.06, -0.25, { ry: 0.1 }); // the clients' book
      box(drawer, 0.22, 0.01, 0.16, K.white, 0.22, 0.1, -0.2, { ry: -0.3 }); // the photo
    }
    drawer.traverse((m) => { m.userData.tap = () => { fx.sound(s.open ? 'pop' : 'bump'); if (!s.open) fx.tween(drawer.position, 'z', 0.6, 70, true); }; });
    // The rice tray, with grains in a little heap.
    box(root, 0.6, 0.04, 0.44, K.pine, -0.55, 0.06, -0.15);
    for (let i = 0; i < 40; i++) {
      const a = i * 2.4, r = 0.04 + (i % 7) * 0.022;
      box(root, 0.018, 0.012, 0.01, K.rice, -0.55 + Math.cos(a) * r, 0.09 + (i % 3) * 0.006, -0.15 + Math.sin(a) * r * 0.7, { ry: a });
    }
    // The coin bowl: three old coins with square holes.
    const bowl = group(root, 0.1, 0.1, -0.25);
    cyl(bowl, 0.16, 0.1, K.brassDark, 0, 0, 0, 'y', 20, 0.11);
    for (let i = 0; i < 3; i++) {
      const c = group(bowl, -0.06 + i * 0.06, 0.06, 0.02 * i);
      cyl(c, 0.04, 0.008, K.brass, 0, 0, 0, 'y', 16);
      box(c, 0.016, 0.012, 0.016, K.ink, 0, 0.002, 0);
    }
    tapBump(bowl, fx);
    // The book of days, open; a short candle in a brass holder.
    const book = group(root, 0.6, 0.06, -0.05);
    box(book, 0.28, 0.03, 0.4, K.hanji, -0.15, 0, 0, { rz: 0.06 });
    box(book, 0.28, 0.03, 0.4, K.hanji, 0.15, 0, 0, { rz: -0.06 });
    for (let i = 0; i < 6; i++) box(book, 0.012, 0.004, 0.3, K.ink, 0.06 + i * 0.035, 0.02, 0);
    cyl(root, 0.08, 0.03, K.brass, 0.75, 0.06, 0.35, 'y', 14);
    cyl(root, 0.035, 0.18, K.white, 0.75, 0.16, 0.35, 'y', 10);
    const flame = cyl(root, 0.02, 0.06, K.flame, 0.75, 0.28, 0.35, 'y', 8, 0.001);
    flame.material = new THREE.MeshBasicMaterial({ color: K.flame });
    fx.trash.push(flame.material);
    return { fit: 1.7, y: -0.1 };
  },

  // The tube of twelve numbered sticks; the ones pulled stand up.
  sticks(root, s, fx) {
    cyl(root, 0.26, 0.9, K.bamboo, 0, 0, 0, 'y', 20);
    for (const y of [-0.3, 0.05, 0.38]) cyl(root, 0.27, 0.03, K.bambooDark, 0, y, 0, 'y', 20);
    cyl(root, 0.23, 0.02, K.ink, 0, 0.45, 0, 'y', 20);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, r = 0.12 + (i % 2) * 0.06;
      const st = group(root, Math.cos(a) * r, 0.45, Math.sin(a) * r);
      box(st, 0.035, 0.7, 0.012, K.pine, 0, 0.05, 0, { rz: Math.cos(a) * 0.08, rx: Math.sin(a) * 0.08 });
      box(st, 0.037, 0.08, 0.014, K.red, 0, 0.36, 0); // (a red tip, its number below)
      if (s.open && i % 4 === 0) st.position.y += 0.25;
      st.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); fx.tween(st.position, 'y', st.position.y + 0.18, 160, true); }; });
    }
    return { fit: 1.4, y: 0.25 };
  },

  // The wooden chest with brass butterfly fittings; its date lock (month,
  // day, hour) on the front flap, which drops when it opens.
  chest(root, s, fx) {
    box(root, 1.8, 0.95, 0.9, K.pineDark, 0, 0, 0);
    box(root, 1.86, 0.06, 0.96, K.lacquerDark, 0, 0.5, 0);
    for (const sx of [-1, 1]) {
      box(root, 0.08, 0.95, 0.04, K.brassDark, sx * 0.88, 0, 0.46);
      for (const sy of [-1, 1]) box(root, 0.18, 0.12, 0.02, K.brass, sx * 0.78, sy * 0.38, 0.46, { rz: sx * sy * 0.5 }); // (butterfly hinges)
    }
    for (const sx of [-1, 1]) cyl(root, 0.06, 0.04, K.brass, sx * 0.95, 0.1, 0, 'x', 12); // (side rings)
    const flap = group(root, 0, -0.05, 0.47);
    box(flap, 1.5, 0.48, 0.04, K.pine, 0, 0.24, 0);
    box(flap, 0.4, 0.3, 0.02, K.brass, 0, 0.24, 0.03); // the lock plate, round like a moon
    cyl(flap, 0.12, 0.02, K.brassDark, 0, 0.3, 0.04, 'z', 20);
    wheels(flap, 6, 0, 0.13, 0.05, s, fx);
    if (s.open) {
      flap.rotation.x = 1.4;
      box(root, 0.4, 0.08, 0.3, K.red, -0.3, -0.1, 0.15); // the diary
      box(root, 0.3, 0.05, 0.2, K.ink, 0.3, -0.12, 0.15); // the cassette
    }
    flap.traverse((m) => { m.userData.tap = () => { fx.sound(s.open ? 'pop' : 'bump'); if (!s.open) fx.tween(flap.rotation, 'x', 0.08, 70, true); }; });
    return { fit: 1.8, y: 0 };
  },

  // The shaman's bell: seven little bells on a brass head, a handle with
  // five coloured ribbons. Tapped (or dragged down), it rings.
  bell(root, s, fx) {
    const head = group(root, 0, 0.35, 0);
    cyl(head, 0.05, 0.6, K.lacquer, 0, -0.55, 0, 'y', 10); // the handle
    FIVE_HEX.forEach((c, i) => box(head, 0.04, 0.5, 0.005, c, -0.08 + i * 0.04, -1.0, 0.02, { rz: (i - 2) * 0.08 }));
    cyl(head, 0.2, 0.06, K.brassDark, 0, -0.22, 0, 'y', 18);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const b = group(head, Math.cos(a) * 0.17, -0.1 + (i % 2) * 0.06, Math.sin(a) * 0.17);
      cyl(b, 0.07, 0.12, K.brass, 0, 0, 0, 'y', 14, 0.09);
      cyl(b, 0.02, 0.03, K.ink, 0, -0.07, 0, 'y', 8);
    }
    const ring = () => { fx.sound('tock'); fx.tween(head.rotation, 'z', 0.35, 90, true); };
    head.traverse((m) => { m.userData.tap = ring; });
    return { fit: 1.3, y: -0.2 };
  },

  // The altar: offerings on brass dishes, the five candles in the colours of
  // the five directions, lit when the order was right.
  altar(root, s, fx) {
    box(root, 2.2, 0.08, 0.8, K.lacquer, 0, 0, 0);
    box(root, 2.1, 0.5, 0.7, K.lacquerDark, 0, -0.29, 0);
    box(root, 2.24, 0.02, 0.84, K.redFlag, 0, -0.08, 0.02); // the cloth's hem
    // Dishes: fruit, rice cakes, a bowl of water.
    for (const [x, c, n] of [[-0.75, K.redFlag, 4], [-0.35, K.white, 5], [0.75, K.yellow, 3]]) {
      cyl(root, 0.15, 0.06, K.brass, x, 0.07, -0.2, 'y', 18, 0.1);
      for (let i = 0; i < n; i++) cyl(root, 0.05, 0.06, c, x + (i % 2 ? 0.05 : -0.05), 0.13 + Math.floor(i / 2) * 0.05, -0.2 + (i % 3 - 1) * 0.03, 'y', 10);
    }
    cyl(root, 0.1, 0.1, K.white, 0.35, 0.09, -0.2, 'y', 18, 0.08);
    // The candles.
    FIVE_HEX.forEach((c, i) => {
      const g = group(root, -0.6 + i * 0.3, 0.04, 0.15);
      cyl(g, 0.07, 0.04, K.brass, 0, 0.02, 0, 'y', 12);
      cyl(g, 0.04, 0.3, c, 0, 0.19, 0, 'y', 10);
      if (s.open) {
        const f = cyl(g, 0.025, 0.08, K.flame, 0, 0.39, 0, 'y', 8, 0.001);
        f.material = new THREE.MeshBasicMaterial({ color: K.flame });
        fx.trash.push(f.material);
      }
      g.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); fx.tween(g.rotation, 'z', 0.08, 80, true); }; });
    });
    return { fit: 1.8, y: 0 };
  },

  // The five flags, rolled in their stand; standing in a row once planted.
  flags(root, s, fx) {
    box(root, 1.6, 0.12, 0.5, K.pineDark, 0, -0.5, 0);
    FIVE_HEX.forEach((c, i) => {
      const g = group(root, -0.6 + i * 0.3, -0.44, 0);
      cyl(g, 0.018, 1.2, K.pine, 0, 0.6, 0, 'y', 8);
      const cloth = box(g, s.open ? 0.32 : 0.08, s.open ? 0.4 : 0.42, 0.01, c, s.open ? 0.17 : 0.04, 0.98, 0);
      if (!s.open) cloth.rotation.y = 0.6;
      g.rotation.z = s.open ? 0 : (i - 2) * 0.08;
      g.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); fx.tween(g.rotation, 'z', g.rotation.z + 0.1, 120, true); }; });
    });
    return { fit: 1.6, y: 0.2 };
  },

  // The brass mirror on its stand; after the name is set, a pale face in it.
  mirror(root, s, fx) {
    box(root, 0.7, 0.08, 0.3, K.lacquerDark, 0, -0.6, 0);
    for (const sx of [-1, 1]) box(root, 0.05, 0.9, 0.05, K.lacquer, sx * 0.4, -0.15, 0);
    const disc = group(root, 0, 0.05, 0.02);
    cyl(disc, 0.38, 0.04, K.brassDark, 0, 0, 0, 'z', 32);
    const glass = cyl(disc, 0.34, 0.01, '#b9b2a0', 0, 0, 0.022, 'z', 32);
    if (s.open) {
      const g = new THREE.MeshBasicMaterial({ color: K.face, transparent: true, opacity: 0.35 });
      fx.trash.push(g);
      const face = new THREE.Mesh(new THREE.CircleGeometry(0.16, 20), g);
      face.position.set(0, 0.02, 0.03);
      face.scale.y = 1.25;
      disc.add(face);
      fx.trash.push(face.geometry);
    }
    glass.userData.tap = () => { fx.sound('bump'); fx.tween(disc.rotation, 'y', 0.25, 120, true); };
    return { fit: 1.2, y: 0 };
  },

  // The paper door to the shrine: lattice, a brass ring, the three-number lock.
  shrineDoor(root, s, fx) {
    const door = group(root, 0, 0, 0);
    box(door, 1.1, 1.9, 0.06, K.pine, 0, 0, 0);
    box(door, 0.96, 1.76, 0.02, K.hanji, 0, 0, 0.035);
    for (let i = 1; i < 6; i++) box(door, 0.96, 0.03, 0.03, K.pineDark, 0, -0.88 + i * 0.293, 0.05);
    for (let i = 1; i < 4; i++) box(door, 0.03, 1.76, 0.03, K.pineDark, -0.48 + i * 0.24, 0, 0.05);
    const ring = group(door, 0.38, 0, 0.08);
    cyl(ring, 0.06, 0.02, K.brass, 0, 0, 0, 'z', 16);
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.012, 8, 20), new THREE.MeshLambertMaterial({ color: K.brass }));
    loop.position.y = -0.08;
    ring.add(loop);
    fx.trash.push(loop.geometry, loop.material);
    box(door, 0.24, 0.14, 0.04, K.brassDark, 0.38, 0.2, 0.08); // the lock (its numbers are Hanja: set below)
    if (s.open) door.position.x = -0.95;
    ring.traverse((m) => { m.userData.tap = () => { fx.sound(s.open ? 'pop' : 'bump'); fx.tween(door.position, 'z', 0.04, 70, true); }; });
    return { fit: 1.9, y: 0 };
  },
};
