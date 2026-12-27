// Inside a Seoul subway car (split from core/subway-rooms.js, and like it only
// downloaded with the rooms). Laid out like the real ones: four doors a side,
// long benches of six between them, three priority seats at each corner (12 a
// car), two pink seats kept for expectant mothers, straps, racks, screens and
// the line map over the doors. Poles and door edges are in the line's colour.
import * as THREE from 'three';
import { mat, signMesh, signTexture } from './subway.js';
import { mergeStatic } from './merge-static.js';

export const CAR = { w: 22, d: 3.4, h: 3 };
const DOOR_W = 1.4, BENCH = 3.9, CORNER = 2.35; // 2 corners + 4 doors + 3 benches = CAR.w
const DOOR_X = [-7.95, -2.65, 2.65, 7.95], BENCH_X = [-5.3, 0, 5.3], CORNER_X = CAR.w / 2 - CORNER / 2;
const DOOR_H = 2.15, SILL = 0.95, WIN_TOP = 1.95, SEAT_Y = 0.4, SEAT_D = 0.5;
const PINK = '#f08fb0', SEAT = '#4d5a6b', PRIORITY = '#a3474f', PANEL = '#eceef1', STEEL = '#c3c8cf';

export function buildTrainCar(store, ROOM) {
  const { w, d, h } = ROOM;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#15171b');
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb4b9c1, 2.5));
  const colliders = [];
  const block = (x0, z0, x1, z1) => colliders.push({ p: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]] });
  const add = (geo, x, y, z, c) => {
    const o = new THREE.Mesh(geo, typeof c === 'string' ? mat(c) : c);
    o.position.set(x, y, z);
    scene.add(o);
    return o;
  };
  const box = (sx, sy, sz, x, y, z, c) => add(new THREE.BoxGeometry(sx, sy, sz), x, y, z, c);
  // A panel on side s's wall, facing in (seen through from outside, so the
  // camera can look in over your shoulder).
  const panel = (sx, sy, x, y, s, c, off = 0) => {
    const o = add(new THREE.PlaneGeometry(sx, sy), x, y, s * (d / 2 - off), c);
    o.rotation.y = s > 0 ? Math.PI : 0;
    return o;
  };
  const accent = new THREE.MeshLambertMaterial({ color: store.line || '#00a84d' }); // the line's colour (setLine)
  const lamp = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const pole = (x, z, y0 = 0, y1 = h, c = accent, r = 0.022) => add(new THREE.CylinderGeometry(r, r, y1 - y0, 8), x, (y0 + y1) / 2, z, c);
  const bar = (len, x, y, z, c = STEEL, r = 0.018) => { add(new THREE.CylinderGeometry(r, r, len, 8), x, y, z, c).rotation.z = Math.PI / 2; };

  // Floor (speckled vinyl) and a ceiling with two rows of light panels and
  // the air-conditioning grille down the middle.
  const floor = add(new THREE.PlaneGeometry(w, d), 0, 0, 0, new THREE.MeshLambertMaterial({ map: floorTexture(w, d) }));
  floor.rotation.x = -Math.PI / 2;
  const down = (sx, sz, x, y, z, c) => { add(new THREE.PlaneGeometry(sx, sz), x, y, z, c).rotation.x = Math.PI / 2; };
  down(w, d, 0, h, 0, '#f2f3f5');
  down(w, 0.36, 0, h - 0.01, 0, '#b9bec6');
  for (let x = -w / 2 + 0.6; x < w / 2; x += 1.2) down(0.05, 0.36, x, h - 0.015, 0, '#8d939c');
  for (const s of [-1, 1]) for (let x = -w / 2 + 1.1; x < w / 2; x += 2.2) down(1.9, 0.2, x, h - 0.02, s * 0.62, lamp);

  const seats = [], straps = [];
  const bench = (x, len, n, s, colors) => {
    const cw = len / n, zBack = s * (d / 2 - 0.04), zMid = s * (d / 2 - SEAT_D / 2);
    box(len, 0.07, SEAT_D - 0.04, x, SEAT_Y - 0.085, zMid, STEEL); // frame, clear of the floor
    box(len, SEAT_Y - 0.12, 0.06, x, (SEAT_Y - 0.12) / 2, s * (d / 2 - 0.1), '#9aa1ab');
    for (let k = 0; k < n; k++) {
      const cx = x - len / 2 + (k + 0.5) * cw, c = colors(k);
      box(cw - 0.03, 0.05, SEAT_D - 0.06, cx, SEAT_Y - 0.025, zMid, c);
      box(cw - 0.03, 0.46, 0.07, cx, SEAT_Y + 0.29, zBack, c);
      seats.push({ x: cx, z: s * (d / 2 - 0.3), ry: s > 0 ? Math.PI : 0, stand: [cx, s * (d / 2 - 1.1)] });
    }
    block(x - len / 2, s > 0 ? d / 2 - SEAT_D : -d / 2, x + len / 2, s > 0 ? d / 2 : -d / 2 + SEAT_D);
    // Window: wall under and over it, a dark frame, and see-through glass.
    panel(len, SILL, x, SILL / 2, s, PANEL);
    panel(len, h - WIN_TOP, x, (h + WIN_TOP) / 2, s, PANEL);
    for (const y of [SILL, WIN_TOP]) panel(len, 0.05, x, y, s, '#4a515c', 0.01);
    for (const e of [-1, 1]) panel(0.12, WIN_TOP - SILL, x + e * (len / 2 - 0.06), (SILL + WIN_TOP) / 2, s, PANEL);
    // Luggage rack over the window: three rails on brackets.
    for (const k of [0, 1, 2]) bar(len - 0.1, x, 2.08, s * (d / 2 - 0.08 - k * 0.12));
    for (const e of [-1, 0, 1]) box(0.03, 0.04, 0.32, x + e * (len / 2 - 0.1), 2.06, s * (d / 2 - 0.16), STEEL);
  };
  const glassM = new THREE.MeshLambertMaterial({ color: '#cfe6ee', transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    for (const x of BENCH_X) {
      // The seat next to the door on the middle bench: pink, for expectant mothers.
      bench(x, BENCH, 6, s, (k) => (x === 0 && k === (s > 0 ? 0 : 5) ? PINK : SEAT));
      for (const e of [-1, 1]) guard(x + e * BENCH / 2, s);
    }
    for (const e of [-1, 1]) {
      bench(e * CORNER_X, CORNER, 3, s, () => PRIORITY);
      guard(e * (CORNER_X - CORNER / 2), s);
    }
    for (const x of DOOR_X) {
      for (const e of [-1, 1]) {
        const cx = x + e * DOOR_W / 4, lw = DOOR_W / 2;
        // Each leaf: steel round a tall window.
        panel(lw, 0.8, cx, 0.4, s, '#b4bac3');
        panel(lw, DOOR_H - 1.75, cx, (DOOR_H + 1.75) / 2, s, '#b4bac3');
        panel(0.12, 0.95, x + e * 0.06, 1.275, s, '#b4bac3');
        panel(0.12, 0.95, x + e * (lw - 0.06), 1.275, s, '#b4bac3');
        panel(0.05, DOOR_H, x + e * (lw - 0.025), DOOR_H / 2, s, accent, 0.012); // the door's edge
      }
      panel(0.02, DOOR_H, x, DOOR_H / 2, s, '#30343b', 0.012);
      panel(DOOR_W, h - DOOR_H, x, (h + DOOR_H) / 2, s, PANEL);
    }
    bar(w - 0.6, 0, 2.3, s * 0.72);
    for (let x = -w / 2 + 0.9; x < w / 2 - 0.5; x += 0.44) if (!DOOR_X.some((q) => Math.abs(q - x) < 0.5)) straps.push([x, s * 0.72]);
  }
  // The clear panel and the coloured pole between a bench and the door.
  function guard(x, s) {
    pole(x, s * (d / 2 - SEAT_D - 0.04));
    const g = box(0.02, 0.75, SEAT_D - 0.04, x, 0.85, s * (d / 2 - SEAT_D / 2), glassM);
    g.renderOrder = 1;
  }
  // Straps: a band and a ring, all in two draw calls.
  {
    const band = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.26, 0.012), mat('#e4e6ea'), straps.length);
    const ring = new THREE.InstancedMesh(new THREE.TorusGeometry(0.075, 0.014, 6, 14), mat('#f6f6f4'), straps.length);
    const m = new THREE.Matrix4();
    straps.forEach(([x, z], k) => {
      band.setMatrixAt(k, m.makeTranslation(x, 2.17, z));
      ring.setMatrixAt(k, m.makeTranslation(x, 1.97, z));
    });
    scene.add(band, ring);
  }
  // One glass for all the windows a side, and the tunnel wall behind it.
  for (const s of [-1, 1]) {
    panel(w, WIN_TOP - 0.8, 0, (WIN_TOP + 0.8) / 2, s, new THREE.MeshBasicMaterial({ color: '#26323d', transparent: true, opacity: 0.45, depthWrite: false }), -0.02);
    panel(w + 6, h, 0, h / 2, s, new THREE.MeshBasicMaterial({ color: '#1d2126' }), -0.9);
  }

  // Car ends: a wall with the sliding door through to the next car.
  for (const s of [-1, 1]) {
    const end = (sx, sy, y, z, c, off = 0) => { const o = add(new THREE.PlaneGeometry(sx, sy), s * (w / 2 - off), y, z, c); o.rotation.y = -s * Math.PI / 2; return o; };
    end(d, h, h / 2, 0, PANEL);
    end(1.0, 2.1, 1.05, 0, '#b4bac3', 0.02);
    end(0.62, 1.25, 1.25, 0, '#2a343e', 0.03);
    end(0.05, 0.4, 1.05, 0.42, '#30343b', 0.035);
  }

  // Signs: over the priority corners and the pink seats.
  const sign = (tex, sw, sh, x, y, s, off = 0.02) => { const m = signMesh(tex, sw, sh); m.position.set(x, y, s * (d / 2 - off)); m.rotation.y = s > 0 ? Math.PI : 0; scene.add(m); };
  const prio = signTexture('교통약자석', 'Priority seats', { bg: '#a3474f', fg: '#ffffff', w: 384, h: 96 });
  const mom = signTexture('임산부 배려석', 'For expectant mothers', { bg: PINK, fg: '#4a1f30', w: 384, h: 96 });
  const map = lineMapTexture(store);
  for (const s of [-1, 1]) {
    for (const e of [-1, 1]) sign(prio, 1.1, 0.275, e * CORNER_X, 2.45, s);
    sign(mom, 0.9, 0.225, s > 0 ? -BENCH / 2 + 0.5 : BENCH / 2 - 0.5, 2.45, s);
    for (const x of DOOR_X) sign(map.tex, 1.36, 0.255, x, 2.36, s);
  }

  // A few passengers already riding (Yozi 2026-12-01): some sitting on the
  // benches, two standing by the poles (one with headphones on). main.js
  // puts people on stations.patrons; their seats come off the list.
  const patrons = [];
  for (const [x, s] of [[-6.3, 1], [-0.33, 1], [5.6, 1], [-4.3, -1], [6.9, -1]]) {
    let k = 0;
    seats.forEach((q, i) => { if (q.z * s > 0 && (seats[k].z * s < 0 || Math.abs(q.x - x) < Math.abs(seats[k].x - x))) k = i; });
    const [st] = seats.splice(k, 1);
    patrons.push({ x: st.x, z: st.z, ry: st.ry, sit: true });
  }
  for (const [x, z, ry, act] of [[-2.95, 0.75, -Math.PI / 2, null], [2.95, -0.75, Math.PI / 2, 'listen']]) {
    patrons.push({ x, z, ry, act });
    block(x - 0.25, z - 0.25, x + 0.25, z + 0.25);
  }

  // Tunnel lights streaming past the windows while the train moves.
  const lights = [], lightM = new THREE.MeshBasicMaterial({ color: '#ffd28a' });
  for (let k = 0; k < 6; k++) for (const s of [-1, 1]) lights.push(box(0.7, 0.1, 0.05, -w / 2 + k * (w / 6), 1.7, s * (d / 2 + 0.75), lightM));

  // The LED strip over both end doors, and six screens (three a side, over the benches): next stop.
  const canvasTex = (cw, ch) => {
    const c = document.createElement('canvas');
    c.width = cw; c.height = ch;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return { c, g: c.getContext('2d'), t };
  };
  const led = canvasTex(768, 64), lcd = canvasTex(640, 200);
  for (const s of [-1, 1]) {
    const m = signMesh(led.t, 2.4, 0.2);
    m.position.set(s * (w / 2 - 0.05), 2.45, 0);
    m.rotation.y = -s * Math.PI / 2;
    scene.add(m);
    for (const x of BENCH_X) {
      panel(1.36, 0.46, x + (x ? 0 : s * 0.3), 2.5, s, '#22262c', 0.08);
      sign(lcd.t, 1.28, 0.4, x + (x ? 0 : s * 0.3), 2.5, s, 0.085);
    }
  }
  let ledText = '', line = store.line || '#00a84d';
  const draw = () => {
    let g = led.g;
    g.fillStyle = '#111'; g.fillRect(0, 0, 768, 64);
    g.fillStyle = '#ff5a3c'; g.font = '700 28px system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(ledText, 384, 33, 752);
    led.t.needsUpdate = true;
    g = lcd.g;
    g.fillStyle = '#f7f9fb'; g.fillRect(0, 0, 640, 200);
    g.fillStyle = line; g.fillRect(0, 0, 640, 26); g.fillRect(40, 160, 560, 10);
    g.fillStyle = '#ffffff'; g.strokeStyle = line; g.lineWidth = 6;
    for (const x of [90, 205, 320, 435, 550]) { g.beginPath(); g.arc(x, 165, 12, 0, Math.PI * 2); g.fill(); g.stroke(); }
    g.fillStyle = '#1d232b'; g.font = '800 52px system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(ledText, 320, 92, 600);
    lcd.t.needsUpdate = true;
  };
  draw();

  let moving = false;
  function animate(dt) {
    if (!moving) return;
    for (const l of lights) {
      l.position.x -= dt * 22;
      if (l.position.x < -w / 2) l.position.x += w;
    }
  }
  mergeStatic(scene, lights);
  return {
    scene, products: [], colliders, seats, clerk: null, turntable: null, stations: { patrons }, room: ROOM,
    exit: { x: 1e4, z: 1e4 }, animate,
    train: {
      setLed: (txt) => { ledText = txt; draw(); },
      setMoving: (m) => { moving = m; },
      // The line of the station you boarded at (the same car is reused for every ride).
      setLine: (c) => { if (c && c !== line) { line = c; accent.color.set(c); map.draw(c); draw(); } },
    },
  };
}

