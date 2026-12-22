// The Hongdae escape room's puzzle things, drawn as the things they are
// (Yozi 2026-12-11: "the props' detail is poor ... check the others too,
// keep the detail alive"): each looks like its close-up (game/escape-hongdae-
// models.js) — the same colours, the same parts — and faces the way a real
// one would stand in a real club: the amp, the lockers, the records and the
// light switches with their backs to the wall, the keyboards and desks facing
// whoever plays them, the floor monitors' slopes looking up at the band.
// Visual only: the puzzles, answers and prop points are core/escape-hongdae.js's.
// Everything goes into the room's colour batch (a few draw calls in all);
// only the pictures (posters, sleeves, stickers, the plot) are textured planes.
import * as THREE from 'three';

const K = {
  black: '#16161a', panel: '#24242b', grey: '#55565e', chrome: '#d5d9de', steel: '#9aa0a6', cream: '#f4eedd', white: '#fbfaf6',
  locker: '#3a4a6a', lockerDark: '#2a3650', tolex: '#1e1d22', grill: '#3a3a40', gold: '#d8b448', walkman: '#3d6fa8', phones: '#c04bff',
  wood: '#6b4a30', woodDark: '#4a3322', red: '#e5484d', blue: '#3b6cff', yellow: '#ffd23f', green: '#3fd07a', purple: '#9b5de5', pink: '#ff2e8a',
  cyan: '#2fd6e0', orange: '#ff8a3c', guitar: '#c0392b', shell: '#8a1f2a', skin: '#efe6d2', case: '#1c1c22', rubber: '#0c0c10',
};
const KEY_COLOR = ['#e5484d', '#ff8a3c', '#ffd23f', '#3fd07a', '#2fd6e0', '#3b6cff', '#9b5de5', '#ff6fb5'];

// A thing placed at (cx, cz), turned ry about its own up: its local +z is
// its front. Coordinates inside are local.
function at(b, cx, cz, ry = 0, cy = 0) {
  const c = Math.cos(ry), s = Math.sin(ry);
  const w = (x, z) => [cx + x * c + z * s, cz - x * s + z * c];
  return {
    box(sx, sy, sz, x, y, z, color, o = {}) { const [X, Z] = w(x, z); b.box(sx, sy, sz, X, cy + y, Z, color, { ...o, ry: ry + (o.ry || 0) }); },
    add(g, color, x, y, z, o = {}) { const [X, Z] = w(x, z); b.add(g, color, X, cy + y, Z, { ...o, ry: ry + (o.ry || 0) }); },
    p: (x, y, z) => { const [X, Z] = w(x, z); return [X, cy + y, Z]; },
  };
}
const cylX = (r, h, n = 12) => new THREE.CylinderGeometry(r, r, h, n).rotateZ(Math.PI / 2);
const cylZ = (r, h, n = 12) => new THREE.CylinderGeometry(r, r, h, n).rotateX(Math.PI / 2);
const cylY = (r, h, n = 12, r2 = r) => new THREE.CylinderGeometry(r, r2, h, n);

// A picture drawn once on a canvas, on a flat plane.
export function picture(draw, w, h, px = 256) {
  const c = document.createElement('canvas');
  c.width = px; c.height = Math.round(px * h / w);
  const g = c.getContext('2d');
  draw(g, c.width, c.height);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
  m.userData.redraw = (fn) => { g.clearRect(0, 0, c.width, c.height); fn(g, c.width, c.height); tex.needsUpdate = true; };
  return m;
}
const EMOJI = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
function place(scene, mesh, x, y, z, ry = 0, rx = 0) {
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, 0, 'YXZ');
  scene.add(mesh);
  return mesh;
}

// A poster: a patterned border, a coloured face with a picture, a date.
export function drawPoster(g, w, h, q) {
  const pat = { stripes: (x, y) => ((x + y) >> 3) % 2, dots: (x, y) => ((x % 10 - 5) ** 2 + (y % 10 - 5) ** 2 < 10 ? 1 : 0), zigzag: (x, y) => (Math.abs((x % 12) - 6) > (y % 12) / 2 ? 1 : 0) }[q.border];
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
  if (pat) { g.fillStyle = '#111'; for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if ((x < 18 || x > w - 18 || y < 18 || y > h - 18) && pat(x, y)) g.fillRect(x, y, 2, 2); }
  g.fillStyle = q.bg; g.fillRect(20, 20, w - 40, h - 74);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#fff'; g.font = `900 22px system-ui, sans-serif`; g.fillText('NEON RACCOONS', w / 2, 40);
  g.font = `${Math.round(w * 0.42)}px ${EMOJI}`; g.fillText(q.icon, w / 2, 20 + (h - 74) / 2 + 12);
  g.fillStyle = '#111'; g.font = '900 30px system-ui, sans-serif';
  g.fillText(q.date, w / 2, h - 34);
}
// Before the game: old gig posters of other bands, so the wall is never blank.
const OLD_GIGS = [['GLASS TIGERS', '#2f3a48', '🐯'], ['SEOUL NOISE', '#7a1424', '⚡'], ['DOGWOOD', '#3f6a4a', '🌸'], ['HAN RIVER FM', '#2f6a9a', '📻'], ['MOTH CLUB', '#5a3a6a', '🦋'], ['NIGHT BUS', '#4a3322', '🚌']];
export function drawOldPoster(g, w, h, i) {
  const [name, bg, icon] = OLD_GIGS[i % OLD_GIGS.length];
  g.fillStyle = '#e9e1cc'; g.fillRect(0, 0, w, h);
  g.fillStyle = bg; g.fillRect(14, 14, w - 28, h - 28);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#f4eedd'; g.font = '900 24px system-ui, sans-serif'; g.fillText(name, w / 2, 44);
  g.font = `${Math.round(w * 0.36)}px ${EMOJI}`; g.fillText(icon, w / 2, h / 2 + 6);
  g.font = '700 18px system-ui, sans-serif'; g.fillText('LIVE @ CLUB dB', w / 2, h - 40);
}

