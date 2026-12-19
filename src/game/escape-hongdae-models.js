// The Hongdae room's close-ups (Yozi 2026-12-11: "the new rooms' detail is a
// little lower"): the things its puzzles are on, drawn alone and large at the
// top of their panel like the first room's, and played there by hand: keys
// and drum pads struck, knobs turned, faders pushed up, light switches
// flipped, the locker and the stage door set on their own number wheels.
// What is struck here is what the panel below holds (the same draft): the
// server still judges, from the panel's button.
// Detail pass (Yozi 2026-12-14, the study room's rule): each thing has the
// parts the real one has (hinges, lugs, stands, jacks, screws), what moves
// moves when tapped, and metal, rubber, tolex, plastic and paper read apart.
// A model is (root, s, fx) → { fit, y } (game/escape-closeup.js).
import * as THREE from 'three';
import { mat, geo, box, cyl, group, wheels, sign } from './escape-closeup.js';
const K = {
  black: '#16161a', panel: '#24242b', grey: '#55565e', chrome: '#d5d9de', steel: '#9aa0a6', cream: '#f4eedd', white: '#fbfaf6',
  pink: '#ff2e8a', cyan: '#2fd6e0', yellow: '#ffd23f', red: '#c0392b', wood: '#6b4a30', locker: '#3a4a6a', lockerDark: '#2a3650',
  tolex: '#1e1d22', grill: '#3a3a40', gold: '#d8b448', shell: '#8a1f2a', skin: '#efe6d2',
  rubber: '#0c0c0e', lockerEdge: '#4a5c80', gaffer: '#2b2b30', brass: '#b8913a', cymbal: '#d1a640', cymbalDark: '#9c7826',
  plastic: '#e9e4da', screen: '#0e2a22', screenGlow: '#5dffa8', amber: '#ffb347', blueTape: '#3d6fa8', blueDark: '#2c537f',
  foam: '#2a2a30', shellDark: '#5e1219', piping: '#d9cfa8', cloth: '#2e2b26',
};

