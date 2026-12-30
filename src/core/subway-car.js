// Inside a Seoul subway car (split from core/subway-rooms.js, and like it only
// downloaded with the rooms). After photos Yozi sent (2026-12-28): four doors
// a side, seven-seat benches between them with moulded white ends, bent steel
// poles, yellow handles on a rail over the seats, ads along the top, three
// priority seats at each corner (12 a car), and two pink seats a car for
// expectant mothers, at both ends of one middle bench.
import * as THREE from 'three';
import { mat, signMesh, signTexture } from './subway.js';
import { mergeStatic } from './merge-static.js';

export const CAR = { w: 24, d: 3.4, h: 3 };
const DOOR_W = 1.4, BENCH = 4.5, CORNER = 2.45; // 2 corners + 4 doors + 3 benches = CAR.w
const DOOR_X = [-8.85, -2.95, 2.95, 8.85], BENCH_X = [-5.9, 0, 5.9], CORNER_X = CAR.w / 2 - CORNER / 2;
const DOOR_H = 2.15, SILL = 1.0, WIN_TOP = 1.92, SEAT_Y = 0.4, SEAT_D = 0.52;
const RAIL = 1.08, RAIL_Y = 2.28; // the handles' rail: over the front of the seats
// The ordinary seats of different trains: [cloth, dots, handles, hanging
// boards]. Grey with yellow handles, blue with red ones and navy with white
// ones are from the photos; blue-grey is a shade of them. The blue and navy
// trains are the older kind, with LED boards hanging from the ceiling
// instead of screens over the doors.
const LOOKS = [['#9a9fa8', '#e9b93a', '#f2cf1d', false], ['#2f5fb8', '#5d86d2', '#a5473c', true], ['#7f8da3', '#d5dbe6', '#f2cf1d', false], ['#33487a', '#6d84b5', '#e8e9ea', true]];
const PINK = '#c21f7d', PANEL = '#eceef1', STEEL = '#c3c8cf';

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
  const steel = mat('#c9ced5');
  const lamp = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  // A bent steel pole through points [x, y, metres from the wall] on side s.
  const pole = (s, pts, rad = 0.022) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y, out]) => new THREE.Vector3(x, y, s * (d / 2 - out))), false, 'catmullrom', 0.3), 14, rad, 7), 0, 0, 0, steel);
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

  const seats = [], straps = [], cloth = {};
  const handleM = new THREE.MeshLambertMaterial({ color: LOOKS[0][2] });
  const kinds = { grey: [], pink: [], priority: [] }; // [x, side, width] of each seat
  // A wall on side s with a rounded window in it (facing in, like panel).
  const wall = (len, x, s, winW) => {
    const shape = new THREE.Shape([[-len / 2, 0], [len / 2, 0], [len / 2, h], [-len / 2, h]].map(([a, b]) => new THREE.Vector2(a, b)));
    shape.holes.push(rounded(winW, SILL, WIN_TOP, 0.13));
    add(new THREE.ShapeGeometry(shape, 5), x, 0, s * (d / 2), PANEL).rotation.y = s > 0 ? Math.PI : 0;
    const rim = new THREE.Shape(rounded(winW + 0.1, SILL - 0.05, WIN_TOP + 0.05, 0.17).getPoints(5));
    rim.holes.push(rounded(winW, SILL, WIN_TOP, 0.13));
    add(new THREE.ShapeGeometry(rim, 5), x, 0, s * (d / 2 - 0.012), '#fbfcfd').rotation.y = s > 0 ? Math.PI : 0;
  };
  const bench = (x, len, n, s, kind, winW) => {
    const cw = len / n;
    // It hangs off the wall: a steel beam under the seats, nothing on the floor.
    box(len - 0.1, 0.08, 0.3, x, 0.27, s * (d / 2 - 0.2), '#7d848e');
    for (let k = 0; k < n; k++) {
      const cx = x - len / 2 + (k + 0.5) * cw;
      kinds[kind(k)].push([cx, s, cw]);
      seats.push({ x: cx, z: s * (d / 2 - 0.3), ry: s > 0 ? Math.PI : 0, stand: [cx, s * (d / 2 - 1.1)] });
    }
    block(x - len / 2, s > 0 ? d / 2 - SEAT_D : -d / 2, x + len / 2, s > 0 ? d / 2 : -d / 2 + SEAT_D);
    wall(len, x, s, winW);
    for (const e of [-1, 1]) {
      const ex = x + e * (len / 2 - 0.03);
      const end = add(sideGeo, ex, 0, s * d / 2, '#f4f4f1'); // the moulded end
      end.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
      if (Math.abs(ex) > w / 2 - 0.1) continue; // (against the car's end wall)
      pole(s, [[ex, 1.95, 0.01], [ex, 1.93, 0.16], [ex, 1.65, 0.4], [ex, 1.1, 0.53], [ex, 0.45, 0.55]]);
      pole(s, [[ex, 0.98, 0.01], [ex, 0.96, 0.53]], 0.018);
    }
    // The rail for the handles, turned in to the wall at both ends, on white
    // brackets from the ceiling; from it two poles down to the seats' front.
    const rl = len / 2 - 0.25, out = d / 2 - RAIL;
    pole(s, [[x - rl, RAIL_Y, 0.02], [x - rl, RAIL_Y, out - 0.12], [x - rl + 0.12, RAIL_Y, out], [x + rl - 0.12, RAIL_Y, out], [x + rl, RAIL_Y, out - 0.12], [x + rl, RAIL_Y, 0.02]], 0.02);
    for (const e of n > 3 ? [-1.45, 0, 1.45] : [0]) pole2(x + e, s);
    if (n > 3) for (const e of [-1, 1]) pole(s, [[x + e * cw, RAIL_Y, out], [x + e * cw, 1.95, out + 0.1], [x + e * cw, 1.2, out + 0.06], [x + e * cw, 0.4, SEAT_D + 0.01]]);
    for (const k of [0, 1]) bar(len - 0.6, x, 2.12, s * (d / 2 - 0.12 - k * 0.14)); // luggage rack
    const m = n > 3 ? 8 : 4;
    for (let k = 0; k < m; k++) straps.push([x + (k - (m - 1) / 2) * ((2 * rl - 0.5) / (m - 1)), s * RAIL]);
  };
  const pole2 = (x, s) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[h, 0.42], [2.75, 0.45], [2.45, 0.56], [RAIL_Y, d / 2 - RAIL]].map(([y, out]) => new THREE.Vector3(x, y, s * (d / 2 - out)))), 8, 0.032, 6), 0, 0, 0, '#f4f4f1');
  // The white moulded end of a bench, seen from the side (u: out from the wall).
  const sideGeo = (() => {
    const p = new THREE.Shape();
    p.moveTo(0, 0.2); p.lineTo(0, 0.95); p.quadraticCurveTo(0.2, 0.93, 0.36, 0.72);
    p.quadraticCurveTo(0.58, 0.5, 0.57, 0.38); p.quadraticCurveTo(0.54, 0.24, 0.36, 0.2); p.lineTo(0, 0.2);
    const g = new THREE.ExtrudeGeometry(p, { depth: 0.06, bevelEnabled: false, curveSegments: 6 });
    return g.translate(0, 0, -0.03);
  })();
  for (const s of [-1, 1]) {
    // Two pink seats a car: both ends of the middle bench on one side.
    for (const x of BENCH_X) bench(x, BENCH, 7, s, (k) => (x === 0 && s > 0 && (k === 0 || k === 6) ? 'pink' : 'grey'), 2.7);
    for (const e of [-1, 1]) bench(e * CORNER_X, CORNER, 3, s, () => 'priority', 1.2);
    for (const x of DOOR_X) {
      for (const e of [-1, 1]) {
        const cx = x + e * DOOR_W / 4, lw = DOOR_W / 2;
        // Each leaf: steel round a tall window.
        panel(lw, 0.8, cx, 0.4, s, '#b4bac3');
        panel(lw, DOOR_H - 1.75, cx, (DOOR_H + 1.75) / 2, s, '#b4bac3');
        panel(0.12, 0.95, x + e * 0.06, 1.275, s, '#b4bac3');
        panel(0.12, 0.95, x + e * (lw - 0.06), 1.275, s, '#b4bac3');
        panel(0.03, DOOR_H, x + e * (lw - 0.015), DOOR_H / 2, s, '#8b929c', 0.012);
      }
      panel(0.02, DOOR_H, x, DOOR_H / 2, s, '#30343b', 0.012);
      panel(DOOR_W, h - DOOR_H, x, (h + DOOR_H) / 2, s, PANEL);
    }
  }
  // The seats: one moulded shape (a back curving into the seat), covered in
  // grey cloth with yellow dots, magenta, or the priority seats' red.
  {
    const p = new THREE.Shape();
    p.moveTo(0.02, 0.32); p.lineTo(0.02, 0.96); p.quadraticCurveTo(0.07, 0.98, 0.09, 0.93);
    p.lineTo(0.13, 0.52); p.quadraticCurveTo(0.15, SEAT_Y + 0.005, 0.24, SEAT_Y);
    p.lineTo(0.47, SEAT_Y); p.quadraticCurveTo(SEAT_D, SEAT_Y - 0.01, SEAT_D, 0.35); p.lineTo(0.48, 0.32); p.lineTo(0.02, 0.32);
    const geo = new THREE.ExtrudeGeometry(p, { depth: 1, bevelEnabled: false, curveSegments: 5 }).translate(0, 0, -0.5);
    const at = new THREE.Object3D();
    for (const [kind, list] of Object.entries(kinds)) {
      const o = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ map: (cloth[kind] = clothTexture(kind)).tex }), list.length);
      list.forEach(([x, s, cw], k) => {
        at.position.set(x, 0, s * d / 2);
        at.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
        at.scale.set(1, 1, cw - 0.014);
        at.updateMatrix();
        o.setMatrixAt(k, at.matrix);
      });
      scene.add(o);
    }
  }
  // Handles: a band and a three-cornered grip, in two draw calls.
  {
    const band = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.24, 0.016), handleM, straps.length);
    const grip = new THREE.InstancedMesh(new THREE.TorusGeometry(0.085, 0.016, 6, 3).rotateZ(Math.PI / 2), handleM, straps.length);
    const m = new THREE.Matrix4();
    straps.forEach(([x, z], k) => {
      band.setMatrixAt(k, m.makeTranslation(x, RAIL_Y - 0.12, z));
      grip.setMatrixAt(k, m.makeTranslation(x, RAIL_Y - 0.31, z));
    });
    scene.add(band, grip);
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

  // Signs, ads (the game's own) along the top, and the line map over each door.
  const sign = (tex, sw, sh, x, y, s, off = 0.02, tilt = 0) => {
    const m = signMesh(tex, sw, sh);
    m.position.set(x, y, s * (d / 2 - off));
    m.rotation.set(tilt, s > 0 ? Math.PI : 0, 0, 'YXZ');
    scene.add(m);
    return m;
  };
  const prio = signTexture('교통약자석', 'Priority seats', { bg: '#a3474f', fg: '#ffffff', w: 384, h: 96 });
  const band = adTexture(1536, 160, ADS), poster = adTexture(256, 208, ADS.slice(0, 1)), poster2 = adTexture(256, 208, ADS.slice(1, 2));
  const mom = momTexture(false), momFloor = momTexture(true);
  const map = lineMapTexture(store);
  for (const s of [-1, 1]) {
    for (const x of BENCH_X) {
      sign(band, BENCH - 0.1, 0.46, x, 2.64, s, 0.13, 0.35);
      for (const e of [-1, 1]) {
        const ax = x + e * (BENCH / 2 - 0.44);
        panel(0.66, 0.54, ax, 1.7, s, '#aeb4bd', 0.012);
        sign(e * s > 0 ? poster : poster2, 0.6, 0.48, ax, 1.7, s);
      }
    }
    for (const e of [-1, 1]) sign(prio, 1.1, 0.275, e * CORNER_X, 2.6, s, 0.1, 0.35);
    for (const x of DOOR_X) sign(map.tex, 1.3, 0.244, x, 2.3, s);
  }
  for (const e of [-1, 1]) {
    sign(mom, 0.6, 0.4, e * (BENCH / 2 - 0.44), 1.21, 1);
    const f = signMesh(momFloor, 0.62, 0.42);
    f.rotation.set(-Math.PI / 2, 0, Math.PI); f.position.set(e * (BENCH / 2 - 0.32), 0.008, d / 2 - 0.85);
    scene.add(f);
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
  for (const [x, z, ry, act] of [[-3.3, 0.7, -Math.PI / 2, null], [3.3, -0.7, Math.PI / 2, 'listen']]) {
    patrons.push({ x, z, ry, act });
    block(x - 0.25, z - 0.25, x + 0.25, z + 0.25);
  }

  // Tunnel lights streaming past the windows while the train moves.
  const lights = [], lightM = new THREE.MeshBasicMaterial({ color: '#ffd28a' });
  for (let k = 0; k < 6; k++) for (const s of [-1, 1]) lights.push(box(0.7, 0.1, 0.05, -w / 2 + k * (w / 6), 1.7, s * (d / 2 + 0.75), lightM));

  // The LED strip over both end doors, and six screens (three a side, over the doors' line maps): next stop.
  const canvasTex = (cw, ch) => {
    const c = document.createElement('canvas');
    c.width = cw; c.height = ch;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return { c, g: c.getContext('2d'), t };
  };
  const led = canvasTex(768, 64), lcd = canvasTex(640, 200), bezel = canvasTex(4, 4), screens = [];
  bezel.g.fillStyle = '#22262c'; bezel.g.fillRect(0, 0, 4, 4);
  // The boards hanging over the aisle, read from both ways: a small picture
  // and an LED panel. Coming into a station it says which side to get off.
  const hung = new THREE.Group();
  const boards = [-1, 1].map((look) => ({ look, ...canvasTex(640, 176) })); // look: which way along x its reader faces
  for (const x of [-5.9, 0, 5.9]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.4, 1.4), mat('#17191d'));
    b.position.set(x, 2.68, 0);
    hung.add(b);
    for (const q of [-0.5, 0.5]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.05), steel); r.position.set(x, 2.94, q); hung.add(r); }
    for (const { look, t } of boards) {
      const m = signMesh(t, 1.32, 0.363);
      m.position.set(x - look * 0.085, 2.68, 0);
      m.rotation.y = -look * Math.PI / 2;
      hung.add(m);
    }
  }
  mergeStatic(hung);
  hung.visible = false;
  scene.add(hung);
  for (const s of [-1, 1]) {
    const m = signMesh(led.t, 2.4, 0.2);
    m.position.set(s * (w / 2 - 0.05), 2.45, 0);
    m.rotation.y = -s * Math.PI / 2;
    scene.add(m);
    for (const x of DOOR_X) {
      if (x === s * DOOR_X[3]) continue;
      screens.push(sign(bezel.t, 1.24, 0.42, x, 2.67, s, 0.03), sign(lcd.t, 1.18, 0.37, x, 2.67, s, 0.04));
    }
  }
  let arriving = false, dir = 1; // dir: which way along x the train runs (the platform is on its left)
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
    if (!hung.visible) return;
    for (const { look, g: b, t } of boards) {
      b.fillStyle = '#08090b'; b.fillRect(0, 0, 640, 176);
      b.fillStyle = ADS[0][0]; b.fillRect(10, 14, 176, 148);
      b.textAlign = 'center'; b.textBaseline = 'middle';
      b.fillStyle = '#ffffff'; b.font = '900 34px system-ui, sans-serif'; b.fillText('모두서울', 98, 78, 160);
      b.font = '700 18px system-ui, sans-serif'; b.fillText('MODU SEOUL', 98, 114, 160);
      if (arriving) {
        const left = look === dir, a = left ? '◀ ' : '', z = left ? '' : ' ▶';
        b.fillStyle = '#5dff5a'; b.font = '800 58px system-ui, sans-serif'; b.fillText(`${a}내리실 문${z}`, 414, 58, 420);
        b.fillStyle = '#ff7a2e'; b.font = '800 44px system-ui, sans-serif'; b.fillText(`${a}EXIT${z}`, 414, 126, 420);
      } else { b.fillStyle = '#5dff5a'; b.font = '800 48px system-ui, sans-serif'; b.fillText(ledText, 414, 90, 420); }
      b.fillStyle = 'rgba(8,9,11,0.55)'; // the gaps between the LEDs
      for (let q = 196; q < 640; q += 5) b.fillRect(q, 0, 1.4, 176);
      for (let q = 0; q < 176; q += 5) b.fillRect(196, q, 444, 1.4);
      t.needsUpdate = true;
    }
  };
  draw();

  let moving = false;
  function animate(dt) {
    if (!moving) return;
    for (const l of lights) {
      l.position.x -= dir * dt * 22;
      if (Math.abs(l.position.x) > w / 2) l.position.x = -Math.sign(l.position.x) * w / 2;
    }
  }
  mergeStatic(scene, [...lights, hung]);
  return {
    scene, products: [], colliders, seats, clerk: null, turntable: null, stations: { patrons }, room: ROOM,
    exit: { x: 1e4, z: 1e4 }, animate,
    train: {
      setLed: (txt, soon = false) => { ledText = txt; arriving = soon; draw(); },
      setDir: (v) => { dir = v; },
      // Which of the LOOKS this train has.
      setSeats: (n) => {
        const [base, dots, handles, boardsUp] = LOOKS[n % LOOKS.length];
        cloth.grey.draw(base, dots);
        handleM.color.set(handles);
        hung.visible = boardsUp;
        for (const o of screens) o.visible = !boardsUp;
        draw();
      },
      setMoving: (m) => { moving = m; },
      // The line of the station you boarded at (the same car is reused for every ride).
      setLine: (c) => { if (c && c !== line) { line = c; map.draw(c); draw(); } },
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
  g.fillStyle = '#989da3'; g.fillRect(0, 0, 128, 128);
  let r = 7;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(60,68,80,0.16)'; g.fillRect(rnd() * 127, rnd() * 127, 2, 2); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(w, d);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// A rounded window's outline, centred on x = 0.
function rounded(width, y0, y1, r) {
  const p = new THREE.Path(), x = width / 2;
  p.moveTo(-x + r, y0); p.lineTo(x - r, y0); p.quadraticCurveTo(x, y0, x, y0 + r);
  p.lineTo(x, y1 - r); p.quadraticCurveTo(x, y1, x - r, y1);
  p.lineTo(-x + r, y1); p.quadraticCurveTo(-x, y1, -x, y1 - r);
  p.lineTo(-x, y0 + r); p.quadraticCurveTo(-x, y0, -x + r, y0);
  return p;
}

function canvasOf(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return [t, c.getContext('2d')];
}

// Seat cloth, 0.5 m a tile. draw(base, dots) recolours it (the ordinary seats).
function clothTexture(kind) {
  const [t, g] = canvasOf(128, 128);
  const draw = (base, dots) => {
    let r = 23;
    const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    g.fillStyle = base; g.fillRect(0, 0, 128, 128);
    if (kind === 'grey') {
      g.fillStyle = 'rgba(255,255,255,0.10)';
      for (let i = 0; i < 60; i++) g.fillRect(rnd() * 124, rnd() * 124, 4, 4);
      g.fillStyle = dots;
      for (let i = 0; i < 13; i++) { g.beginPath(); g.arc(6 + rnd() * 116, 6 + rnd() * 116, 2.4, 0, Math.PI * 2); g.fill(); }
    } else {
      g.fillStyle = dots;
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) g.fillRect(i * 21.3 + (j % 2 ? 14 : 4), j * 21.3 + 6, 4, 9);
    }
    t.needsUpdate = true;
  };
  draw(...{ grey: LOOKS[0], pink: [PINK, 'rgba(255,190,226,0.55)'], priority: ['#a3474f', 'rgba(255,225,215,0.28)'] }[kind]);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  return { tex: t, draw };
}

// The game's own ads: [background, title, line below, title colour].
const ADS = [
  ['#d6246e', '모두서울', "MODU SEOUL · Let's all meet in Seoul", '#ffffff'],
  ['#2b4fc4', '친구랑 타면 두 배 재밌다', 'Better with a friend', '#ffe14d'],
  ['#f0a21c', '오늘은 어느 역에 내릴까?', 'Where to today?', '#3a2400'],
];
function adTexture(w, h, ads) {
  const [t, g] = canvasOf(w, h), aw = w / ads.length;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  ads.forEach(([bg, title, sub, ink], i) => {
    const x = i * aw;
    g.fillStyle = bg; g.fillRect(x, 0, aw, h);
    g.fillStyle = 'rgba(255,255,255,0.14)';
    g.beginPath(); g.arc(x + aw * 0.9, h * 0.1, h * 0.5, 0, Math.PI * 2); g.arc(x + aw * 0.06, h, h * 0.34, 0, Math.PI * 2); g.fill();
    g.fillStyle = ink; g.font = `900 ${Math.min(h * 0.32, aw * 0.13)}px system-ui, sans-serif`; g.fillText(title, x + aw / 2, h * 0.4, aw * 0.9);
    g.fillStyle = '#ffffff'; g.font = `700 ${Math.min(h * 0.17, aw * 0.075)}px system-ui, sans-serif`; g.fillText(sub, x + aw / 2, h * 0.75, aw * 0.9);
  });
  return t;
}

// The pink notices at the expectant mothers' seats: on the wall and the floor.
function momTexture(floor) {
  const [t, g] = canvasOf(240, 160);
  g.fillStyle = floor ? '#e0307f' : '#cdb3b8'; g.fillRect(0, 0, 240, 160);
  if (!floor) { g.fillStyle = PINK; g.beginPath(); g.arc(120, 62, 52, 0, Math.PI * 2); g.fill(); g.beginPath(); g.roundRect(14, 100, 212, 50, 10); g.fill(); }
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (floor) { g.font = '900 34px system-ui, sans-serif'; g.fillText('임산부 먼저', 120, 62, 220); g.font = '700 19px system-ui, sans-serif'; g.fillText('For expectant mothers', 120, 108, 220); return t; }
  // A plain figure with a round tummy and a heart.
  g.beginPath(); g.arc(114, 32, 10, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.roundRect(105, 45, 17, 46, 8); g.fill();
  g.beginPath(); g.arc(124, 64, 14, 0, Math.PI * 2); g.fill();
  g.fillStyle = PINK; g.font = '900 17px system-ui, sans-serif'; g.fillText('♥', 126, 65);
  g.fillStyle = '#ffffff'; g.font = '900 27px system-ui, sans-serif'; g.fillText('임산부 배려석', 120, 117, 200);
  g.font = '600 14px system-ui, sans-serif'; g.fillText('For expectant mothers', 120, 139, 200);
  return t;
}