export function addHongdaeProps({ b, scene, block, W, L, walls }) {
  // --- The green room ---------------------------------------------------------
  // The band's lockers, backs to the east wall: three blue doors with vents,
  // handles and name plates; the middle one has the raccoon sticker and the
  // number-wheel lock (as in its close-up).
  {
    const o = at(b, W / 2 - 0.27, 3.6, -Math.PI / 2);
    for (let i = -1; i <= 1; i++) {
      const x = i * 0.62;
      o.box(0.6, 1.9, 0.5, x, 0.95, 0, K.lockerDark);
      o.box(0.56, 1.84, 0.03, x, 0.95, 0.26, K.locker);
      for (let v = 0; v < 5; v++) o.box(0.32, 0.018, 0.01, x, 1.62 - v * 0.05, 0.28, K.lockerDark);
      for (let v = 0; v < 3; v++) o.box(0.32, 0.018, 0.01, x, 0.32 - v * 0.05, 0.28, K.lockerDark);
      o.box(0.035, 0.16, 0.04, x + 0.22, 1.0, 0.29, K.chrome);
      o.box(0.12, 0.05, 0.008, x, 1.78, 0.28, K.cream, { basic: true });
      if (i === 0) {
        o.box(0.17, 0.08, 0.04, x, 0.8, 0.3, K.black); // the number-wheel lock
        for (let k = 0; k < 4; k++) o.add(cylX(0.022, 0.03, 10), K.cream, x - 0.054 + k * 0.036, 0.8, 0.32);
      }
    }
    o.box(1.9, 0.04, 0.52, 0, 1.92, 0, K.lockerDark);
    o.box(0.5, 0.26, 0.3, -0.5, 2.07, 0, '#2f3a48'); // a gig bag on top
    o.box(0.3, 0.2, 0.26, 0.42, 2.04, 0.02, K.pink);
    const st = picture((g, w, h) => { g.font = `${Math.round(h * 0.86)}px ${EMOJI}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🦝', w / 2, h / 2 + 4); }, 0.18, 0.18, 96);
    place(scene, st, ...o.p(0, 1.25, 0.29), -Math.PI / 2);
  }
  // The walkman on the low table: blue, its tape behind the window, the yellow
  // PLAY key, purple headphones beside it.
  {
    const o = at(b, 1.4, 11, 0.2, 0.475);
    o.box(0.13, 0.035, 0.19, 0, 0.018, 0, K.walkman);
    o.box(0.1, 0.004, 0.08, 0, 0.037, 0.02, '#0f1418');
    o.box(0.085, 0.003, 0.05, 0, 0.039, 0.02, K.cream);
    for (const x of [-0.022, 0.022]) o.add(cylY(0.011, 0.004, 10), K.black, x, 0.041, 0.02);
    for (let k = 0; k < 4; k++) o.box(0.024, 0.014, 0.02, -0.042 + k * 0.028, 0.03, -0.1, k === 1 ? K.yellow : K.steel);
    o.add(new THREE.TorusGeometry(0.075, 0.009, 6, 18, Math.PI).rotateX(-Math.PI / 2), K.black, -0.2, 0.006, 0.02);
    for (const x of [-0.275, -0.125]) o.add(cylY(0.035, 0.022, 14), K.phones, x, 0.011, 0.02);
    o.add(new THREE.CylinderGeometry(0.003, 0.003, 0.18, 4).rotateZ(Math.PI / 2), K.black, -0.07, 0.004, 0.08);
  }
  // The warm-up keyboard on an X stand, facing the room: eight wide keys with
  // their colour dots and number stickers, four knobs on the back panel.
  {
    const o = at(b, -2.6, 3.6, 0);
    o.box(1.3, 0.09, 0.4, 0, 0.8, 0, K.black);
    o.box(1.26, 0.07, 0.11, 0, 0.88, -0.14, K.panel);
    for (let i = 0; i < 4; i++) o.add(cylY(0.018, 0.025, 10), K.chrome, -0.5 + i * 0.09, 0.925, -0.14);
    o.box(0.1, 0.012, 0.05, 0.42, 0.92, -0.14, '#0f2a18', { basic: true });
    for (const dx of [-0.42, 0.42]) for (const s of [-1, 1]) o.box(0.03, 0.86, 0.03, dx, 0.4, 0, K.chrome, { rx: s * 0.42 });
    for (const dx of [-0.42, 0.42]) o.add(cylX(0.012, 0.08, 6), K.chrome, dx, 0.42, 0);
    const keys = picture((g, w, h) => {
      const kw = w / 8;
      for (let i = 0; i < 8; i++) {
        g.fillStyle = '#fbfaf6'; g.fillRect(i * kw + 2, 0, kw - 4, h);
        g.fillStyle = KEY_COLOR[i]; g.beginPath(); g.arc(i * kw + kw / 2, h * 0.22, kw * 0.16, 0, 7); g.fill();
        g.fillStyle = '#111'; g.font = `900 ${Math.round(kw * 0.5)}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(String(i + 1), i * kw + kw / 2, h * 0.68);
      }
    }, 1.22, 0.24, 512);
    place(scene, keys, ...o.p(0, 0.848, 0.06), 0, -Math.PI / 2);
  }

  // --- Backstage ---------------------------------------------------------------
  // The guitar amp on its road case, back to the east wall, as in its
  // close-up: black tolex, a grey grille, the gold panel with four coloured
  // knobs and the red lamp, a chrome handle, the dB badge.
  const ampLed = (() => {
    const o = at(b, W / 2 - 0.5, -0.6, -Math.PI / 2);
    o.box(0.9, 0.5, 0.55, 0, 0.25, 0, K.case);
    for (const y of [0.03, 0.47]) o.box(0.92, 0.04, 0.57, 0, y, 0, K.chrome);
    for (const x of [-0.44, 0.44]) for (const y of [0.03, 0.47]) o.box(0.05, 0.06, 0.59, x, y, 0, K.steel);
    o.box(0.18, 0.05, 0.02, 0, 0.25, 0.285, K.chrome);
    o.box(0.86, 0.58, 0.36, 0, 0.79, 0, K.tolex);
    o.box(0.76, 0.36, 0.01, 0, 0.7, 0.182, K.grill);
    for (let i = 0; i < 8; i++) o.box(0.75, 0.005, 0.005, 0, 0.54 + i * 0.045, 0.19, '#4a4a52');
    o.box(0.8, 0.11, 0.01, 0, 0.98, 0.182, K.gold);
    ['#e5484d', '#3b6cff', '#ffd23f', '#3fd07a'].forEach((c, i) => {
      o.add(cylZ(0.032, 0.03, 14), K.black, -0.26 + i * 0.15, 0.98, 0.2);
      o.add(cylZ(0.025, 0.012, 14), c, -0.26 + i * 0.15, 0.98, 0.218);
    });
    o.box(0.08, 0.04, 0.012, -0.3, 0.6, 0.19, K.gold);
    o.box(0.3, 0.025, 0.05, 0, 1.095, 0, K.chrome);
    for (const x of [-0.15, 0.15]) o.box(0.02, 0.04, 0.05, x, 1.08, 0, K.chrome);
    o.add(new THREE.TorusGeometry(0.14, 0.012, 6, 16).rotateX(Math.PI / 2), K.black, 0.6, 0.012, 0.25); // its cable
    return o.p(0.34, 0.98, 0.2);
  })();
  block(W / 2 - 0.5, -0.6, 0.65, 1.0);
  // Tape 0, red: a guitar case on the floor, its lid taped.
  {
    const o = at(b, -5.6, 1.1, 0.2);
    o.add(cylY(0.22, 0.13, 18), K.case, -0.28, 0.065, 0);
    o.add(cylY(0.17, 0.13, 18), K.case, 0.06, 0.065, 0);
    o.box(0.3, 0.13, 0.3, -0.12, 0.065, 0, K.case);
    o.box(0.5, 0.1, 0.15, 0.42, 0.05, 0, K.case);
    o.box(0.16, 0.11, 0.2, 0.72, 0.055, 0, K.case);
    o.add(cylY(0.224, 0.012, 18), K.steel, -0.28, 0.065, 0);
    for (const x of [-0.4, -0.05, 0.4]) o.box(0.04, 0.03, 0.015, x, 0.07, x < 0 ? -0.2 : -0.08, K.chrome);
    o.box(0.16, 0.025, 0.03, -0.1, 0.14, -0.15, K.black);
    o.box(0.24, 0.006, 0.07, 0.0, 0.133, 0.0, '#e5484d', { basic: true });
  }
  block(-5.6, 1.1, 1.2, 0.5);
  // Tape 1, blue: a mic stand on its tripod, the tape round the pole.
  {
    const o = at(b, 1.8, 0.8, 0.6);
    for (let i = 0; i < 3; i++) { const a = i * 2.094; o.box(0.02, 0.02, 0.36, Math.sin(a) * 0.15, 0.08, Math.cos(a) * 0.15, K.black, { ry: a, rx: -0.4 }); }
    o.add(cylY(0.016, 1.3, 8), K.chrome, 0, 0.7, 0);
    o.add(cylY(0.022, 0.06, 10), '#3b6cff', 0, 1.0, 0, { basic: true });
    o.box(0.02, 0.02, 0.6, 0, 1.36, 0.22, K.black, { rx: 0.35 });
    o.add(cylZ(0.024, 0.14, 10), K.grey, 0, 1.46, 0.5, { rx: 0.35 });
    o.add(new THREE.SphereGeometry(0.03, 10, 8), K.steel, 0, 1.49, 0.58);
  }
  // Tape 2, yellow: a cable reel (kept), its tape on the side.
  // Tape 3, green: a road case with handles and corners.
  {
    const o = at(b, 4.2, -3.8, 0);
    for (const x of [-0.5, 0.5]) { o.box(0.03, 0.08, 0.2, x, 0.5, 0, K.chrome); }
    for (const x of [-0.25, 0.25]) o.box(0.08, 0.06, 0.03, x, 0.64, 0.31, K.chrome);
    for (const x of [-0.48, 0.48]) for (const z of [-0.28, 0.28]) o.box(0.06, 0.06, 0.06, x, 0.67, z, K.steel);
  }
  // The patch bay, back to the west wall: a rack with three rows of jacks,
  // its label strips, and patch cords hanging between them.
  {
    const o = at(b, -W / 2 + 0.08, -3.4, Math.PI / 2, 1.5);
    o.box(1.5, 1.0, 0.12, 0, 0, 0, K.black);
    for (const x of [-0.72, 0.72]) o.box(0.06, 1.0, 0.13, x, 0, 0.005, K.steel);
    for (let r = 0; r < 3; r++) {
      o.box(1.3, 0.2, 0.01, 0, 0.3 - r * 0.3, 0.065, K.panel);
      o.box(1.28, 0.035, 0.005, 0, 0.37 - r * 0.3, 0.072, K.cream, { basic: true });
      for (let i = 0; i < 12; i++) o.add(cylZ(0.014, 0.02, 8), K.chrome, -0.6 + i * 0.109, 0.28 - r * 0.3, 0.075);
    }
    const cord = (x1, y1, x2, y2, color, sag) => {
      const pts = [o.p(x1, y1, 0.09), o.p((x1 + x2) / 2, Math.min(y1, y2) - sag, 0.16), o.p(x2, y2, 0.09)].map((p) => new THREE.Vector3(...p));
      b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.01, 5), color);
    };
    cord(-0.6, 0.28, -0.27, -0.02, '#e5484d', 0.2); cord(-0.38, 0.28, 0.16, -0.32, '#3b6cff', 0.3); cord(-0.06, 0.28, 0.49, -0.02, '#ffd23f', 0.25);
    cord(0.27, 0.28, -0.49, -0.32, '#3fd07a', 0.35); cord(0.6, 0.28, 0.6, -0.32, '#9b5de5', 0.2); cord(-0.17, -0.02, 0.05, -0.32, '#fbfaf6', 0.12);
  }
  // The mixing desk on its table, facing the one who sits at it: six channel
  // strips (three knobs, a fader with a chrome cap), a meter bridge, a stool.
  const mixLed = (() => {
    const o = at(b, -4.4, -5.6, 0, 0.81);
    o.box(1.2, 0.08, 0.6, 0, 0.04, 0, K.panel, { rx: -0.12 });
    o.box(1.2, 0.12, 0.08, 0, 0.11, -0.28, K.black);
    for (let i = 0; i < 6; i++) {
      const x = -0.5 + i * 0.16;
      for (let r = 0; r < 3; r++) o.add(cylY(0.018, 0.025, 10), ['#e5484d', '#ffd23f', K.chrome][r], x, 0.105 - r * 0.012, -0.2 + r * 0.08, { rx: -0.12 });
      o.box(0.012, 0.004, 0.2, x, 0.07, 0.13, '#0a0a0c', { rx: -0.12 });
      o.box(0.05, 0.03, 0.035, x, 0.085, 0.2, K.chrome, { rx: -0.12 });
      for (let l = 0; l < 4; l++) o.box(0.03, 0.012, 0.01, x, 0.08 + l * 0.022, -0.235, l > 2 ? '#e5484d' : l > 1 ? '#ffd23f' : '#3fd07a', { basic: true });
    }
    o.box(0.2, 0.004, 0.42, 0.48, 0.09, 0.02, '#0a0a0c', { rx: -0.12 });
    o.box(1.0, 0.006, 0.04, -0.1, 0.06, 0.27, K.cream, { rx: -0.12, basic: true }); // the scribble tape
    const s = at(b, -4.4, -4.85, 0);
    s.add(cylY(0.17, 0.05, 14), K.black, 0, 0.62, 0);
    s.add(cylY(0.025, 0.6, 8), K.chrome, 0, 0.3, 0);
    s.add(new THREE.TorusGeometry(0.15, 0.01, 6, 16).rotateX(Math.PI / 2), K.chrome, 0, 0.25, 0);
    return o.p(0.48, 0.14, -0.28);
  })();
  // The records, backs to the east wall: six sleeves on a picture ledge, a
  // turntable on the shelf under them, a crate of more on the floor.
  {
    const o = at(b, W / 2 - 0.06, -6.2, -Math.PI / 2);
    o.box(1.9, 0.04, 0.12, 0, 1.0, 0.0, K.woodDark);
    o.box(1.9, 0.03, 0.14, 0, 1.6, 0.0, K.woodDark);
    o.box(0.46, 0.1, 0.34, 0.55, 1.07, 0.06, K.panel);
    o.add(cylY(0.14, 0.012, 20), K.black, 0.5, 1.125, 0.06);
    o.add(cylY(0.04, 0.014, 12), K.pink, 0.5, 1.127, 0.06);
    o.box(0.012, 0.012, 0.16, 0.7, 1.13, 0.04, K.chrome, { ry: 0.4 });
    const sleeves = picture((g, w, h) => {
      const cw = w / 6;
      const cols = [['#ff6b35', '#2b1a12'], ['#2f3a48', '#f4eedd'], ['#7fd1e8', '#1d3557'], ['#9b5de5', '#ffd23f'], ['#1d6f8a', '#e0f4ff'], ['#ffd23f', '#16161a']];
      cols.forEach(([bg, fg], i) => {
        const x = i * cw + 6, s = cw - 12;
        g.fillStyle = '#111'; g.beginPath(); g.arc(x + s * 0.72, h / 2, s * 0.46, 0, 7); g.fill(); // the record peeking out
        g.fillStyle = bg; g.fillRect(x, (h - s) / 2, s * 0.86, s);
        g.fillStyle = fg;
        if (i % 3 === 0) { g.beginPath(); g.arc(x + s * 0.43, h / 2, s * 0.26, 0, 7); g.fill(); }
        else if (i % 3 === 1) for (let k = 0; k < 4; k++) g.fillRect(x + 8, (h - s) / 2 + 10 + k * s * 0.22, s * 0.7, s * 0.08);
        else { g.beginPath(); g.moveTo(x + s * 0.43, (h - s) / 2 + 12); g.lineTo(x + s * 0.8, h / 2 + s * 0.38); g.lineTo(x + 6, h / 2 + s * 0.38); g.fill(); }
        g.font = `900 ${Math.round(s * 0.11)}px system-ui, sans-serif`; g.fillText('NR', x + 6, (h + s) / 2 - 8);
      });
    }, 1.86, 0.36, 768);
    place(scene, sleeves, ...o.p(0, 1.21, 0.07), -Math.PI / 2, -0.08);
    const f = at(b, W / 2 - 0.45, -7.25, -Math.PI / 2);
    f.box(0.46, 0.3, 0.36, 0, 0.15, 0, K.wood);
    for (let i = 0; i < 9; i++) f.box(0.42, 0.32, 0.008, 0, 0.2, -0.15 + i * 0.035, ['#e5484d', '#2f3a48', '#ffd23f', '#16161a', '#3fd07a', '#f4eedd', '#9b5de5', '#2fd6e0', '#ff8a3c'][i], { rx: -0.12 });
  }
  block(W / 2 - 0.45, -7.25, 0.42, 0.5);
  // The light console on its road case: six big picture buttons, twelve
  // little faders, a screen, a gooseneck lamp.
  const conLed = (() => {
    const o = at(b, 2.6, -7.6, 0, 0.75);
    o.box(1.1, 0.1, 0.6, 0, 0.05, 0, K.panel, { rx: -0.12 });
    o.box(1.06, 0.24, 0.05, 0, 0.18, -0.28, K.black, { rx: 0.25 });
    o.box(0.4, 0.15, 0.01, -0.25, 0.19, -0.25, '#2fd6e0', { rx: 0.25, basic: true });
    for (let i = 0; i < 12; i++) { o.box(0.008, 0.004, 0.1, -0.5 + i * 0.05, 0.1, -0.15, '#0a0a0c', { rx: -0.12 }); o.box(0.026, 0.02, 0.018, -0.5 + i * 0.05, 0.11, -0.13 - (i * 7 % 5) * 0.012, K.steel, { rx: -0.12 }); }
    for (let i = 0; i < 6; i++) o.box(0.15, 0.03, 0.1, -0.33 + (i % 3) * 0.2, 0.11, 0.05 + Math.floor(i / 3) * 0.13, K.grey, { rx: -0.12 });
    o.add(cylY(0.008, 0.36, 6), K.black, 0.48, 0.28, -0.24, { rz: -0.4 });
    o.add(new THREE.ConeGeometry(0.04, 0.06, 10), K.black, 0.4, 0.46, -0.2, { rz: 2.4 });
    o.add(new THREE.CircleGeometry(0.035, 10).rotateX(-Math.PI / 2), '#fff4c8', 0.39, 0.43, -0.2, { basic: true });
    const c = at(b, 2.6, -7.6, 0);
    for (const x of [-0.6, 0.6]) c.box(0.03, 0.08, 0.2, x, 0.45, 0, K.chrome);
    c.box(0.18, 0.05, 0.02, 0, 0.35, 0.36, K.chrome);
    return o.p(0.4, 0.2, -0.25);
  })();
  // The drum practice pad's tripod.
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.3; b.box(0.018, 0.018, 0.34, -1.6 + Math.sin(a) * 0.12, 0.08, -7.7 + Math.cos(a) * 0.12, K.black, { ry: a, rx: -0.5 }); }
  // The stage door's lock: four number wheels in a black frame (its close-up).
  {
    const o = at(b, 1.3, walls[2] + 0.12, 0);
    o.box(0.26, 0.14, 0.05, 0, 1.3, 0, K.black);
    for (let k = 0; k < 4; k++) o.add(cylX(0.03, 0.04, 12), K.cream, -0.075 + k * 0.05, 1.3, 0.03);
    o.box(0.22, 0.012, 0.005, 0, 1.3, 0.062, '#e5484d', { basic: true });
  }

  // The cue board on the east wall: cork in a frame, the singer's note and
  // a few old papers pinned on it.
  {
    const o = at(b, W / 2 - 0.04, 1.2, -Math.PI / 2, 1.6);
    o.box(1.36, 1.06, 0.03, 0, 0, 0, K.woodDark);
    o.box(1.26, 0.96, 0.01, 0, 0, 0.02, '#b98b5a');
    for (const [x, y, w, h, c, r] of [[-0.35, 0.18, 0.36, 0.46, K.white, -0.05], [0.18, 0.22, 0.3, 0.3, K.yellow, 0.06], [0.42, -0.22, 0.3, 0.22, '#ff9ad0', -0.08], [-0.05, -0.25, 0.34, 0.24, K.cream, 0.04]]) {
      o.box(w, h, 0.004, x, y, 0.028, c, { rz: r, basic: true });
      o.add(new THREE.SphereGeometry(0.014, 6, 5), K.red, x, y + h / 2 - 0.03, 0.036);
      for (let l = 0; l < 3; l++) o.box(w * 0.7, 0.008, 0.002, x, y + h / 4 - l * h / 5, 0.032, '#444', { rz: r });
    }
  }

  // The card reader by the door to backstage (green-room side): a slim slot
  // and a little red light — what its locked message describes.
  {
    const o = at(b, 1.3, walls[1] + 0.12, 0);
    o.box(0.12, 0.2, 0.04, 0, 1.25, 0, K.black);
    o.box(0.07, 0.008, 0.01, 0, 1.29, 0.022, '#0a0a0c');
    o.add(new THREE.SphereGeometry(0.012, 8, 6), '#ff3b3b', 0, 1.2, 0.022, { basic: true });
  }

  // --- The stage -------------------------------------------------------------
  // The drums: a logo on the kick, a hi-hat with its two cymbals and stand,
  // the kick pedal, a throne.
  {
    const DK = 2.6;
    const logo = picture((g, w, h) => {
      g.fillStyle = '#efe6d2'; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 1, 0, 7); g.fill();
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `${Math.round(h * 0.4)}px ${EMOJI}`; g.fillText('🦝', w / 2, h * 0.42);
      g.fillStyle = '#16161a'; g.font = `900 ${Math.round(h * 0.11)}px system-ui, sans-serif`; g.fillText('NEON RACCOONS', w / 2, h * 0.76);
    }, 0.58, 0.58, 256);
    place(scene, logo, DK, 0.52, -10.505, Math.PI); // (it faces the crowd, as a real kick's logo does)
    b.add(cylY(0.012, 0.9, 6), K.chrome, DK - 0.75, 0.5, -10.6);
    b.add(cylY(0.18, 0.008, 18, 0.17), K.gold, DK - 0.75, 0.93, -10.6);
    for (let i = 0; i < 3; i++) { const a = i * 2.094; b.box(0.015, 0.015, 0.26, DK - 0.75 + Math.sin(a) * 0.1, 0.27, -10.6 + Math.cos(a) * 0.1, K.chrome, { ry: a, rx: -0.6 }); }
    b.box(0.08, 0.02, 0.24, DK, 0.22, -9.98, K.black);
    b.add(cylY(0.025, 0.4, 6), K.chrome, DK, 0.42, -9.75);
  }
  // The stage keyboard: a synth on an X stand, black keys on the white, knobs and wheels.
  {
    const o = at(b, -2.6, -11.4, 0);
    o.box(1.2, 0.1, 0.36, 0, 0.9, 0, K.black);
    for (let i = 0; i < 14; i++) o.box(0.075, 0.02, 0.2, -0.5 + i * 0.077, 0.96, 0.06, K.white);
    for (let i = 0; i < 13; i++) if (![2, 6, 9].includes(i % 7)) o.box(0.04, 0.03, 0.12, -0.462 + i * 0.077, 0.975, 0.02, K.black);
    for (let i = 0; i < 6; i++) o.add(cylY(0.016, 0.02, 10), K.chrome, -0.3 + i * 0.08, 0.96, -0.12);
    for (const x of [-0.56, -0.53]) o.add(cylX(0.022, 0.012, 10), K.grey, x, 0.96, 0.05);
    o.box(0.14, 0.008, 0.05, 0.36, 0.955, -0.12, '#2fd6e0', { basic: true });
    for (const dx of [-0.42, 0.42]) for (const s of [-1, 1]) o.box(0.03, 0.94, 0.03, dx, 0.44, 0, K.chrome, { rx: s * 0.4 });
  }
  // The red guitar on its stand by the amp: a body, a pick guard, the neck and headstock.
  {
    const o = at(b, -1.8, -12.4, 0.35);
    o.box(0.34, 0.02, 0.26, 0, 0.06, 0.05, K.black);
    for (const x of [-0.12, 0.12]) o.box(0.02, 0.5, 0.02, x, 0.3, -0.02, K.black, { rz: x * 1.2 });
    o.add(cylZ(0.17, 0.07, 18), K.guitar, 0, 0.36, 0.06, { rx: -0.2 });
    o.add(cylZ(0.13, 0.07, 18), K.guitar, 0.02, 0.6, 0.0, { rx: -0.2 });
    o.add(cylZ(0.09, 0.075, 14), K.cream, -0.06, 0.4, 0.07, { rx: -0.2 });
    o.box(0.06, 0.62, 0.035, 0.03, 1.0, -0.08, K.woodDark, { rx: -0.2 });
    o.box(0.09, 0.16, 0.03, 0.03, 1.38, -0.16, K.black, { rx: -0.2 });
    for (let i = 0; i < 3; i++) o.add(cylX(0.008, 0.03, 6), K.chrome, 0.08, 1.33 + i * 0.045, -0.15);
  }
  // The floor monitors: wedges whose slopes look up at the band, with a grille.
  for (const p of L.monitors) {
    const shape = new THREE.Shape([new THREE.Vector2(-0.22, 0), new THREE.Vector2(0.22, 0), new THREE.Vector2(0.22, 0.13), new THREE.Vector2(-0.22, 0.36)]);
    const wedge = new THREE.ExtrudeGeometry(shape, { depth: 0.6, bevelEnabled: false }).translate(0, 0, -0.3).rotateY(-Math.PI / 2);
    b.add(wedge, K.black, p.x, 0, p.z);
    const len = Math.hypot(0.44, 0.23), ang = Math.atan2(0.23, 0.44);
    b.box(0.54, 0.004, len - 0.08, p.x, 0.245 + 0.008, p.z, '#2a2a30', { rx: ang });
    b.box(0.08, 0.004, 0.05, p.x - 0.18, 0.31, p.z - 0.12, K.cream, { rx: ang, basic: true });
  }
  // The front lights: a can on a yoke on each stand, a coloured gel frame.
  for (const p of L.lamps) {
    for (const dx of [-0.17, 0.17]) b.box(0.02, 0.26, 0.04, p.x + dx, 1.05, p.z, K.black);
    b.box(0.36, 0.03, 0.04, p.x, 0.93, p.z, K.black);
    for (const [dx, dy, w, h] of [[0, 0.15, 0.32, 0.025], [0, -0.15, 0.32, 0.025], [0.15, 0, 0.025, 0.32], [-0.15, 0, 0.025, 0.32]]) b.box(w, h, 0.02, p.x + dx, 1.14 + dy * Math.cos(0.35), p.z + 0.17 + dy * Math.sin(0.35), K.grey, { rx: -0.35 }); // (the gel frame, open in the middle)
    for (let i = 0; i < 3; i++) { const a = i * 2.094; b.box(0.02, 0.02, 0.34, p.x + Math.sin(a) * 0.14, 0.08, p.z + Math.cos(a) * 0.14, K.black, { ry: a, rx: -0.45 }); }
  }
  // The light switches, back to the west wall: four columns of R, G and B
  // rockers on a case, a little bulb at the top of each (their close-up).
  {
    const o = at(b, -6.3, -10.6, Math.PI / 2);
    o.box(0.9, 0.9, 0.5, 0, 0.45, 0, K.case);
    for (const y of [0.03, 0.87]) o.box(0.92, 0.04, 0.52, 0, y, 0, K.chrome);
    o.box(0.82, 0.04, 0.44, 0, 0.92, 0, K.panel, { rx: 0.25 });
    for (let c = 0; c < 4; c++) {
      const x = -0.3 + c * 0.2;
      o.add(cylY(0.012, 0.08, 6), K.black, x, 1.0, -0.17);
      o.add(new THREE.SphereGeometry(0.035, 10, 8), '#fff4c8', x, 1.06, -0.17, { basic: true });
      ['#ff3b3b', '#3fd07a', '#3b6cff'].forEach((col, r) => { o.box(0.11, 0.035, 0.08, x, 0.96 - r * 0.022, -0.06 + r * 0.09, K.black, { rx: 0.25 }); o.box(0.09, 0.02, 0.06, x, 0.98 - r * 0.022, -0.06 + r * 0.09, col, { rx: 0.25, basic: true }); });
    }
  }
  // The stage plot on the east wall: a taped sheet (who stands where is on it,
  // read up close; the wall shows only the sheet and its STAGE / CROWD marks).
  {
    const sheet = picture((g, w, h) => {
      g.fillStyle = '#f4eedd'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#111'; g.textAlign = 'center'; g.font = '900 34px system-ui, sans-serif'; g.fillText('STAGE PLOT', w / 2, 44);
      g.strokeStyle = '#111'; g.lineWidth = 4; g.strokeRect(30, 70, w - 60, h - 150);
      for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(70 + i * ((w - 140) / 3), h / 2 + 10, 22, 0, 7); g.stroke(); }
      g.font = '700 26px system-ui, sans-serif'; g.fillText('▼ CROWD ▼', w / 2, h - 40);
      g.fillStyle = 'rgba(255,210,63,.8)'; g.fillRect(w / 2 - 50, 0, 100, 18);
    }, 1.1, 0.8, 512);
    place(scene, sheet, W / 2 - 0.06, 1.5, -10.6, -Math.PI / 2);
  }

  // --- Life in the rooms (to look at; no puzzle) ------------------------------
  // The green room: a round table and two chairs with a deck of cards and a
  // coffee; a rail of stage clothes.
  {
    const o = at(b, -3.4, 9.6, 0);
    o.add(cylY(0.42, 0.04, 18), K.woodDark, 0, 0.74, 0);
    o.add(cylY(0.04, 0.72, 8), K.black, 0, 0.36, 0);
    o.add(cylY(0.24, 0.03, 14), K.black, 0, 0.015, 0);
    o.box(0.09, 0.03, 0.12, 0.1, 0.775, 0.05, K.red);
    o.add(cylY(0.04, 0.1, 10), K.white, -0.15, 0.81, -0.08);
    for (const [x, z, ry] of [[-0.62, 0.1, Math.PI / 2], [0.55, -0.35, -2.2]]) {
      const c = at(b, -3.4 + x, 9.6 + z, ry);
      c.box(0.42, 0.04, 0.42, 0, 0.45, 0, K.grey);
      c.box(0.42, 0.42, 0.04, 0, 0.68, -0.2, K.grey);
      for (const dx of [-0.18, 0.18]) for (const dz of [-0.18, 0.18]) c.box(0.03, 0.45, 0.03, dx, 0.225, dz, K.black);
    }
    block(-3.4, 9.6, 1.6, 1.3);
  }
  {
    const o = at(b, 3.4, 6.4, Math.PI / 2);
    for (const x of [-0.7, 0.7]) { o.add(cylY(0.016, 1.55, 8), K.chrome, x, 0.78, 0); o.box(0.04, 0.03, 0.5, x, 0.03, 0, K.chrome); }
    o.add(cylX(0.016, 1.42, 8), K.chrome, 0, 1.55, 0);
    ['#ffd23f', '#2fd6e0', '#9b5de5', '#16161a', '#ff2e8a', '#efe7d2'].forEach((c, i) => {
      o.box(0.05, 0.03, 0.4, -0.55 + i * 0.22, 1.52, 0, K.steel);
      o.box(0.04, 0.72, 0.42, -0.55 + i * 0.22, 1.13, 0, c);
    });
    block(3.4, 6.4, 0.6, 1.5);
  }
  // Backstage: a coffee table with an urn and cups by the west wall; a hand
  // truck with two cases.
  {
    const o = at(b, -6.5, -1.0, Math.PI / 2);
    o.box(1.0, 0.04, 0.5, 0, 0.78, 0, K.cream);
    for (const x of [-0.45, 0.45]) for (const z of [-0.2, 0.2]) o.box(0.03, 0.76, 0.03, x, 0.38, z, K.chrome);
    o.add(cylY(0.1, 0.32, 14), K.steel, -0.3, 0.96, 0);
    o.add(cylZ(0.012, 0.05, 6), K.black, -0.3, 0.85, 0.11);
    for (let i = 0; i < 5; i++) o.add(cylY(0.03, 0.09, 10, 0.024), K.white, 0.0 + i * 0.07, 0.845, -0.1 + (i % 2) * 0.1);
    o.box(0.2, 0.06, 0.14, 0.32, 0.83, 0.05, '#d9b48a');
    block(-6.5, -1.0, 0.6, 1.1);
  }
  {
    const o = at(b, 3.7, -1.9, 0.5);
    o.box(0.5, 0.02, 0.3, 0, 0.03, 0.1, K.steel);
    for (const x of [-0.22, 0.22]) { o.box(0.03, 1.3, 0.03, x, 0.66, -0.06, K.steel, { rx: 0.08 }); o.add(cylX(0.09, 0.05, 12), K.rubber, x + Math.sign(x) * 0.05, 0.09, -0.1); }
    o.box(0.48, 0.42, 0.36, 0, 0.25, 0.08, K.case); o.box(0.44, 0.34, 0.32, 0, 0.63, 0.08, '#2f6a9a');
    for (const y of [0.05, 0.45, 0.8]) o.box(0.5, 0.03, 0.38, 0, y, 0.08, K.chrome);
    block(3.7, -1.9, 0.6, 0.6);
  }
  return {
    leds: [ampLed, mixLed, conLed],
    posters: (slots, x) => slots.map((s, i) => {
      const m = picture((g, w, h) => drawOldPoster(g, w, h, i), 0.62, 0.82, 256);
      place(scene, m, x, s.y, s.z, Math.PI / 2);
      return m;
    }),
  };
}