// The line map over each door: the line with every stop on it.
function lineMapTexture(store) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 192;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const stops = store.stops?.length ? store.stops : [];
  const draw = (line) => {
    const g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 1024, 192);
    g.fillStyle = line; g.fillRect(24, 148, 976, 14);
    const step = 960 / Math.max(1, stops.length);
    g.textAlign = 'left'; g.textBaseline = 'middle';
    stops.forEach((s, i) => {
      const x = 32 + (i + 0.5) * step;
      g.fillStyle = '#ffffff'; g.strokeStyle = line; g.lineWidth = 5;
      g.beginPath(); g.arc(x, 155, 11, 0, Math.PI * 2); g.fill(); g.stroke();
      g.save();
      g.translate(x, 134); g.rotate(-Math.PI / 3);
      g.fillStyle = '#22252b'; g.font = '700 24px system-ui, sans-serif';
      g.fillText(s.name?.ko || '', 0, 0, 132);
      g.restore();
    });
    tex.needsUpdate = true;
  };
  draw(store.line || '#00a84d');
  return { tex, draw };
}

function floorTexture(w, d) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#a9aeb5'; g.fillRect(0, 0, 128, 128);
  let r = 7;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.35)' : 'rgba(60,68,80,0.3)'; g.fillRect(rnd() * 127, rnd() * 127, 2, 2); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(w, d);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
