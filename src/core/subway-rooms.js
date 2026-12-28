// Inside the subway: the station hall (concourse, ticket gates, platform,
// screen doors, a passing train). (The train car: core/subway-car.js.) Rooms only, so this comes
// with the room builder (core/interior.js) and not in the first download;
// the street's stair exits and the shared numbers stay in core/subway.js.
import * as THREE from 'three';
import { mergeStatic } from './merge-static.js';
import { mat, glass, signMesh, signTexture, nameBoardTexture, directionSignTexture, drawRouteMap, routeLayout, routeMapSize, hallStairs, trainPhase, STAIR, DOORS, DOOR_Z, GATE_LANES, GATE_X, TRACKS } from './subway.js';

const PLAT_X = [-8.5, 25.5];
const DOOR_PITCH = 4.25, DOOR_HALF = 1.0; // screen doors: one pair every 4.25 m, as wide as the train's doors
const PSD_H = 2.5; // the screen doors' glass; the lit header is above it
const ROUTE_PILLAR_X = -1.6; // the route map pillar on the platform, facing you as you come through the gates

// ---------- The station hall ----------

// store.subway: the station's data; store.towards: { up, down } names of the
// next station each way (or null when there's nowhere to go).
export function buildStation(store, ROOM) {
  const sub = store.subway;
  const line = sub.line?.color || '#f5a200';
  const { w, d, h } = ROOM;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#2a2d33');
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb8bcc4, 2.0));
  scene.add(new THREE.AmbientLight(0xffffff, 0.5));
  const colliders = [];
  const block = (x0, z0, x1, z1) => colliders.push({ p: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]] });
  const box = (sx, sy, sz, x, y, z, m, parent = scene) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), typeof m === 'string' ? mat(m) : m);
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  };
  const sign = (tex, sw, sh, x, y, z, ry = 0) => {
    const m = signMesh(tex, sw, sh);
    m.position.set(x, y, z); m.rotation.y = ry; scene.add(m);
    return m;
  };
  const name = sub.name || {};
  const lineName = sub.line?.name || {};

  // Floor, with yellow tactile paving: dots along both platform edges and at
  // the gates and stairs, bars leading from the stairs through the gates.
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: tileTexture(w, d) })));
  const platL = PLAT_X[1] - PLAT_X[0], platC = (PLAT_X[0] + PLAT_X[1]) / 2;
  const paving = { dots: tactileTexture(true), bars: tactileTexture(false) };
  // (bars run along x; `turn` lays them along z)
  const tactile = (kind, sx, sz, x, z, turn = false) => {
    const t = paving[kind].clone(); // (shares the picture)
    t.repeat.set((turn ? sz : sx) / 0.5, (turn ? sx : sz) / 0.5);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(turn ? sz : sx, turn ? sx : sz).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: t }));
    if (turn) m.rotation.y = Math.PI / 2;
    m.position.set(x, 0.012, z);
    scene.add(m);
  };
  for (const s of [-1, 1]) tactile('dots', platL, 0.5, platC, s * (DOOR_Z - 0.7));
  {
    const feet = hallStairs(sub.exits.length).map((st) => ({ x: st.foot + 0.6, z: st.z, w: st.w }));
    const spine = -14.25, zs = feet.map((f) => f.z).concat(0), z0 = Math.min(...zs), z1 = Math.max(...zs);
    for (const f of feet) { tactile('dots', 0.5, f.w, f.x, f.z); tactile('bars', spine - 0.25 - (f.x + 0.25), 0.5, (spine + f.x) / 2, f.z); }
    tactile('bars', 0.5, z1 - z0 + 0.5, spine, (z0 + z1) / 2, true);
    tactile('bars', GATE_X - 1.55 - (spine + 0.25), 0.5, (GATE_X - 1.55 + spine + 0.25) / 2, 0);
  }
  // Ceiling: white panels with rows of long lights. It faces down, so a
  // camera above it still sees in.
  {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ map: ceilingTexture(w, d) }));
    m.position.y = h;
    scene.add(m);
    const lamp = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    const row = (x0, x1, z) => { for (let x = x0 + 1.5; x < x1; x += 3) { const l = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.22).rotateX(Math.PI / 2), lamp); l.position.set(x, h - 0.02, z); scene.add(l); } };
    for (const z of [-5, -2, 2, 5]) row(PLAT_X[0], PLAT_X[1], z);
    for (const z of [-6, -2, 2, 6]) row(-w / 2, GATE_X, z);
  }
  // Walls (inward-facing, so the camera can look in from outside), with a
  // stripe in the line colour.
  const wallTex = wallTexture();
  const wall = (len, x, z, ry, color) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(len, h + 1), color ? mat(color) : new THREE.MeshLambertMaterial({ map: wallTex(len, h + 1) }));
    m.position.set(x, (h - 1) / 2, z); m.rotation.y = ry; scene.add(m);
    if (color) return;
    const s = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.35), mat(line));
    s.position.set(x + Math.sin(ry) * 0.01, 2.2, z + Math.cos(ry) * 0.01); s.rotation.y = ry; scene.add(s);
  };
  const cw = GATE_X + w / 2; // concourse width
  wall(cw, -w / 2 + cw / 2, -d / 2, 0);
  wall(cw, -w / 2 + cw / 2, d / 2, Math.PI);
  wall(d, -w / 2, 0, Math.PI / 2);
  wall(platL + 0.5, platC, -d / 2, 0, '#3a3d44'); // tunnel walls behind the tracks
  wall(platL + 0.5, platC, d / 2, Math.PI, '#3a3d44');
  wall(d, w / 2, 0, -Math.PI / 2, '#3a3d44');
  wall(DOOR_Z * 2, w / 2 - 0.05, 0, -Math.PI / 2); // the end of the platform

  // Tracks: a sunken bed with rails, walled off from the concourse.
  for (const tr of TRACKS) {
    const z0 = Math.sign(tr.z) * DOOR_Z, z1 = Math.sign(tr.z) * d / 2;
    box(platL + 0.5, 0.1, Math.abs(z1 - z0), platC, -0.9, (z0 + z1) / 2, '#3a3d44');
    for (const off of [-0.7, 0.7]) box(platL + 0.5, 0.08, 0.08, platC, -0.8, tr.z + off, '#9aa1ab');
    block(GATE_X - 0.3, Math.min(z0, z1), w / 2, Math.max(z0, z1));
    // The end of the track zone facing the concourse: a wall with the line stripe.
    box(0.3, h, Math.abs(z1 - z0), GATE_X - 0.15, h / 2, (z0 + z1) / 2, '#d9dde3');
  }

  // Screen doors along both platform edges: a steel frame, a pair of glass
  // doors in front of each train door, a fixed pane between pairs, and a lit
  // header with the station's name and where the track goes. The name is also
  // on every door and pane, to be read from the train (as in Seoul since 2023).
  const towards = store.towards || {};
  const doors = [[], []];
  const paneM = glass(0.22), steelM = mat('#aab1bb'), darkM = mat('#2b3038');
  const doorNote = doorNameTexture(name, sub.code, line);
  const doorNo = Array.from({ length: Math.round(platL / DOOR_PITCH) }, (_, k) => doorNumberTexture(`${Math.floor(k / 4) + 1}-${(k % 4) + 1}`)); // (car-door)
  for (let t = 0; t < 2; t++) {
    const z = TRACKS[t].doorZ, s = Math.sign(z), face = s > 0 ? Math.PI : 0;
    const to = t === 0 ? towards.up : towards.down;
    const header = headerTexture(name, sub.code, line, to, t === 0 ? ['상행', 'Up'] : ['하행', 'Down']);
    const fixedW = DOOR_PITCH - DOOR_HALF * 2 - 0.24;
    const panes = []; // the fixed glass, all in one draw call
    for (let k = 0, x = PLAT_X[0] + DOOR_PITCH / 2; x < PLAT_X[1]; x += DOOR_PITCH, k++) {
      for (const e of [-1, 1]) {
        box(0.12, PSD_H, 0.2, x + e * (DOOR_HALF + 0.06), PSD_H / 2, z, steelM); // jambs
        // Half of the fixed pane on each side of the doors.
        const fx = x + e * (DOOR_HALF + 0.12 + fixedW / 4);
        box(fixedW / 2, 0.5, 0.08, fx, 0.25, z, steelM);
        panes.push(fx);
        const leaf = new THREE.Group();
        leaf.position.set(x + e * DOOR_HALF / 2, 0, z);
        scene.add(leaf);
        box(DOOR_HALF, PSD_H - 0.02, 0.04, 0, PSD_H / 2, 0, paneM, leaf);
        box(DOOR_HALF, 0.14, 0.06, 0, 0.07, 0, steelM, leaf);
        for (const q of [-1, 1]) box(0.05, PSD_H - 0.02, 0.06, q * (DOOR_HALF / 2 - 0.025), PSD_H / 2, 0, steelM, leaf);
        mergeStatic(leaf);
        const note = signMesh(doorNote, 0.62, 0.31);
        note.position.set(0, 1.5, -s * 0.035); note.rotation.y = face;
        leaf.add(note);
        doors[t].push({ pane: leaf, x0: leaf.position.x, s: e });
      }
      box(DOOR_PITCH, 0.62, 0.3, x, PSD_H + 0.31, z, darkM);
      sign(header, DOOR_PITCH - 0.1, 0.5, x, PSD_H + 0.31, z - s * 0.16, face);
      sign(doorNo[k], 0.44, 0.3, x - s * 1.72, PSD_H + 0.36, z - s * 0.165, face);
    }
    const glassy = new THREE.InstancedMesh(new THREE.BoxGeometry(fixedW / 2, PSD_H - 0.5, 0.04), paneM, panes.length), at = new THREE.Matrix4();
    panes.forEach((fx, k) => glassy.setMatrixAt(k, at.makeTranslation(fx, 0.5 + (PSD_H - 0.5) / 2, z)));
    scene.add(glassy);
    // Closed off above the header, up to the ceiling (facing the platform).
    const top = new THREE.Mesh(new THREE.PlaneGeometry(platL, h - PSD_H - 0.62), mat('#dfe2e7'));
    top.position.set(platC, (h + PSD_H + 0.62) / 2, z); top.rotation.y = face;
    scene.add(top);
  }

  // Concourse: ticket machines and the station sign on the west wall.
  const kiosk = kioskTexture();
  for (let k = 0; k < 3; k++) {
    const z = -2.2 + k * 2.2;
    box(0.6, 2.0, 1.5, -w / 2 + 0.35, 1.0, z, '#3f4754');
    sign(kiosk, 1.4, 1.87, -w / 2 + 0.66, 1.0, z, Math.PI / 2);
  }
  block(-w / 2, -3.4, -w / 2 + 0.75, 3.4);
  // Two drink vending machines against the north wall of the concourse.
  const vending = [];
  {
    const cans = ['#2b2b2b', '#c8a27a', '#f2c230', '#6b3b22', '#1fb34f', '#ff8a1c', '#7fd1ff', '#c9a15a', '#e8f4ff'];
    for (const [k, vx] of [-15.6, -14.3].entries()) {
      const vz = -d / 2 + 0.45;
      box(1.15, 1.95, 0.8, vx, 0.975, vz, k ? '#2f6fd0' : '#d8342c');
      box(0.95, 1.0, 0.04, vx, 1.35, vz + 0.41, new THREE.MeshBasicMaterial({ color: '#f7fbff' })); // lit window
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
        box(0.16, 0.24, 0.04, vx - 0.3 + c * 0.3, 1.05 + r * 0.32, vz + 0.44, new THREE.MeshBasicMaterial({ color: cans[(r * 3 + c + k * 4) % cans.length] }));
      }
      box(0.7, 0.18, 0.06, vx, 0.35, vz + 0.42, '#1b1d22'); // the slot drinks drop into
      box(0.16, 0.3, 0.05, vx + 0.42, 0.85, vz + 0.42, '#c9ced6'); // coin slot and buttons
      block(vx - 0.6, vz - 0.4, vx + 0.6, vz + 0.4);
      vending.push({ x: vx, z: vz + 0.95 });
    }
    sign(signTexture('음료 자판기', 'Drinks · 🪙 1', { line, w: 512, h: 128 }), 2.4, 0.6, -14.95, 2.35, -d / 2 + 0.03, 0);
  }
  const sep = (a, b) => (b ? `${a} · ${b}` : a); // (a station may have no line name)
  sign(signTexture(sep(`${name.ko || ''}역`, lineName.ko), sep(`${name.en || ''} Station`, lineName.en), { line, w: 768, h: 128 }), 6, 1, -w / 2 + 0.02, 2.9, 0, Math.PI / 2);

  // Gates (after a photo from Yozi, 2026-12-28): steel cabinets with sloped
  // ends, a dark card reader on top, a black screen with a green arrow to the
  // lane and an ad under it on the front, and a turnstile's bars across each
  // lane. You pay at the gate (an action) and are walked through.
  {
    const CAB = 0.6, half = CAB / 2, steelC = mat('#c9c6c2');
    const prof = new THREE.Shape([[-0.78, 0], [0.78, 0], [0.78, 0.84], [0.72, 0.88], [0.5, 1.0], [-0.5, 1.0], [-0.72, 0.88], [-0.78, 0.84]].map(([u, v]) => new THREE.Vector2(u, v)));
    const cabGeo = new THREE.ExtrudeGeometry(prof, { depth: CAB, bevelEnabled: false }).translate(0, 0, -half);
    const front = gateFrontTexture(), off = gateFrontTexture(false);
    // One cabinet on each side of every lane.
    const cabs = [GATE_LANES[0] - 0.75, ...GATE_LANES.map((lz) => lz + 0.75)];
    cabs.forEach((cz, k) => {
      const o = new THREE.Mesh(cabGeo, steelC);
      o.position.set(GATE_X, 0, cz);
      scene.add(o);
      box(1.0, 0.012, CAB - 0.06, GATE_X, 1.005, cz, '#d8d5d1');
      for (const e of [-1, 1]) {
        box(0.36, 0.05, 0.36, GATE_X + e * 0.27, 1.03, cz, '#4b4e55'); // card reader
        box(0.24, 0.012, 0.24, GATE_X + e * 0.27, 1.06, cz, '#6d727b');
        // The screen belongs to the lane on your left as you come up to it
        // (the reader is at your right hand); the one past the last lane is dark.
        const lane = e < 0 ? k > 0 : k < cabs.length - 1;
        sign(lane ? front : off, 0.36, 0.72, GATE_X + e * 0.785, 0.45, cz, e * Math.PI / 2);
      }
      block(GATE_X - 0.83, cz - half, GATE_X + 0.83, cz + half);
    });
    // Steel fences from the outer cabinets to the walls by the tracks.
    for (const e of [-1, 1]) {
      const z0 = (e < 0 ? cabs[0] : cabs[cabs.length - 1]) + e * half, len = DOOR_Z - Math.abs(z0), mid = z0 + e * len / 2;
      for (const y of [0.12, 1.0]) box(0.05, 0.05, len, GATE_X, y, mid, '#9aa1ab');
      for (let q = 0; q <= 4; q++) box(0.05, 1.0, 0.05, GATE_X, 0.5, z0 + e * (len * q) / 4, '#9aa1ab');
      box(0.02, 0.8, len, GATE_X, 0.56, mid, glass(0.3));
      block(GATE_X - 0.1, Math.min(z0, z0 + e * len), GATE_X + 0.1, Math.max(z0, z0 + e * len));
    }
    for (const lz of GATE_LANES) {
      // The turnstile on the right-hand cabinet: one bar across, two hanging back.
      const hub = lz + 0.45;
      box(0.2, 0.2, 0.06, GATE_X, 0.74, hub - 0.03, '#8b8f96');
      for (const [ang, tilt] of [[0, 0], [2.2, 0.5], [-2.2, 0.5]]) {
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, ang ? 0.42 : 0.74, 8).translate(0, ang ? -0.21 : -0.37, 0), mat('#d5d8dc'));
        arm.rotation.order = 'ZXY';
        arm.rotation.set(ang ? tilt : Math.PI / 2, 0, ang ? ang * 0.35 : 0);
        arm.position.set(GATE_X, 0.76, hub - 0.05);
        scene.add(arm);
      }
      for (const e of [-1, 1]) tactile('dots', 0.5, 0.5, GATE_X + e * 1.3, lz);
      block(GATE_X - 0.1, lz - 0.45, GATE_X + 0.1, lz + 0.45);
    }
  }

  // Up-stairs to the street along the concourse walls, with daylight at the top.
  const stairs = hallStairs(sub.exits.length);
  for (const st of stairs) {
    const n = 18, run = STAIR.len / n, rise = STAIR.rise / n;
    for (let k = 0; k < n; k++) {
      const top = (k + 1) * rise, x = st.foot + st.sgn * (k + 0.5) * run;
      box(run, top, st.w, x, top / 2, st.z, '#a7aeb8');
      box(0.06, 0.02, st.w, x - st.sgn * run / 2 + st.sgn * 0.03, top + 0.005, st.z, '#f2c230');
    }
    // A low wall that climbs with the steps on the open side (so the camera
    // can still see you), a handrail, and the daylight at the top.
    const side = st.z - Math.sign(st.z) * (st.w / 2 + 0.2);
    const prof = new THREE.Shape([[0, 0], [STAIR.len, 0], [STAIR.len, STAIR.rise + 1.0], [0, 1.0]].map(([u, v]) => new THREE.Vector2(u, v)));
    const sideWall = new THREE.Mesh(new THREE.ExtrudeGeometry(prof, { depth: 0.2, bevelEnabled: false }), mat('#d9dde3', { side: THREE.DoubleSide }));
    sideWall.scale.x = st.sgn; // climbs towards the end wall
    sideWall.position.set(st.foot, 0, side);
    scene.add(sideWall);
    block(Math.min(st.foot, st.top) - 0.5, side, Math.max(st.foot, st.top), side + 0.2);
    // Rows further in (a third or fourth exit) also need the wall on the far side.
    const far = st.z + Math.sign(st.z) * (st.w / 2);
    if (Math.abs(far) < d / 2 - 0.6) block(Math.min(st.foot, st.top) - 0.5, far, Math.max(st.foot, st.top), far + Math.sign(st.z) * 0.2);
    const rail = box(Math.hypot(STAIR.len, STAIR.rise), 0.07, 0.07, st.foot + st.sgn * STAIR.len / 2, STAIR.rise / 2 + 1.0, side + 0.1, '#5d6470');
    rail.rotation.z = st.sgn * Math.atan2(STAIR.rise, STAIR.len);
    box(0.05, 2.2, st.w, st.top + st.sgn * 0.45, STAIR.rise + 1.1, st.z, new THREE.MeshBasicMaterial({ color: '#dff2ff' }));
    // Exit sign over the foot of the stairs: "나가는 곳 1번 · Way Out".
    const n2 = sub.exits[st.i].n ?? st.i + 1;
    sign(signTexture(`나가는 곳 ${n2}번`, `Way Out · Exit ${n2}`, { num: n2, bg: '#2f3540', fg: '#ffffff' }), 2.8, 0.7, st.foot + 0.2, 3.3, st.z, Math.PI / 2);
  }

  // Platform: benches back to back down the middle (sit facing a track),
  // pillars, the station name and which way each track goes.
  const seats = [];
  for (const x of [ROUTE_PILLAR_X + 3.6, 11, 21]) { // (none between the gates and the route map: it stood in the way of reading it, Yozi 2026-12-28)
    for (const s of [-1, 1]) {
      for (const k of [0, 1, 2]) box(2.4, 0.05, 0.14, x, 0.415, s * (0.13 + k * 0.16), '#b98350'); // slats
      box(0.08, 0.39, 0.95, x + s * 1.0, 0.195, 0, '#5d6470');
    }
    for (const y of [0.62, 0.8]) box(2.4, 0.13, 0.05, x, y, 0, '#b98350');
    for (const s of [-1, 1]) box(0.05, 0.45, 0.06, x + s * 1.0, 0.65, 0, '#5d6470');
    block(x - 1.2, -0.5, x + 1.2, 0.5);
    for (const sx of [-0.6, 0.6]) {
      seats.push({ x: x + sx, z: 0.3, ry: 0, stand: [x + sx, 1.3] });
      seats.push({ x: x + sx, z: -0.3, ry: Math.PI, stand: [x + sx, -1.3] });
    }
  }
  for (const x of [5, 16]) {
    box(0.7, h, 0.7, x, h / 2, 0, '#e3e6ea');
    box(0.74, 0.25, 0.74, x, 0.125, 0, '#5d6470'); // plinth
    box(0.72, 0.16, 0.72, x, 2.1, 0, line);
    block(x - 0.35, -0.35, x + 0.35, 0.35);
  }
  for (const [t, tr] of TRACKS.entries()) {
    const s = Math.sign(tr.z);
    // Station name boards on the pillars, facing each track.
    // (Facing a board, the trains on that side run off to your right, so the
    // next station is always on the right.)
    const next = t === 0 ? towards.up : towards.down, prev = t === 0 ? towards.down : towards.up;
    const board = nameBoardTexture({ ko: name.ko || '', en: lineName.en ? `${name.en || ''} · ${lineName.en}` : name.en || '', code: sub.code, line, next, prev });
    for (const x of [5, 16]) sign(board, 3.6, 1.01, x, 2.75, s * 0.37, s > 0 ? 0 : Math.PI);
  }

  // Hanging sign where you step onto the platform: which side goes where.
  // Facing east (in from the gates) the up track (south, +z) is on the right.
  {
    const dirTxt = (t) => {
      const to = t === 0 ? towards.up : towards.down;
      const l = t === 0 ? ['상행', 'Up'] : ['하행', 'Down'];
      return to ? [`${l[0]} · ${to.ko} 방면`, `${l[1]} · for ${to.en}`] : [l[0], 'Not in service'];
    };
    const up = dirTxt(0), down = dirTxt(1);
    const sw = 7.2, sh = 0.9, sy = 3.8;
    const hang = (sx, front, back) => {
      sign(front, sw, sh, sx, sy, 0, -Math.PI / 2); // read walking east
      sign(back, sw, sh, sx + 0.04, sy, 0, Math.PI / 2); // read walking west
      for (const z of [-sw / 2 + 0.4, sw / 2 - 0.4]) box(0.04, h - sy - sh / 2, 0.04, sx + 0.02, (h + sy + sh / 2) / 2, z, '#9aa1ab');
    };
    // Just past the gates, over the platform end.
    hang(GATE_X + 2.6,
      directionSignTexture(['◀ ' + down[0], down[1]], [up[0] + ' ▶', up[1]], line),
      directionSignTexture(['◀ 나가는 곳', 'Way out · gates and stairs'], null, line));
    // In the concourse before the gates: where the trains are, and the way out.
    const upTo = towards.up, downTo = towards.down;
    hang(GATE_X - 5,
      directionSignTexture(['타는 곳 · Trains', '개찰구 지나서 · through the gates'],
        upTo ? [`상행 ${upTo.ko} · 하행 ${downTo.ko} ▶`, `Up for ${upTo.en} · Down for ${downTo.en}`] : ['▶', ''], line),
      directionSignTexture([`◀ 나가는 곳 · Exit ${sub.exits.map((e, i) => e.n ?? i + 1).join(', ')}`, '계단 위로 · stairs up to the street'], null, line));
  }

  // Route map on a slim pillar on the platform, before the first bench, a
  // board on each face along the walk. Walk up
  // to it to see it up close (subway.routeMap).
  let setSignLang, routeMap = null;
  const loop = store.loop;
  if (loop?.stops?.length > 1) {
    const px = ROUTE_PILLAR_X, pw = 1.3, pd = 0.3;
    box(pd, h, pw, px, h / 2, 0, '#d9dde3');
    block(px - pd / 2, -pw / 2, px + pd / 2, pw / 2);
    const mapC = document.createElement('canvas');
    const mapTex = new THREE.CanvasTexture(mapC);
    mapTex.colorSpace = THREE.SRGBColorSpace;
    mapTex.anisotropy = 4;
    // The map is tall (a row for every two stations): as tall as the pillar
    // allows, no wider than it.
    const ms = routeMapSize(loop.stops.length);
    const mh = Math.min(h - 1.2, 1.2 * ms.h / ms.w), mw = mh * ms.w / ms.h, my = 0.6 + mh / 2;
    for (const s of [-1, 1]) {
      box(0.04, mh + 0.08, mw + 0.08, px + s * (pd / 2 + 0.01), my, 0, '#5d6470'); // frame
      sign(mapTex, mw, mh, px + s * (pd / 2 + 0.035), my, 0, s < 0 ? -Math.PI / 2 : Math.PI / 2);
    }
    setSignLang = (lang) => {
      drawRouteMap(mapC, { stops: loop.stops, index: loop.index, lang: lang || null });
      mapTex.needsUpdate = true;
    };
    setSignLang(null);
    routeMap = { x: px, z: 0, canvas: mapC, here: routeLayout(loop.stops)[loop.index] };
  }

  // Hanging screens over the platform: this train and the next, each side.
  const boards = TRACKS.map((tr, t) => {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 176;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const z = Math.sign(tr.z) * 4.4;
    for (const x of [0.5, 13]) {
      box(0.12, 0.72, 2.0, x, 3.35, z, '#22262c');
      for (const q of [-0.7, 0.7]) box(0.04, h - 3.7, 0.04, x, (h + 3.7) / 2, z + q, '#9aa1ab');
      for (const e of [-1, 1]) sign(tex, 1.9, 0.65, x + e * 0.065, 3.35, z, e * Math.PI / 2);
    }
    const to = t === 0 ? towards.up : towards.down;
    let last = '';
    return (ph) => {
      const s = Math.ceil(ph.left), here = ph.phase === 'open';
      const txt = here ? ['도착', 'Boarding'] : ph.phase === 'in' ? ['진입 중', 'Arriving'] : [`${s}초 후`, `in ${s} s`];
      const key = txt[0];
      if (key === last) return;
      last = key;
      const g = c.getContext('2d');
      g.fillStyle = '#12161c'; g.fillRect(0, 0, 512, 176);
      g.fillStyle = line; g.fillRect(0, 0, 512, 40);
      g.textBaseline = 'middle'; g.textAlign = 'left';
      g.fillStyle = '#ffffff'; g.font = '800 24px system-ui, sans-serif';
      g.fillText(t === 0 ? '상행 Up' : '하행 Down', 18, 21);
      g.font = '800 42px system-ui, sans-serif';
      g.fillText(to ? `${to.ko} 방면` : '운행 없음', 18, 86, 300);
      g.fillStyle = '#b9c2ce'; g.font = '600 25px system-ui, sans-serif';
      g.fillText(to ? `for ${to.en}` : 'Not in service', 18, 138, 300);
      g.textAlign = 'right';
      g.fillStyle = here ? '#5be08a' : '#ffb21e'; g.font = '800 38px system-ui, sans-serif';
      g.fillText(txt[0], 494, 86, 165);
      g.font = '600 24px system-ui, sans-serif';
      g.fillText(txt[1], 494, 138, 165);
      tex.needsUpdate = true;
    };
  });

  // LED board over the gates, facing the concourse.
  const ledC = document.createElement('canvas');
  ledC.width = 512; ledC.height = 64;
  const ledTex = new THREE.CanvasTexture(ledC);
  sign(ledTex, 4, 0.5, GATE_X - 0.42, 3.0, 0, -Math.PI / 2);
  let ledLast = '';
  const drawLed = (txt) => {
    if (txt === ledLast) return;
    ledLast = txt;
    const g = ledC.getContext('2d');
    g.fillStyle = '#111'; g.fillRect(0, 0, 512, 64);
    g.fillStyle = '#ffb21e'; g.font = '700 26px system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(txt, 256, 33, 496);
    ledTex.needsUpdate = true;
  };

  // Trains: silver cars with a stripe in the line colour, clipped to the
  // platform so they appear out of the tunnel.
  const clip = [new THREE.Plane(new THREE.Vector3(1, 0, 0), -(GATE_X)), new THREE.Plane(new THREE.Vector3(-1, 0, 0), w / 2)];
  const cm = (c, o) => new THREE.MeshLambertMaterial({ color: c, clippingPlanes: clip, ...o });
  // Two cars, four doors a side each, set out like the screen doors so they
  // meet when the train stands at the platform.
  const cars = 2, gap = 0.4, carL = DOOR_PITCH * 4 - gap, trainLen = cars * carL + (cars - 1) * gap;
  const body = cm('#ccd1d8'), stripe = cm(line), win = cm('#26323d'), doorM = cm('#aeb5bf'), dark = cm('#23282f'), under = cm('#4a5059');
  const lampM = new THREE.MeshBasicMaterial({ color: '#fff4d0', clippingPlanes: clip }), destM = new THREE.MeshBasicMaterial({ color: '#ffb21e', clippingPlanes: clip });
  const trains = TRACKS.map((tr) => {
    const g = new THREE.Group();
    for (let k = 0; k < cars; k++) {
      const cx = -k * (carL + gap);
      box(carL, 2.6, 2.7, cx, 1.7, 0, body, g);
      box(carL - 0.6, 0.3, 2.3, cx, 2.95 + 0.2, 0, under, g); // roof gear
      box(carL - 0.4, 0.5, 2.3, cx, 0.2, 0, dark, g); // underframe
      box(carL + 0.01, 0.2, 2.72, cx, 2.72, 0, stripe, g);
      box(carL + 0.01, 0.12, 2.72, cx, 1.12, 0, stripe, g);
      for (const j of [-1, 0, 1]) box(DOOR_PITCH - 2.0, 0.85, 2.73, cx + j * DOOR_PITCH, 1.85, 0, win, g);
      for (const e of [-1, 1]) box(0.7, 0.85, 2.73, cx + e * (carL / 2 - 0.55), 1.85, 0, win, g);
      for (const j of [-1.5, -0.5, 0.5, 1.5]) {
        const dx = cx + j * DOOR_PITCH;
        box(1.5, 2.1, 2.74, dx, 1.45, 0, doorM, g);
        for (const e of [-1, 1]) box(0.46, 0.95, 2.75, dx + e * 0.36, 1.85, 0, win, g);
        box(0.03, 2.1, 2.755, dx, 1.45, 0, dark, g);
      }
      if (k < cars - 1) box(gap, 2.2, 2.0, cx - carL / 2 - gap / 2, 1.6, 0, dark, g);
    }
    // The cabs at both ends: a black windscreen, the line's band and lamps.
    for (const [ex, e] of [[carL / 2, 1], [carL / 2 - trainLen, -1]]) {
      box(0.06, 1.15, 2.4, ex + e * 0.02, 2.05, 0, dark, g);
      box(0.05, 0.3, 2.7, ex + e * 0.02, 1.15, 0, stripe, g);
      box(0.04, 0.2, 1.1, ex + e * 0.05, 2.45, 0, destM, g);
      for (const q of [-0.95, 0.95]) box(0.05, 0.16, 0.36, ex + e * 0.04, 0.8, q, lampM, g);
    }
    mergeStatic(g);
    g.rotation.y = tr.dir > 0 ? 0 : Math.PI; // the front leads the way
    g.position.set(0, -0.45, tr.z);
    g.visible = false;
    scene.add(g);
    // Where the front car stands so the train is centred on the platform.
    const stopX = platC + tr.dir * (trainLen / 2 - carL / 2);
    const runIn = platL + trainLen; // from out of sight to the stop
    return { g, tr, stopX, runIn };
  });

  const status = TRACKS.map(() => trainPhase(0));
  // Sounds: onSound(kind, track) for 'arrive', 'open', 'closing', 'depart'.
  // After a gap (the player was elsewhere) the phases resync silently.
  const hall = { onSound: null };
  const heard = TRACKS.map(() => null);
  let lastT = 0;
  const CLOSE_WARN = 1.6; // s before the doors shut
  function animate() {
    const now = Date.now() / 1000;
    const fresh = now - lastT < 0.5;
    lastT = now;
    let led = `${name.ko || ''}역 · ${name.en || ''} Station`;
    for (let t = 0; t < 2; t++) {
      const { g, tr, stopX, runIn } = trains[t];
      const ph = trainPhase(now, tr.offset);
      status[t] = ph;
      boards[t](ph);
      const was = heard[t];
      const key = ph.phase === 'open' && ph.left <= CLOSE_WARN ? 'closing' : ph.phase;
      heard[t] = key;
      if (fresh && was && was !== key && hall.onSound) hall.onSound({ in: 'arrive', open: 'open', closing: 'closing', out: 'depart' }[key], t);
      g.visible = true;
      if (ph.phase === 'in') g.position.x = stopX - tr.dir * runIn * (1 - ph.k) * (1 - ph.k);
      else if (ph.phase === 'open') g.position.x = stopX;
      else g.position.x = stopX + tr.dir * runIn * ph.k * ph.k;
      // Doors: open over 0.4 s, close in the last 0.4 s.
      const e = ph.phase === 'open' ? Math.min(1, (DOORS - ph.left) / 0.4, ph.left / 0.4) : 0;
      for (const dr of doors[t]) dr.pane.position.x = dr.x0 + dr.s * e * 0.95;
      if (ph.phase === 'in') led = t === 0 ? '상행 열차가 들어옵니다 · Up train arriving' : '하행 열차가 들어옵니다 · Down train arriving';
    }
    drawLed(led);
  }
  animate();
  mergeStatic(scene, [...trains.map((x) => x.g), ...doors.flat().map((x) => x.pane)]);

  return {
    scene, products: [], colliders, seats, clerk: null, turntable: null, stations: {}, room: ROOM,
    exit: { x: 1e4, z: 1e4 }, // no door: walk up the stairs
    animate, setSignLang,
    subway: Object.assign(hall, {
      stairs,
      vending,
      routeMap, // { x, z, canvas }: the route map pillar, or null
      // Track t: the doors are open now, and for how much longer (s).
      doorsOpen: (t) => (status[t].phase === 'open' && status[t].left > 0.3 ? status[t].left : 0),
      train: { get phase() { return status[0].phase; } },
    }),
  };
}


