// The Hongdae room's close-ups (Yozi 2026-12-11: "the new rooms' detail is a
// little lower"): the things its puzzles are on, drawn alone and large at the
// top of their panel like the first room's, and played there by hand: keys
// and drum pads struck, knobs turned, faders pushed up, light switches
// flipped, the locker and the stage door set on their own number wheels.
// What is struck here is what the panel below holds (the same draft): the
// server still judges, from the panel's button.
// A model is (root, s, fx) → { fit, y } (game/escape-closeup.js).
import * as THREE from 'three';
import { mat, geo, box, cyl, group, wheels } from './escape-closeup.js';
const K = {
  black: '#16161a', panel: '#24242b', grey: '#55565e', chrome: '#d5d9de', steel: '#9aa0a6', cream: '#f4eedd', white: '#fbfaf6',
  pink: '#ff2e8a', cyan: '#2fd6e0', yellow: '#ffd23f', red: '#c0392b', wood: '#6b4a30', locker: '#3a4a6a', lockerDark: '#2a3650',
  tolex: '#1e1d22', grill: '#3a3a40', gold: '#d8b448', shell: '#8a1f2a', skin: '#efe6d2',
};

// A flat square with an emoji or a word on it (the console's song pictures, stickers).
function tile(fx, text, size = 0.12, bg = null, font = 54) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, 64, 64); }
  g.font = `${font}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#111';
  g.fillText(text, 32, 36);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshBasicMaterial({ map: tex, transparent: !bg });
  fx.trash.push(tex, m);
  return new THREE.Mesh(geo('tile' + size, () => new THREE.PlaneGeometry(size, size)), m);
}
const glow = (color) => mat(color, true);

// io: what the panel holds and plays — { note(n), drum(i), knobs, knob(i,
// v), faders, fader(i), icons(), cue(icon), used(), lights, light(i, bit),
// mix: [8 colours], keyColor: [8], listen(item), canListen(item) }; it
// fills io.live with what a model shows, so the panel's own buttons move it too.
export function hongdaeModels(io) {
  const live = io.live;
  return {
    // The band's lockers: three tall doors, the middle one with a raccoon
    // sticker and a lock of number wheels.
    lockers(root, s, fx) {
      for (let i = -1; i <= 1; i++) {
        const body = group(root, i * 0.62, 0, 0);
        box(body, 0.6, 1.9, 0.5, K.lockerDark, 0, 0, -0.25);
        const door = group(body, -0.29, 0, 0.01);
        box(door, 0.58, 1.86, 0.03, K.locker, 0.29, 0, 0);
        for (let v = 0; v < 4; v++) box(door, 0.34, 0.02, 0.01, K.lockerDark, 0.29, 0.75 - v * 0.05, 0.02);
        box(door, 0.04, 0.16, 0.04, K.chrome, 0.52, 0, 0.03);
        if (i === 0) {
          const st = tile(fx, '🦝', 0.18, null, 56);
          st.position.set(0.29, 0.4, 0.02);
          door.add(st);
          wheels(door, 4, 0.29, -0.15, 0.02, s, fx);
          if (s.open) {
            door.rotation.y = -1.7;
            box(body, 0.2, 0.12, 0.3, K.panel, -0.05, -0.2, -0.25); // the walkman
            cyl(body, 0.012, 0.42, K.wood, 0.12, -0.25, -0.2, 'x', 8); // the sticks
            cyl(body, 0.012, 0.42, K.wood, 0.12, -0.22, -0.26, 'x', 8);
          }
          door.traverse((m) => { if (!m.userData.wheel) m.userData.tap = () => { fx.sound(s.open ? 'pop' : 'bump'); if (!s.open) fx.tween(door.rotation, 'y', -0.05, 70, true); }; });
        } else door.traverse((m) => { m.userData.tap = () => { fx.sound('bump'); fx.tween(door.rotation, 'y', -0.04, 70, true); }; });
      }
      return { fit: 1.5, y: 0 };
    },
    // The stage door: a black door, STAGE over it, its four-digit lock.
    stagedoor(root, s, fx) {
      box(root, 1.5, 2.3, 0.1, K.black, 0, 0, -0.1);
      const door = group(root, -0.6, 0, 0);
      box(door, 1.2, 2.1, 0.05, K.panel, 0.6, -0.05, 0);
      box(door, 0.5, 0.06, 0.04, K.chrome, 0.75, 0, 0.05);
      const sign = tile(fx, 'STAGE', 0.36, '#0f0e13', 18);
      sign.material.color?.set?.('#ffffff');
      sign.position.set(0.6, 0.85, 0.03);
      door.add(sign);
      wheels(door, 4, 1.0, 0.2, 0.03, s, fx);
      box(root, 0.1, 0.1, 0.05, s.open ? '#3fd07a' : '#7a2e2e', 0.7, 1.22, -0.04, { glow: true });
      if (s.open) door.rotation.y = -1.6;
      door.traverse((m) => { if (!m.userData.wheel) m.userData.tap = () => { fx.sound(s.open ? 'pop' : 'bump'); if (!s.open) fx.tween(door.position, 'z', 0.02, 70, true); }; });
      return { fit: 1.9, y: 0 };
    },
    // The walkman: its cassette behind a window, the PLAY key, headphones.
    walkman(root, s, fx) {
      box(root, 0.9, 0.6, 0.22, '#3d6fa8', 0, 0, 0);
      box(root, 0.6, 0.32, 0.02, '#0f1418', 0, 0.06, 0.115);
      const tape = group(root, 0, 0.06, 0.12);
      box(tape, 0.5, 0.24, 0.01, K.cream, 0, 0, 0);
      const reels = [-0.12, 0.12].map((x) => { const r = cyl(tape, 0.05, 0.012, K.black, x, 0, 0.008, 'z', 12); return r; });
      const label = tile(fx, '♪', 0.1, K.cream, 40);
      label.position.set(0, 0.08, 0.008);
      tape.add(label);
      const keys = ['⏮', '▶', '⏭', '⏹'];
      keys.forEach((k, i) => {
        const key = group(root, -0.27 + i * 0.18, 0.33, 0.02);
        box(key, 0.14, 0.06, 0.16, i === 1 ? K.yellow : K.steel, 0, 0, 0);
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
      const band = new THREE.Mesh(geo('hdband', () => new THREE.TorusGeometry(0.42, 0.025, 8, 24, Math.PI)), mat(K.black));
      band.position.set(0, 0.25, -0.35);
      root.add(band);
      for (const x of [-0.42, 0.42]) cyl(root, 0.11, 0.06, '#c04bff', x, 0.2, -0.35, 'x', 16);
      return { fit: 1.1, y: 0.1 };
    },
    // The warm-up keyboard: eight keys with colour dots and a ♪ on the first.
    warmkeys(root, s, fx) {
      box(root, 1.9, 0.14, 0.7, K.black, 0, 0, 0);
      box(root, 1.86, 0.12, 0.18, K.panel, 0, 0.1, -0.24);
      for (let i = 0; i < 4; i++) cyl(root, 0.03, 0.03, K.chrome, -0.6 + i * 0.12, 0.17, -0.24, 'y', 10);
      const first = io.first?.();
      for (let i = 0; i < 8; i++) {
        const key = group(root, -0.79 + i * 0.226, 0.08, 0.08);
        box(key, 0.21, 0.07, 0.5, K.white, 0, 0, 0);
        cyl(key, 0.03, 0.01, io.keyColor[i], 0, 0.04, -0.18, 'y', 12);
        const n = tile(fx, String(i + 1), 0.15, null, 52);
        n.rotation.x = -Math.PI / 2; n.position.set(0, 0.037, 0.12);
        key.add(n);
        if (first === i + 1) { const st = tile(fx, '♪', 0.09, null, 50); st.rotation.x = -Math.PI / 2; st.position.set(0, 0.037, -0.05); key.add(st); }
        key.traverse((m) => { m.userData.tap = () => { io.note(i + 1); fx.tween(key.rotation, 'x', 0.08, 90, true); io.key?.(i + 1); }; });
      }
      return { fit: 1.4, y: 0 };
    },
    // The guitar amp: tolex, grille, and four knobs with coloured caps that
    // turn a step a tap (10 goes round to 0).
    amp(root, s, fx) {
      box(root, 1.6, 1.0, 0.6, K.tolex, 0, 0, 0);
      box(root, 1.4, 0.62, 0.02, K.grill, 0, -0.14, 0.305);
      for (let i = 0; i < 9; i++) box(root, 1.38, 0.008, 0.01, '#4a4a52', 0, -0.4 + i * 0.065, 0.318);
      box(root, 1.5, 0.2, 0.02, K.gold, 0, 0.36, 0.305);
      const logo = tile(fx, 'dB', 0.14, K.gold, 34);
      logo.position.set(-0.6, -0.36, 0.32);
      root.add(logo);
      const led = box(root, 0.05, 0.05, 0.02, s.open ? '#ff3b3b' : '#3a1414', 0.66, 0.36, 0.32, { glow: true });
      void led;
      live.knobs3d = io.knobColors.map((color, i) => {
        const k = group(root, -0.5 + i * 0.3, 0.36, 0.32);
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
    // The mixing desk: six channel strips, each fader pushed up or down by a tap.
    mixer(root, s, fx) {
      box(root, 1.8, 0.1, 1.0, K.panel, 0, 0, 0, { rx: -0.12 });
      const top = group(root, 0, 0.06, 0);
      top.rotation.x = -0.12;
      live.faders3d = io.faders.map((up, i) => {
        const x = -0.72 + i * 0.29;
        box(top, 0.02, 0.005, 0.5, '#0a0a0c', x, 0, 0.18);
        for (let r = 0; r < 3; r++) cyl(top, 0.03, 0.03, ['#e5484d', '#ffd23f', K.chrome][r], x, 0.02, -0.38 + r * 0.1, 'y', 10);
        const n = tile(fx, String(i + 1), 0.08, null, 46);
        n.rotation.x = -Math.PI / 2; n.position.set(x, 0.006, 0.47);
        top.add(n);
        const cap = group(top, x, 0.03, 0.38);
        box(cap, 0.1, 0.05, 0.06, K.chrome, 0, 0, 0);
        box(cap, 0.1, 0.006, 0.01, K.black, 0, 0.026, 0);
        const set = (u) => { cap.position.z = u ? -0.02 : 0.38; };
        set(up);
        cap.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); io.fader(i); }; });
        return set;
      });
      if (s.open) { const d = box(root, 0.3, 0.12, 0.02, '#0f2a18', 0.6, 0.08, -0.5, { glow: true }); void d; }
      return { fit: 1.3, y: 0 };
    },
    // The light console: six big picture buttons (one cue for each song), lit once pressed.
    console(root, s, fx) {
      box(root, 1.6, 0.16, 0.8, K.panel, 0, 0, 0);
      box(root, 1.5, 0.3, 0.04, K.black, 0, 0.2, -0.38, { rx: 0.2 });
      for (let i = 0; i < 12; i++) cyl(root, 0.012, 0.18, K.steel, -0.66 + i * 0.12, 0.12, -0.2, 'y', 6);
      const icons = io.icons();
      live.cues3d = icons.map((ic, i) => {
        const b = group(root, -0.55 + (i % 3) * 0.55, 0.09, 0.0 + Math.floor(i / 3) * 0.28);
        const base = box(b, 0.36, 0.05, 0.22, K.grey, 0, 0, 0);
        const t = tile(fx, ic, 0.21, null, 56);
        t.rotation.x = -Math.PI / 2; t.position.y = 0.027;
        b.add(t);
        const set = (on) => { base.material = mat(on ? K.yellow : K.grey); };
        set(io.used().includes(i));
        b.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); fx.tween(b.position, 'y', 0.07, 80, true); io.cue(i); }; });
        return set;
      });
      return { fit: 1.3, y: 0 };
    },
    // The drum kit: kick, snare, hi-hat, tom and crash, each struck by a tap.
    drums(root, s, fx) {
      box(root, 2.0, 0.12, 1.4, '#1c1a1a', 0, -0.62, 0);
      const pads = [];
      const kick = group(root, 0, -0.22, 0.05);
      cyl(kick, 0.34, 0.32, K.shell, 0, 0, 0, 'z', 20);
      cyl(kick, 0.31, 0.01, K.skin, 0, 0, 0.165, 'z', 20);
      const logo = tile(fx, 'NR', 0.2, null, 30);
      logo.position.z = 0.172;
      kick.add(logo);
      pads.push(kick);
      const drum = (x, y, z, r, h) => { const g = group(root, x, y, z); cyl(g, r, h, K.shell, 0, 0, 0, 'y', 18); cyl(g, r * 0.94, 0.01, K.skin, 0, h / 2 + 0.005, 0, 'y', 18); cyl(g, 0.012, 0.5, K.chrome, 0, -0.3, 0, 'y', 6); return g; };
      pads.push(drum(-0.42, 0.02, 0.32, 0.16, 0.12)); // snare
      const hat = group(root, -0.72, 0.22, 0.12);
      cyl(hat, 0.17, 0.012, K.gold, 0, 0, 0, 'y', 18); cyl(hat, 0.17, 0.012, K.gold, 0, -0.03, 0, 'y', 18); cyl(hat, 0.012, 0.8, K.chrome, 0, -0.42, 0, 'y', 6);
      pads.push(hat);
      pads.push(drum(0.22, 0.2, -0.05, 0.14, 0.14)); // tom
      const crash = group(root, 0.68, 0.55, -0.1);
      cyl(crash, 0.24, 0.01, K.gold, 0, 0, 0, 'y', 20); cyl(crash, 0.012, 1.1, K.chrome, 0, -0.56, 0, 'y', 6);
      crash.rotation.z = -0.2;
      pads.push(crash);
      pads.forEach((p, i) => p.traverse((m) => { m.userData.tap = () => { io.drum(i); const y = p.position.y; fx.tween(p.position, 'y', y - 0.025, 60, true); io.hit?.(i); }; }));
      return { fit: 1.5, y: 0 };
    },
    // The front lights' switch board: four lamps, each with red, green and
    // blue rocker switches; the lamp on top shows the colour they make.
    lightboard(root, s, fx) {
      box(root, 1.5, 0.9, 0.12, K.panel, 0, 0, 0);
      live.lamps3d = io.lights.map((m0, i) => {
        const x = -0.54 + i * 0.36;
        const bulb = new THREE.Mesh(geo('hdbulb', () => new THREE.SphereGeometry(0.08, 14, 10)), glow(io.mix[m0] || '#1b1b22'));
        bulb.position.set(x, 0.3, 0.1);
        root.add(bulb);
        const sw = [['R', 4, '#e5484d'], ['G', 2, '#3fd07a'], ['B', 1, '#3b6cff']].map(([, bit, color], r) => {
          const g = group(root, x, 0.06 - r * 0.17, 0.07);
          box(g, 0.14, 0.12, 0.04, '#0a0a0c', 0, 0, 0);
          const rock = box(g, 0.1, 0.09, 0.04, color, 0, 0, 0.03);
          const set = (on) => { rock.rotation.x = on ? -0.35 : 0.35; rock.material = on ? glow(color) : mat(color); };
          g.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); io.light(i, bit); }; });
          return [bit, set];
        });
        const show = (m) => { bulb.material = glow(io.mix[m] || '#1b1b22'); for (const [bit, set] of sw) set(!!(m & bit)); };
        show(m0);
        return show;
      });
      return { fit: 1.2, y: 0 };
    },
  };
}