// A flat square with an emoji or a word on it (the console's song pictures, stickers).
function tile(fx, text, size = 0.12, bg = null, font = 54, ink = '#111') {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, 64, 64); }
  g.font = `${font}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = ink;
  g.fillText(text, 32, 36);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshBasicMaterial({ map: tex, transparent: !bg });
  fx.trash.push(tex, m);
  return new THREE.Mesh(geo('tile' + size, () => new THREE.PlaneGeometry(size, size)), m);
}
const glow = (color) => mat(color, true);
const ring = (g, r, t, color, x, y, z, o = {}) => {
  const m = new THREE.Mesh(geo(`t${r},${t},${o.arc || 0}`, () => new THREE.TorusGeometry(r, t, 8, 32, o.arc || Math.PI * 2)), mat(color));
  m.position.set(x, y, z);
  if (o.rx) m.rotation.x = o.rx;
  if (o.ry) m.rotation.y = o.ry;
  if (o.rz) m.rotation.z = o.rz;
  g.add(m);
  return m;
};
const ball = (g, r, color, x, y, z, s = [1, 1, 1]) => {
  const m = new THREE.Mesh(geo(`s${r}`, () => new THREE.SphereGeometry(r, 16, 12)), mat(color));
  m.position.set(x, y, z);
  m.scale.set(...s);
  g.add(m);
  return m;
};
// A screw head seen from the front (+z).
const screw = (g, x, y, z, r = 0.012, color = K.steel) => { cyl(g, r, 0.006, color, x, y, z, 'z', 8); box(g, r * 1.4, r * 0.25, 0.002, K.black, x, y, z + 0.004); };
// A thin rod from a to b (a stand's leg, a cable run).
function rod(g, r, color, a, b) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const len = va.distanceTo(vb);
  const m = new THREE.Mesh(geo(`c${r},${r},${len.toFixed(3)},6`, () => new THREE.CylinderGeometry(r, r, len, 6)), mat(color));
  m.position.copy(va).add(vb).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.sub(va).normalize());
  g.add(m);
  return m;
}
// A stand's three feet from a point down to the floor.
function tripod(g, x, y, z, floor, spread = 0.2, color = K.chrome) {
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + 0.5;
    rod(g, 0.008, color, [x, y, z], [x + Math.cos(a) * spread, floor, z + Math.sin(a) * spread]);
    ball(g, 0.014, K.rubber, x + Math.cos(a) * spread, floor + 0.006, z + Math.sin(a) * spread);
  }
}
// A drum: its shell, both hoops, lugs round the side and tension rods on top.
function drumShell(g, r, h, axis = 'y') {
  const s = group(g, 0, 0, 0);
  if (axis === 'z') s.rotation.x = Math.PI / 2;
  cyl(s, r, h, K.shell, 0, 0, 0, 'y', 24);
  cyl(s, r * 1.005, h * 0.12, K.shellDark, 0, 0, 0, 'y', 24); // a wrap stripe
  for (const sy of [-1, 1]) ring(s, r + 0.006, 0.008, K.chrome, 0, sy * h / 2, 0, { rx: Math.PI / 2 });
  cyl(s, r * 0.97, 0.008, K.skin, 0, h / 2 + 0.002, 0, 'y', 24);
  const n = Math.max(6, Math.round(r * 50));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, cx = Math.cos(a) * (r + 0.012), cz = Math.sin(a) * (r + 0.012);
    box(s, 0.018, Math.min(0.05, h * 0.35), 0.016, K.chrome, cx, 0, cz, { ry: -a }); // a lug
    rod(s, 0.004, K.steel, [cx, h / 2 - 0.02, cz], [cx, h / 2 + 0.01, cz]); // its rod
  }
  return s;
}

// io: what the panel holds and plays — { note(n), drum(i), knobs, knob(i,
// v), faders, fader(i), icons(), cue(icon), used(), lights, light(i, bit),
// mix: [8 colours], keyColor: [8], listen(item), canListen(item) }; it
// fills io.live with what a model shows, so the panel's own buttons move it too.
export function hongdaeModels(io) {
  const live = io.live;
  return {
    // The band's lockers: three tall steel doors on hinges, louvres, name
    // cards and lift handles, band stickers; the middle one with a raccoon
    // sticker and a lock of number wheels.
    lockers(root, s, fx) {
      box(root, 1.92, 0.08, 0.56, K.lockerDark, 0, 0.99, -0.25); // the top
      box(root, 1.92, 0.12, 0.52, K.rubber, 0, -1.0, -0.23); // the plinth
      const names = ['DRUMS', 'VOX', 'GTR'];
      for (let i = -1; i <= 1; i++) {
        const body = group(root, i * 0.62, 0, 0);
        box(body, 0.6, 1.9, 0.5, K.lockerDark, 0, 0, -0.25);
        box(body, 0.02, 1.9, 0.5, K.lockerEdge, -0.3, 0, -0.25);
        for (const hy of [0.7, 0, -0.7]) cyl(body, 0.014, 0.1, K.steel, -0.3, hy, 0.02, 'y', 8); // the hinges
        const door = group(body, -0.29, 0, 0.01);
        box(door, 0.58, 1.86, 0.03, K.locker, 0.29, 0, 0);
        box(door, 0.5, 1.78, 0.006, K.lockerEdge, 0.29, 0, 0.016); // the pressed panel
        for (const vy of [0.78, -0.62]) for (let v = 0; v < 5; v++) box(door, 0.34, 0.018, 0.012, K.lockerDark, 0.29, vy - v * 0.045, 0.024);
        // A lift handle in its recessed cup, and the name card in its holder.
        box(door, 0.06, 0.2, 0.01, K.lockerDark, 0.52, 0, 0.02);
        box(door, 0.04, 0.16, 0.03, K.chrome, 0.52, 0, 0.035);
        box(door, 0.2, 0.08, 0.008, K.chrome, 0.29, 0.58, 0.022);
        sign(fx, door, 0.17, 0.055, (g, W, H) => { g.fillStyle = K.cream; g.fillRect(0, 0, W, H); g.fillStyle = '#222'; g.font = `bold ${H * 0.62}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(names[i + 1], W / 2, H / 2 + 2); }, 0.29, 0.58, 0.027);
        if (i === -1) { const st = tile(fx, '🎸', 0.13, null, 52); st.position.set(0.2, -0.45, 0.022); st.rotation.z = 0.3; door.add(st); }
        if (i === 1) { const st = tile(fx, '⚡', 0.12, '#ffd23f', 46); st.position.set(0.36, -0.55, 0.022); st.rotation.z = -0.2; door.add(st); box(door, 0.3, 0.05, 0.004, K.gaffer, 0.25, 0.25, 0.021, { rz: 0.15 }); }
        if (i === 0) {
          const st = tile(fx, '🦝', 0.18, null, 56);
          st.position.set(0.29, 0.38, 0.022);
          door.add(st);
          wheels(door, 4, 0.29, -0.15, 0.02, s, fx);
          if (s.open) {
            door.rotation.y = -1.7;
            box(body, 0.54, 0.02, 0.44, K.lockerDark, 0, 0.55, -0.26); // the shelf
            box(body, 0.2, 0.12, 0.06, K.blueTape, -0.05, -0.2, -0.25); // the walkman
            cyl(body, 0.012, 0.42, K.wood, 0.12, -0.25, -0.2, 'x', 8); // the sticks
            cyl(body, 0.012, 0.42, K.wood, 0.12, -0.22, -0.26, 'x', 8);
            box(body, 0.3, 0.36, 0.08, '#202024', 0.08, 0.3, -0.36); // a hoodie on the hook
            cyl(body, 0.01, 0.08, K.chrome, 0.08, 0.5, -0.4, 'z', 6);
          }
          door.traverse((m) => { if (!m.userData.wheel) m.userData.tap = () => { fx.sound(s.open ? 'pop' : 'bump'); if (!s.open) fx.tween(door.rotation, 'y', -0.05, 70, true); }; });
        } else door.traverse((m) => { m.userData.tap = () => { fx.sound('bump'); fx.tween(door.rotation, 'y', -0.04, 70, true); }; });
      }
      return { fit: 1.5, y: 0 };
    },
    // The stage door: a steel fire door in its frame, a lit STAGE sign over
    // it, a push bar, a closer arm, kick plate and wire-glass window, the
    // card reader's lamp and its four-digit lock.
    stagedoor(root, s, fx) {
      box(root, 1.7, 2.5, 0.1, '#2c2c33', 0, 0.05, -0.12); // the wall round it
      box(root, 1.36, 2.22, 0.08, K.grey, 0, -0.04, -0.07); // the frame
      box(root, 1.24, 2.14, 0.08, K.black, 0, -0.08, -0.1);
      // The sign: a lit box over the frame.
      box(root, 0.56, 0.18, 0.08, K.black, 0, 1.2, -0.04);
      sign(fx, root, 0.5, 0.13, (g, W, H) => { g.fillStyle = '#120a0a'; g.fillRect(0, 0, W, H); g.fillStyle = '#ff4040'; g.font = `bold ${H * 0.7}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STAGE', W / 2, H / 2 + 2); }, 0, 1.2, 0.002);
      const door = group(root, -0.6, 0, 0);
      box(door, 1.2, 2.1, 0.05, K.panel, 0.6, -0.05, 0);
      box(door, 1.2, 0.28, 0.006, K.steel, 0.6, -0.95, 0.028); // the kick plate
      for (const sx of [0.06, 1.14]) screw(door, sx, -0.85, 0.032, 0.01);
      box(door, 0.3, 0.42, 0.01, '#9fb4c2', 0.6, 0.6, 0.026); // the wire-glass window
      for (let k = 0; k < 4; k++) { box(door, 0.3, 0.004, 0.002, K.steel, 0.6, 0.45 + k * 0.1, 0.032); box(door, 0.004, 0.42, 0.002, K.steel, 0.5 + k * 0.067, 0.6, 0.032); }
      box(door, 0.34, 0.46, 0.012, K.grey, 0.6, 0.6, 0.022);
      // The push bar on its two brackets.
      for (const bx of [0.2, 1.0]) box(door, 0.08, 0.1, 0.06, K.grey, bx, 0, 0.05);
      cyl(door, 0.025, 0.86, K.chrome, 0.6, 0, 0.08, 'x', 12);
      // The closer arm at the top.
      box(door, 0.3, 0.08, 0.07, K.grey, 0.95, 0.88, 0.05);
      box(root, 0.36, 0.03, 0.03, K.steel, 0.5, 0.96, 0.02, { rz: -0.12 });
      for (const hy of [0.8, 0, -0.8]) cyl(door, 0.016, 0.12, K.steel, 0.01, hy, 0.02, 'y', 8);
      sign(fx, door, 0.42, 0.1, (g, W, H) => { g.fillStyle = '#f2d23a'; g.fillRect(0, 0, W, H); g.fillStyle = '#111'; g.font = `bold ${H * 0.5}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CREW ONLY', W / 2, H / 2 + 1); }, 0.6, 0.25, 0.028);
      wheels(door, 4, 1.0, 0.2, 0.03, s, fx);
      // The card reader beside the door: a grey box with its lamp.
      box(root, 0.14, 0.22, 0.04, K.grey, 0.78, 0.2, -0.02);
      box(root, 0.1, 0.06, 0.01, K.black, 0.78, 0.15, 0.002);
      box(root, 0.06, 0.04, 0.02, s.open ? '#3fd07a' : '#ff3b3b', 0.78, 0.27, 0.005, { glow: true });
      box(root, 0.1, 0.1, 0.05, s.open ? '#3fd07a' : '#7a2e2e', 0.7, 1.22, -0.04, { glow: true });
      if (s.open) door.rotation.y = -1.6;
      door.traverse((m) => { if (!m.userData.wheel) m.userData.tap = () => { fx.sound(s.open ? 'pop' : 'bump'); if (!s.open) fx.tween(door.position, 'z', 0.02, 70, true); }; });
      return { fit: 1.9, y: 0 };
    },
    // The walkman: a cassette behind its window (hubs with teeth, the tape
    // across, its screws), the four piano keys on top, a volume wheel on the
    // side, the belt clip, and headphones on a curly cord to the jack.
    walkman(root, s, fx) {
      box(root, 0.9, 0.6, 0.22, K.blueTape, 0, 0, 0);
      box(root, 0.92, 0.04, 0.23, K.blueDark, 0, -0.29, 0);
      box(root, 0.86, 0.06, 0.005, K.chrome, 0, -0.2, 0.112); // the brushed strip
      sign(fx, root, 0.4, 0.05, (g, W, H) => { g.fillStyle = '#d5d9de'; g.fillRect(0, 0, W, H); g.fillStyle = '#1a2a44'; g.font = `bold italic ${H * 0.75}px system-ui`; g.textBaseline = 'middle'; g.fillText('dB-WALK  STEREO', 4, H / 2 + 1); }, -0.2, -0.2, 0.116);
      box(root, 0.64, 0.36, 0.02, K.blueDark, 0, 0.06, 0.105); // the lid frame
      box(root, 0.6, 0.32, 0.02, '#0f1418', 0, 0.06, 0.115);
      const tape = group(root, 0, 0.06, 0.12);
      box(tape, 0.5, 0.24, 0.01, K.cream, 0, 0, 0);
      box(tape, 0.3, 0.1, 0.012, '#4a3020', 0, -0.01, 0.001); // the brown tape seen through
      const reels = [-0.12, 0.12].map((x) => {
        const r = group(tape, x, -0.01, 0.009);
        r.rotation.x = Math.PI / 2;
        cyl(r, 0.04, 0.006, K.white, 0, 0, 0, 'y', 16);
        for (let t = 0; t < 6; t++) box(r, 0.008, 0.008, 0.02, K.black, Math.cos(t * 1.047) * 0.022, 0.004, Math.sin(t * 1.047) * 0.022, { ry: -t * 1.047 });
        return r;
      });
      for (const [sx, sy] of [[-0.23, 0.1], [0.23, 0.1], [-0.23, -0.1], [0.23, -0.1]]) screw(tape, sx, sy, 0.006, 0.008);
      const label = tile(fx, '♪', 0.1, K.cream, 40);
      label.position.set(0, 0.08, 0.008);
      tape.add(label);
      box(root, 0.05, 0.05, 0.01, '#ff4b4b', 0.36, 0.22, 0.112, { glow: true }); // the play lamp
      const keys = ['⏮', '▶', '⏭', '⏹'];
      keys.forEach((k, i) => {
        const key = group(root, -0.27 + i * 0.18, 0.33, 0.02);
        box(key, 0.14, 0.06, 0.16, i === 1 ? K.yellow : K.steel, 0, 0, 0);
        box(key, 0.14, 0.005, 0.02, K.black, 0, 0.03, 0.07);
        const t = tile(fx, k, 0.08, null, 44);
        t.rotation.x = -Math.PI / 2; t.position.y = 0.031;
        key.add(t);
        key.traverse((m) => {
          m.userData.tap = () => {
            fx.sound('tock');
            fx.tween(key.position, 'y', 0.31, 80, true);
            if (i === 1 && io.canListen('walkman')) { io.listen('walkman'); for (const r of reels) fx.tween(r.rotation, 'y', r.rotation.y + 12, 2600); }
          };
        });
      });
      // The volume wheel on the right side, ridged.
      const vol = group(root, 0.455, 0.05, 0.0);
      cyl(vol, 0.07, 0.03, K.black, 0, 0, 0, 'x', 20);
      for (let t = 0; t < 12; t++) box(vol, 0.032, 0.012, 0.006, K.grey, 0, Math.cos(t * 0.52) * 0.07, Math.sin(t * 0.52) * 0.07, { rx: -t * 0.52 });
      vol.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); fx.tween(vol.rotation, 'x', vol.rotation.x + 0.8, 160); }; });
      box(root, 0.5, 0.3, 0.02, K.steel, 0, 0, -0.12); // the belt clip
      // The jack, the cord, the headphones: band, sliders, foam cups.
      cyl(root, 0.02, 0.04, K.chrome, -0.36, 0.32, -0.05, 'y', 10);
      const cord = [[-0.36, 0.34, -0.05], [-0.4, 0.42, -0.12], [-0.46, 0.38, -0.22], [-0.48, 0.26, -0.3], [-0.46, 0.2, -0.35]];
      for (let c = 0; c < cord.length - 1; c++) rod(root, 0.006, K.black, cord[c], cord[c + 1]);
      const band = new THREE.Mesh(geo('hdband', () => new THREE.TorusGeometry(0.42, 0.025, 8, 24, Math.PI)), mat(K.black));
      band.position.set(0, 0.25, -0.35);
      root.add(band);
      const pad = new THREE.Mesh(geo('hdbandpad', () => new THREE.TorusGeometry(0.42, 0.034, 8, 12, Math.PI * 0.4)), mat(K.foam));
      pad.position.set(0, 0.25, -0.35); pad.rotation.z = Math.PI * 0.3;
      root.add(pad);
      for (const x of [-0.42, 0.42]) {
        box(root, 0.02, 0.1, 0.03, K.chrome, x, 0.27, -0.35);
        cyl(root, 0.11, 0.05, '#c04bff', x, 0.2, -0.35, 'x', 18);
        cyl(root, 0.1, 0.04, K.foam, x - Math.sign(x) * 0.04, 0.2, -0.35, 'x', 18);
      }
      return { fit: 1.1, y: 0.1 };
    },
    // The warm-up keyboard: eight white keys with colour dots and a ♪ on the
    // first, black keys between, a little screen, knobs, the pitch and mod
    // wheels, speaker grilles and the sustain pedal on its cable.
    warmkeys(root, s, fx) {
      box(root, 2.1, 0.14, 0.82, '#1d1d22', 0, 0, -0.04);
      box(root, 2.06, 0.13, 0.26, K.panel, 0, 0.1, -0.3);
      for (const sx of [-1, 1]) { // the speaker grilles
        box(root, 0.3, 0.005, 0.18, K.black, sx * 0.82, 0.168, -0.3);
        for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) cyl(root, 0.006, 0.004, K.grey, sx * 0.82 - 0.12 + c * 0.034, 0.171, -0.36 + r * 0.04, 'y', 6);
      }
      box(root, 0.36, 0.006, 0.12, K.screen, 0.1, 0.168, -0.32);
      sign(fx, root, 0.32, 0.09, (g, W, H) => { g.fillStyle = '#0e2a22'; g.fillRect(0, 0, W, H); g.fillStyle = '#5dffa8'; g.font = `${H * 0.5}px monospace`; g.textBaseline = 'middle'; g.fillText('01 E.PIANO', 6, H / 2 + 1); }, 0.1, 0.172, -0.32, { rx: -Math.PI / 2 });
      for (let i = 0; i < 4; i++) { cyl(root, 0.03, 0.03, K.black, -0.5 + i * 0.1, 0.18, -0.3, 'y', 12); box(root, 0.005, 0.006, 0.02, K.white, -0.5 + i * 0.1, 0.198, -0.31); }
      for (let i = 0; i < 3; i++) box(root, 0.05, 0.02, 0.03, i === 0 ? K.red : K.grey, 0.4 + i * 0.07, 0.175, -0.32);
      // Pitch and mod wheels at the left end, set into their well.
      box(root, 0.16, 0.02, 0.3, K.black, -0.96, 0.075, 0.08);
      for (const wx of [-1.0, -0.92]) {
        const w = group(root, wx, 0.08, 0.08);
        cyl(w, 0.07, 0.03, K.grey, 0, 0, 0, 'x', 18);
        w.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); fx.tween(w.rotation, 'x', -0.5, 160, true); }; });
      }
      const first = io.first?.();
      for (let i = 0; i < 8; i++) {
        const key = group(root, -0.71 + i * 0.205, 0.08, 0.1);
        box(key, 0.19, 0.07, 0.56, K.white, 0, 0, 0);
        box(key, 0.19, 0.06, 0.01, '#d9d3c4', 0, -0.005, 0.28);
        cyl(key, 0.03, 0.01, io.keyColor[i], 0, 0.04, 0.03, 'y', 12);
        const n = tile(fx, String(i + 1), 0.13, null, 52);
        n.rotation.x = -Math.PI / 2; n.position.set(0, 0.037, 0.17);
        key.add(n);
        if (first === i + 1) { const st = tile(fx, '♪', 0.09, null, 50); st.rotation.x = -Math.PI / 2; st.position.set(0, 0.037, -0.1); key.add(st); }
        key.traverse((m) => { m.userData.tap = () => { io.note(i + 1); fx.tween(key.rotation, 'x', 0.08, 90, true); io.key?.(i + 1); }; });
      }
      // The black keys between C D E · F G A B C (they make no note here).
      for (const after of [0, 1, 3, 4, 5]) {
        const b = group(root, -0.71 + after * 0.205 + 0.1025, 0.135, -0.07);
        box(b, 0.1, 0.045, 0.26, K.black, 0, 0, 0);
        b.traverse((m) => { m.userData.tap = () => { fx.sound('bump'); fx.tween(b.rotation, 'x', 0.06, 80, true); }; });
      }
      // The sustain pedal on its cable at the back.
      rod(root, 0.008, K.black, [0.9, 0.06, -0.44], [1.15, -0.12, -0.6]);
      box(root, 0.16, 0.03, 0.26, K.black, 1.2, -0.14, -0.7);
      box(root, 0.12, 0.02, 0.18, K.grey, 1.2, -0.115, -0.68, { rx: -0.12 });
      return { fit: 1.4, y: 0 };
    },
    // The guitar amp: tolex with cream piping and metal corners, a strap
    // handle, the grille cloth behind the gold panel, input jacks, the power
    // switch and lamp, and four knobs with coloured caps that turn a step a
    // tap (10 goes round to 0).
    amp(root, s, fx) {
      box(root, 1.6, 1.0, 0.6, K.tolex, 0, 0, 0);
      for (const [px, py] of [[0, 0.5], [0, -0.5]]) box(root, 1.6, 0.012, 0.61, K.piping, px, py, 0);
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) { // the corners
        box(root, 0.09, 0.09, 0.09, K.chrome, sx * 0.77, sy * 0.47, 0.27);
        box(root, 0.09, 0.09, 0.09, K.chrome, sx * 0.77, sy * 0.47, -0.27);
      }
      for (const sx of [-0.6, 0.6]) box(root, 0.12, 0.04, 0.3, K.rubber, sx, -0.52, 0); // feet
      // The strap handle on top, with its two brackets.
      for (const sx of [-0.18, 0.18]) box(root, 0.07, 0.03, 0.08, K.chrome, sx, 0.515, 0);
      const handle = group(root, 0, 0.53, 0);
      box(handle, 0.4, 0.025, 0.06, K.rubber, 0, 0.03, 0);
      handle.traverse((m) => { m.userData.tap = () => { fx.sound('bump'); fx.tween(handle.rotation, 'x', -0.6, 140, true); }; });
      // The grille: cloth with its weave, behind a piping frame.
      box(root, 1.44, 0.66, 0.02, K.piping, 0, -0.14, 0.3);
      box(root, 1.4, 0.62, 0.02, K.cloth, 0, -0.14, 0.305);
      for (let i = 0; i < 16; i++) box(root, 1.38, 0.006, 0.006, '#3d3a33', 0, -0.43 + i * 0.039, 0.317);
      for (let i = 0; i < 30; i++) box(root, 0.004, 0.6, 0.006, '#25221d', -0.68 + i * 0.047, -0.14, 0.318);
      box(root, 1.5, 0.2, 0.02, K.gold, 0, 0.36, 0.305);
      const logo = tile(fx, 'dB', 0.14, K.gold, 34);
      logo.position.set(-0.6, -0.36, 0.32);
      root.add(logo);
      // The input jacks at the left of the panel.
      for (const jx of [-0.7, -0.62]) { cyl(root, 0.026, 0.02, K.chrome, jx, 0.36, 0.32, 'z', 12); cyl(root, 0.012, 0.022, K.black, jx, 0.36, 0.322, 'z', 10); }
      // The power switch and its lamp.
      const sw = group(root, 0.58, 0.36, 0.32);
      box(sw, 0.03, 0.06, 0.02, K.black, 0, 0, 0);
      box(sw, 0.012, 0.05, 0.012, K.chrome, 0, 0.02, 0.02, { rx: 0.4 });
      sw.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); fx.tween(sw.rotation, 'x', -0.6, 120, true); }; });
      cyl(root, 0.03, 0.02, s.open ? '#ff3b3b' : '#4a1414', 0.67, 0.36, 0.32, 'z', 12).material = s.open ? glow('#ff3b3b') : mat('#4a1414');
      live.knobs3d = io.knobColors.map((color, i) => {
        const k = group(root, -0.42 + i * 0.26, 0.36, 0.32);
        for (let t = 0; t <= 10; t++) { const a = 2.35 - t * 0.47; box(root, 0.006, 0.016, 0.002, '#1a1a1a', -0.42 + i * 0.26 + Math.sin(-a) * 0.085, 0.36 + Math.cos(a) * 0.085, 0.317, { rz: a }); }
        cyl(k, 0.07, 0.06, K.black, 0, 0, 0, 'z', 18);
        cyl(k, 0.055, 0.02, color, 0, 0, 0.04, 'z', 18);
        box(k, 0.012, 0.05, 0.012, K.white, 0, 0.03, 0.05);
        const set = (v) => { k.rotation.z = 2.35 - v * 0.47; };
        set(io.knobs[i]);
        k.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); io.knob(i, (io.knobs[i] + 1) % 11); }; });
        return set;
      });
      return { fit: 1.3, y: 0.05 };
    },
    // The mixing desk: six channel strips (gain, EQ and mute on each, a
    // scale beside each fader slot), the master meters, inputs at the back;
    // each fader pushed up or down by a tap.
    mixer(root, s, fx) {
      box(root, 1.9, 0.1, 1.1, K.panel, 0, 0, 0, { rx: -0.12 });
      box(root, 1.9, 0.24, 0.12, K.panel, 0, 0.08, -0.56); // the raised back with its inputs
      for (let i = 0; i < 6; i++) {
        const x = -0.78 + i * 0.27;
        cyl(root, 0.03, 0.02, K.chrome, x, 0.1, -0.625, 'z', 12); // an XLR socket
        cyl(root, 0.018, 0.022, K.black, x, 0.1, -0.627, 'z', 10);
      }
      const top = group(root, 0, 0.06, 0);
      top.rotation.x = -0.12;
      live.faders3d = io.faders.map((up, i) => {
        const x = -0.78 + i * 0.27;
        box(top, 0.24, 0.002, 1.02, i % 2 ? '#2a2a32' : '#26262d', x, -0.001, 0); // the strip
        box(top, 0.02, 0.005, 0.5, '#0a0a0c', x, 0, 0.18);
        for (let t = 0; t < 9; t++) box(top, t % 4 ? 0.025 : 0.04, 0.003, 0.004, K.chrome, x + 0.06, 0.001, -0.06 + t * 0.06);
        for (let r = 0; r < 3; r++) { cyl(top, 0.03, 0.03, ['#e5484d', '#ffd23f', K.chrome][r], x, 0.02, -0.46 + r * 0.1, 'y', 10); box(top, 0.004, 0.006, 0.02, K.black, x, 0.036, -0.47 + r * 0.1); }
        const mute = group(top, x, 0.012, -0.13);
        box(mute, 0.1, 0.02, 0.05, '#5a2224', 0, 0, 0);
        mute.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); fx.tween(mute.position, 'y', 0.004, 80, true); }; });
        const n = tile(fx, String(i + 1), 0.08, null, 46, '#ddd');
        n.rotation.x = -Math.PI / 2; n.position.set(x, 0.006, 0.48);
        top.add(n);
        const cap = group(top, x, 0.03, 0.38);
        box(cap, 0.1, 0.05, 0.06, K.chrome, 0, 0, 0);
        box(cap, 0.1, 0.006, 0.01, K.black, 0, 0.026, 0);
        box(cap, 0.012, 0.03, 0.012, K.grey, 0, -0.03, 0); // its stem
        const set = (u) => { cap.position.z = u ? -0.02 : 0.38; };
        set(up);
        cap.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); io.fader(i); }; });
        return set;
      });
      // The master meters on the right: two LED ladders.
      for (const mx of [0.82, 0.88]) for (let l = 0; l < 10; l++) box(top, 0.04, 0.008, 0.03, l > 7 ? '#ff3b3b' : l > 5 ? '#ffd23f' : '#3fd07a', mx, 0.006, 0.35 - l * 0.06, l < 5 ? { glow: true } : {});
      if (s.open) { const d = box(root, 0.3, 0.12, 0.02, '#0f2a18', 0.6, 0.08, -0.5, { glow: true }); void d; }
      return { fit: 1.3, y: 0 };
    },
    // The light console: a screen and gooseneck lamp at the back, a row of
    // channel faders, a wheel, and six big picture buttons (one cue for each
    // song), lit once pressed.
    console(root, s, fx) {
      box(root, 1.6, 0.16, 0.8, K.panel, 0, 0, 0);
      box(root, 1.62, 0.04, 0.82, K.grey, 0, -0.09, 0);
      box(root, 1.5, 0.3, 0.04, K.black, 0, 0.2, -0.38, { rx: 0.2 });
      box(root, 0.9, 0.22, 0.01, K.screen, -0.2, 0.21, -0.355, { rx: 0.2 }).material = glow('#0d3a2a');
      sign(fx, root, 0.86, 0.2, (g, W, H) => { g.fillStyle = '#0d3a2a'; g.fillRect(0, 0, W, H); g.fillStyle = '#5dffa8'; g.font = `${H * 0.16}px monospace`; ['CUE LIST   SET 3', ' 1 ...  2 ...  3 ...', ' GO ▶  FADE 2.0s'].forEach((l, i) => g.fillText(l, 6, H * (0.28 + i * 0.28))); }, -0.2, 0.21, -0.348, { rx: 0.2 });
      // The gooseneck lamp: a bendy neck and a little hood with a warm light.
      const neck = [[0.6, 0.36, -0.38], [0.6, 0.48, -0.34], [0.56, 0.56, -0.24], [0.48, 0.58, -0.14]];
      for (let c = 0; c < neck.length - 1; c++) rod(root, 0.012, K.black, neck[c], neck[c + 1]);
      cyl(root, 0.05, 0.06, K.black, 0.46, 0.56, -0.12, 'y', 12, 0.03);
      cyl(root, 0.04, 0.005, K.amber, 0.46, 0.528, -0.12, 'y', 12).material = glow(K.amber);
      // The channel faders (the sticks), each with its cap.
      for (let i = 0; i < 12; i++) {
        const x = -0.66 + i * 0.12;
        box(root, 0.012, 0.004, 0.16, K.black, x, 0.081, -0.22);
        const f = group(root, x, 0.1, -0.22 + ((i * 37) % 11) * 0.012 - 0.06);
        box(f, 0.04, 0.03, 0.025, i % 4 === 3 ? K.red : K.steel, 0, 0, 0);
        f.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); fx.tween(f.position, 'z', f.position.z > -0.22 ? -0.29 : -0.15, 120); }; });
      }
      const icons = io.icons();
      live.cues3d = icons.map((ic, i) => {
        const b = group(root, -0.55 + (i % 3) * 0.45, 0.09, 0.02 + Math.floor(i / 3) * 0.26);
        box(b, 0.38, 0.03, 0.24, K.black, 0, -0.015, 0); // the button's well
        const base = box(b, 0.34, 0.05, 0.2, K.grey, 0, 0, 0);
        const t = tile(fx, ic, 0.18, null, 56);
        t.rotation.x = -Math.PI / 2; t.position.y = 0.027;
        b.add(t);
        const set = (on) => { base.material = on ? glow(K.yellow) : mat(K.grey); };
        set(io.used().includes(i));
        b.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); fx.tween(b.position, 'y', 0.07, 80, true); io.cue(i); }; });
        return set;
      });
      // The wheel and the big GO button at the right.
      const wheel = group(root, 0.72, 0.1, 0.12);
      cyl(wheel, 0.06, 0.04, K.black, 0, 0, 0, 'x', 18);
      wheel.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); fx.tween(wheel.rotation, 'x', wheel.rotation.x + 1, 160); }; });
      cyl(root, 0.05, 0.03, '#3fd07a', 0.72, 0.095, 0.3, 'y', 16);
      return { fit: 1.3, y: 0 };
    },
    // The drum kit: kick (with its pedal and spurs), snare on its stand,
    // hi-hat on its stand and pedal, rack tom on its mount, crash on a boom
    // stand, the throne behind; kick, snare, hi-hat, tom and crash struck by
    // a tap.
    drums(root, s, fx) {
      const floor = -0.56;
      box(root, 2.2, 0.06, 1.6, '#3a2f2a', 0, floor - 0.03, 0); // the drum rug
      box(root, 2.0, 0.004, 1.4, '#4a3d34', 0, floor + 0.001, 0);
      const pads = [];
      const kick = group(root, 0, -0.22, 0.05);
      drumShell(kick, 0.34, 0.32, 'z');
      const logo = tile(fx, 'NR', 0.2, null, 30);
      logo.position.z = 0.172;
      kick.add(logo);
      pads.push(kick);
      // The kick's spurs and pedal (out of the way of its head).
      for (const sx of [-1, 1]) rod(root, 0.01, K.chrome, [sx * 0.3, -0.3, 0.12], [sx * 0.42, floor, 0.2]);
      box(root, 0.12, 0.02, 0.28, K.steel, 0, floor + 0.02, 0.38, { rx: -0.25 });
      rod(root, 0.008, K.chrome, [0, floor + 0.04, 0.26], [0, -0.3, 0.24]);
      ball(root, 0.03, K.cream, 0, -0.28, 0.23);
      const drum = (x, y, z, r, h) => { const g = group(root, x, y, z); drumShell(g, r, h); return g; };
      // The snare: its stand's basket, its strainer.
      const snare = drum(-0.42, 0.02, 0.32, 0.16, 0.12);
      box(snare, 0.04, 0.05, 0.02, K.chrome, 0.17, 0, 0, { ry: Math.PI / 2 });
      pads.push(snare);
      rod(root, 0.01, K.chrome, [-0.42, -0.05, 0.32], [-0.42, -0.3, 0.32]);
      tripod(root, -0.42, -0.3, 0.32, floor, 0.18);
      cyl(snare, 0.007, 0.4, K.wood, 0.02, 0.075, 0.05, 'x', 6).rotation.y = 0.4; // a stick left on it
      // The hi-hat: two cymbals, the rod down to its stand and pedal.
      const hat = group(root, -0.76, 0.22, 0.1);
      cyl(hat, 0.17, 0.012, K.cymbal, 0, 0, 0, 'y', 22, 0.17); cyl(hat, 0.02, 0.02, K.cymbalDark, 0, 0.01, 0, 'y', 10);
      cyl(hat, 0.17, 0.012, K.cymbalDark, 0, -0.03, 0, 'y', 22);
      ring(hat, 0.12, 0.002, K.cymbalDark, 0, 0.007, 0, { rx: Math.PI / 2 });
      pads.push(hat);
      rod(root, 0.009, K.chrome, [-0.76, 0.24, 0.1], [-0.76, -0.25, 0.1]);
      cyl(root, 0.016, 0.5, K.chrome, -0.76, -0.25, 0.1, 'y', 8);
      tripod(root, -0.76, -0.25, 0.1, floor, 0.2);
      box(root, 0.09, 0.015, 0.22, K.steel, -0.76, floor + 0.03, 0.3, { rx: -0.2 });
      // The rack tom on its mount off the kick.
      const tom = drum(0.22, 0.2, -0.05, 0.14, 0.14);
      tom.rotation.x = 0.25;
      pads.push(tom);
      rod(root, 0.012, K.chrome, [0.12, 0.09, -0.05], [0.05, 0.12, 0.02]);
      // The crash on its boom stand.
      const crash = group(root, 0.68, 0.55, -0.1);
      cyl(crash, 0.24, 0.01, K.cymbal, 0, 0, 0, 'y', 24, 0.24); cyl(crash, 0.03, 0.03, K.cymbalDark, 0, 0.012, 0, 'y', 10);
      ring(crash, 0.18, 0.002, K.cymbalDark, 0, 0.006, 0, { rx: Math.PI / 2 }); ring(crash, 0.1, 0.002, K.cymbalDark, 0, 0.006, 0, { rx: Math.PI / 2 });
      crash.rotation.z = -0.2;
      pads.push(crash);
      rod(root, 0.009, K.chrome, [0.68, 0.53, -0.1], [0.82, 0.3, -0.2]);
      rod(root, 0.012, K.chrome, [0.82, 0.3, -0.2], [0.82, -0.2, -0.2]);
      tripod(root, 0.82, -0.2, -0.2, floor, 0.22);
      // The throne behind, and a stick bag hanging on the floor tom side.
      cyl(root, 0.15, 0.08, K.black, -0.2, -0.12, -0.5, 'y', 18);
      rod(root, 0.014, K.chrome, [-0.2, -0.16, -0.5], [-0.2, -0.36, -0.5]);
      tripod(root, -0.2, -0.36, -0.5, floor, 0.2);
      pads.forEach((p, i) => p.traverse((m) => { m.userData.tap = () => { io.drum(i); const y = p.position.y; fx.tween(p.position, 'y', y - 0.025, 60, true); io.hit?.(i); }; }));
      return { fit: 1.5, y: 0 };
    },
    // The front lights' switch board: four PAR cans on their bar with yokes
    // and barn doors, a cable to the steel box below, each lamp with red,
    // green and blue rocker switches marked R G B; the lamp shows the colour
    // they make.
    lightboard(root, s, fx) {
      box(root, 1.5, 0.9, 0.12, K.grey, 0, -0.05, 0);
      box(root, 1.44, 0.84, 0.01, K.panel, 0, -0.05, 0.061);
      for (const [sx, sy] of [[-0.7, 0.36], [0.7, 0.36], [-0.7, -0.46], [0.7, -0.46]]) screw(root, sx, sy, 0.068);
      box(root, 1.6, 0.04, 0.04, K.black, 0, 0.58, 0.05); // the bar the cans hang on
      live.lamps3d = io.lights.map((m0, i) => {
        const x = -0.54 + i * 0.36;
        // The can: a yoke, its body, the lens that lights.
        box(root, 0.02, 0.14, 0.02, K.black, x - 0.09, 0.48, 0.1); box(root, 0.02, 0.14, 0.02, K.black, x + 0.09, 0.48, 0.1);
        box(root, 0.2, 0.02, 0.02, K.black, x, 0.56, 0.1);
        cyl(root, 0.085, 0.16, K.black, x, 0.44, 0.1, 'z', 16);
        ring(root, 0.085, 0.008, K.grey, x, 0.44, 0.18, {});
        const bulb = new THREE.Mesh(geo('hdlens', () => new THREE.CircleGeometry(0.075, 18)), glow(io.mix[m0] || '#1b1b22'));
        bulb.position.set(x, 0.44, 0.181);
        root.add(bulb);
        box(root, 0.16, 0.005, 0.06, K.black, x, 0.53, 0.2, { rx: -0.6 }); // a barn door
        rod(root, 0.006, K.black, [x, 0.36, 0.06], [x, 0.31, 0.06]);
        sign(fx, root, 0.24, 0.05, (g, W, H) => { g.fillStyle = '#f4eedd'; g.fillRect(0, 0, W, H); g.fillStyle = '#222'; g.font = `bold ${H * 0.65}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('FRONT ' + (i + 1), W / 2, H / 2 + 1); }, x, 0.24, 0.068);
        const sw = [['R', 4, '#e5484d'], ['G', 2, '#3fd07a'], ['B', 1, '#3b6cff']].map(([letter, bit, color], r) => {
          const g = group(root, x, 0.06 - r * 0.17, 0.07);
          box(g, 0.14, 0.12, 0.04, '#0a0a0c', 0, 0, 0);
          const rock = box(g, 0.1, 0.09, 0.04, color, 0, 0, 0.03);
          const lab = tile(fx, letter, 0.05, null, 44, '#eee');
          lab.position.set(-0.1, 0, 0.022);
          g.add(lab);
          const set = (on) => { rock.rotation.x = on ? -0.35 : 0.35; rock.material = on ? glow(color) : mat(color); };
          g.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); io.light(i, bit); }; });
          return [bit, set];
        });
        const show = (m) => { bulb.material = glow(io.mix[m] || '#1b1b22'); for (const [bit, set] of sw) set(!!(m & bit)); };
        show(m0);
        return show;
      });
      return { fit: 1.2, y: 0.05 };
    },
  };
}