// ---------- Pictures ----------

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}
function texture(c, repeat = null) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
const seeded = (r) => () => (r = (r * 16807) % 2147483647) / 2147483647;

// Speckled stone floor tiles, 1 m, each a slightly different grey.
function tileTexture(w, d) {
  const [c, g] = canvas(256, 256), rnd = seeded(11);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const v = 196 + Math.floor(rnd() * 12);
    g.fillStyle = `rgb(${v},${v},${v - 2})`; g.fillRect(i * 64, j * 64, 64, 64);
  }
  for (let i = 0; i < 700; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.4)' : 'rgba(90,92,98,0.28)'; g.fillRect(rnd() * 255, rnd() * 255, 1.5, 1.5); }
  g.strokeStyle = 'rgba(80,84,92,0.35)'; g.lineWidth = 1.5;
  for (let v = 0; v <= 256; v += 64) { g.beginPath(); g.moveTo(0, v); g.lineTo(256, v); g.moveTo(v, 0); g.lineTo(v, 256); g.stroke(); }
  return texture(c, [w / 4, d / 4]);
}
// Yellow tactile paving, 0.5 m: dots (stop) or bars (this way).
function tactileTexture(dots) {
  const [c, g] = canvas(64, 64);
  g.fillStyle = '#efbd2b'; g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#d09a12';
  if (dots) for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { g.beginPath(); g.arc(6.4 + i * 12.8, 6.4 + j * 12.8, 3.8, 0, Math.PI * 2); g.fill(); }
  else for (let j = 0; j < 4; j++) g.fillRect(3, 5 + j * 16, 58, 6);
  g.strokeStyle = 'rgba(120,85,0,0.45)'; g.strokeRect(0, 0, 64, 64);
  return texture(c, [1, 1]);
}
// White wall panels, 1.5 × 1 m, with thin joints.
function wallTexture() {
  const [c, g] = canvas(192, 128);
  g.fillStyle = '#eef0f2'; g.fillRect(0, 0, 192, 128);
  g.strokeStyle = 'rgba(110,118,130,0.4)'; g.lineWidth = 2; g.strokeRect(0, 0, 192, 128);
  return (len, high) => texture(c, [len / 1.5, high]);
}
function ceilingTexture(w, d) {
  const [c, g] = canvas(128, 128);
  g.fillStyle = '#f1f2f4'; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(120,126,136,0.45)'; g.lineWidth = 2; g.strokeRect(0, 0, 128, 128);
  return texture(c, [w / 1.5, d / 1.5]);
}
// The name on each screen door: number in the line's colour, Korean, English.
function doorNameTexture(name, code, line) {
  const [c, g] = canvas(256, 128);
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 128);
  g.fillStyle = line; g.fillRect(0, 0, 256, 34);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#ffffff'; g.font = '800 24px system-ui, sans-serif'; g.fillText(String(code || ''), 128, 18);
  g.fillStyle = '#1d232b'; g.font = '900 44px system-ui, sans-serif'; g.fillText(name.ko || '', 128, 68, 240);
  g.fillStyle = '#4a515c'; g.font = '600 20px system-ui, sans-serif'; g.fillText(name.en || '', 128, 108, 240);
  return texture(c);
}
// The lit header over a pair of screen doors: this station, where the track
// goes (the door's number is a sign of its own, at the right end).
function headerTexture(name, code, line, to, way) {
  const [c, g] = canvas(1062, 128);
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 1062, 128);
  g.fillStyle = line; g.fillRect(0, 100, 1062, 28);
  g.textBaseline = 'middle'; g.textAlign = 'left';
  g.beginPath(); g.arc(58, 50, 38, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(58, 50, 30, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#1d232b'; g.textAlign = 'center'; g.font = '800 27px system-ui, sans-serif'; g.fillText(String(code || ''), 58, 52, 54);
  g.textAlign = 'left'; g.font = '900 50px system-ui, sans-serif'; g.fillText(name.ko || '', 112, 36, 300);
  g.fillStyle = '#4a515c'; g.font = '600 24px system-ui, sans-serif'; g.fillText(name.en || '', 114, 80, 300);
  g.textAlign = 'right';
  g.fillStyle = '#1d232b'; g.font = '800 38px system-ui, sans-serif'; g.fillText(to ? `${way[0]} · ${to.ko} 방면` : way[0], 900, 36, 450);
  g.fillStyle = '#4a515c'; g.font = '600 24px system-ui, sans-serif'; g.fillText(to ? `${way[1]} · for ${to.en}` : 'Not in service', 900, 80, 450);
  return texture(c);
}
function doorNumberTexture(txt) {
  const [c, g] = canvas(112, 76);
  g.fillStyle = '#2b3038'; g.fillRect(0, 0, 112, 76);
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '800 40px system-ui, sans-serif'; g.fillText(txt, 56, 40);
  return texture(c);
}
// A ticket and card machine's front (no real operator's marks).
function kioskTexture() {
  const [c, g] = canvas(384, 512);
  g.fillStyle = '#e9ecf0'; g.fillRect(0, 0, 384, 512);
  g.fillStyle = '#1f5fae'; g.fillRect(0, 0, 384, 92);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#ffffff'; g.font = '800 34px system-ui, sans-serif'; g.fillText('승차권 · 카드 충전', 192, 36, 360);
  g.font = '600 24px system-ui, sans-serif'; g.fillText('Tickets · Card top-up', 192, 70, 360);
  g.fillStyle = '#23303f'; g.fillRect(28, 112, 240, 190);
  g.fillStyle = '#dff0ff'; g.fillRect(38, 122, 220, 170);
  for (const [k, col] of ['#2f7fe0', '#27a35a', '#f0932b', '#8a5fd0'].entries()) { g.fillStyle = col; g.beginPath(); g.roundRect(50 + (k % 2) * 102, 134 + (k >> 1) * 76, 92, 66, 8); g.fill(); }
  g.fillStyle = '#2b3038'; g.fillRect(288, 122, 70, 14); g.fillRect(288, 170, 70, 40);
  g.fillStyle = '#5be08a'; g.fillRect(288, 146, 70, 6);
  g.fillStyle = '#2f7fe0'; g.beginPath(); g.roundRect(284, 232, 78, 64, 10); g.fill();
  g.fillStyle = '#c3c8cf'; g.fillRect(0, 330, 384, 182);
  g.fillStyle = '#2b3038'; g.beginPath(); g.roundRect(110, 360, 164, 70, 10); g.fill();
  return texture(c);
}
// The front of a gate: a black LED screen (a green arrow to the lane, or
// dark) and an ad for the game under it.
function gateFrontTexture(on = true) {
  const [c, g] = canvas(180, 360);
  g.fillStyle = '#0d1210'; g.fillRect(0, 0, 180, 360);
  if (on) {
    // Pointing down and to the left, in dots.
    const seg = (x0, y0, x1, y1) => { for (let k = 0; k <= 12; k++) for (const q of [-5, 5]) { g.beginPath(); g.arc(x0 + (x1 - x0) * k / 12 + q, y0 + (y1 - y0) * k / 12, 4.4, 0, Math.PI * 2); g.fill(); } };
    g.fillStyle = '#4dff74'; g.shadowColor = '#22ff55'; g.shadowBlur = 14;
    seg(134, 46, 50, 122); seg(50, 122, 50, 66); seg(50, 122, 112, 122);
    g.shadowBlur = 0;
  }
  g.fillStyle = '#16181d'; g.fillRect(8, 176, 164, 176);
  g.fillStyle = '#ffd52e'; g.fillRect(8, 176, 164, 38); g.fillRect(8, 318, 164, 34);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#16181d'; g.font = '900 25px system-ui, sans-serif'; g.fillText('모두서울', 90, 196, 150);
  g.font = '800 17px system-ui, sans-serif'; g.fillText('MODU SEOUL', 90, 336, 150);
  g.fillStyle = '#ffd52e'; g.font = '900 42px system-ui, sans-serif'; g.fillText('서울', 90, 246, 150); g.fillText('여행', 90, 291, 150);
  return texture(c);
}
