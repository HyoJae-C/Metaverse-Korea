// The claw machine itself (ui/claw3d-ui.js): cabinet, glass, lights, rails and
// the claw, built round the pit of core/claw3d.js. One unit is about 10 cm.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PIT, CHUTE, SLOPE, FINGER, FINGER_TURN } from '../core/claw3d.js';

export const TRAP = 4.6; // the ten-second machine's trapdoor, square
const W = PIT.w, D = PIT.d, H = PIT.h;
const paint = (w, h, draw) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};
const boxAt = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const star = (c, x, y, r) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, q = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); };

// count: the ten-second machine instead (ui/count-ui.js): a trapdoor and a clock, no claw.
// count: the ten-second machine. bed: 'bars' | 'stack' | 'push' | 'cut', whose insides are ui/claw-beds.js's; arm: it has a claw.
export function buildMachine(scene, low, { count = false, bed = null, arm = !count, name = count ? '10초 뽑기' : '인형뽑기' } = {}) {
  const std = (color, more) => new THREE.MeshStandardMaterial({ color, roughness: 0.35, ...more });
  const add = (geo, m, shadow = false) => { const o = new THREE.Mesh(Array.isArray(geo) ? mergeGeometries(geo) : geo, m); o.receiveShadow = true; o.castShadow = shadow; scene.add(o); return o; };
  const pink = std('#ff1f7a', { roughness: 0.22 }), yellow = std('#ffc800', { roughness: 0.25 }), chrome = std('#f4f7ff', { metalness: 1, roughness: 0.16 });
  const glow = (c, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) });

  // Inside: a candy-striped floor (open over the chute) and a starry back wall.
  const rays = paint(512, 512, (c, w, h) => {
    c.fillStyle = '#00b7ff'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#19d3ff';
    for (let i = -8; i < 16; i += 2) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64 + 64, 0); c.lineTo(i * 64 + 64 + 512, h); c.lineTo(i * 64 + 512, h); c.fill(); }
  });
  const floorMat = new THREE.MeshStandardMaterial({ map: rays, roughness: 0.6 });
  const doors = [];
  if (bed) { /* (ui/claw-beds.js lays its own) */ } else if (count) {
    const T = TRAP / 2;
    add([-1, 1].flatMap((s) => [boxAt(W, 0.1, D / 2 - T, 0, -0.05, s * (D / 2 + T) / 2), boxAt(W / 2 - T, 0.1, TRAP, s * (W / 2 + T) / 2, -0.05, 0)]), floorMat);
    for (const s of [-1, 1]) { const o = add(boxAt(T, 0.12, TRAP, -s * T / 2, 0, 0), s < 0 ? yellow : std('#ff2020')); o.position.set(s * T, -0.06, 0); doors.push(o); }
    add(new THREE.PlaneGeometry(TRAP, TRAP).rotateX(-Math.PI / 2).translate(0, -0.085, 0), glow('#16003a')); // (the dark below)
  } else add([boxAt(W / 2 - CHUTE.x, 0.1, D, (CHUTE.x + W / 2) / 2, -0.05, 0), boxAt(CHUTE.x + W / 2, 0.1, CHUTE.z + D / 2, (CHUTE.x - W / 2) / 2, -0.05, (CHUTE.z - D / 2) / 2)], floorMat);
  if (!count && !bed) { // the slopes along the glass
    const slope = (len, turn, x, z) => new THREE.PlaneGeometry(len, SLOPE * Math.SQRT2).rotateX(-Math.PI / 4).rotateY(turn).translate(x, SLOPE / 2, z);
    const e = SLOPE / 2;
    add([slope(W, 0, 0, -D / 2 + e), slope(D, -Math.PI / 2, W / 2 - e, 0), slope(CHUTE.z + D / 2, Math.PI / 2, -W / 2 + e, (CHUTE.z - D / 2) / 2), slope(W / 2 - CHUTE.x, Math.PI, (CHUTE.x + W / 2) / 2, D / 2 - e)], std('#8a2bff', { roughness: 0.3 }));
  }
  const wall = paint(1024, 1024, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#5b17e8'); g.addColorStop(0.55, '#b414e0'); g.addColorStop(1, '#ff2f8e');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.globalAlpha = 0.13; c.fillStyle = '#fff';
    for (let i = 0; i < 24; i += 2) { const a = (i / 24) * Math.PI * 2, b = ((i + 1) / 24) * Math.PI * 2; c.beginPath(); c.moveTo(w / 2, h * 0.42); c.lineTo(w / 2 + Math.cos(a) * 1200, h * 0.42 + Math.sin(a) * 1200); c.lineTo(w / 2 + Math.cos(b) * 1200, h * 0.42 + Math.sin(b) * 1200); c.fill(); }
    c.globalAlpha = 1;
    [[130, 160, 46, '#ffe100'], [880, 230, 60, '#19e6ff'], [240, 420, 28, '#ffffff'], [790, 480, 34, '#ffe100'], [110, 600, 40, '#19e6ff'], [920, 700, 30, '#fff']].forEach(([x, y, r, k]) => { c.fillStyle = k; star(c, x, y, r); });
    c.textAlign = 'center'; c.font = '900 150px "Black Han Sans", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif'; c.lineJoin = 'round';
    if (!count) ['모두', '뽑기'].forEach((s, i) => { c.lineWidth = 34; c.strokeStyle = '#3a0a86'; c.strokeText(s, w / 2, 300 + i * 165); c.fillStyle = i ? '#19e6ff' : '#ffe100'; c.fillText(s, w / 2, 300 + i * 165); });
  });
  add(new THREE.PlaneGeometry(W, H + 0.4).translate(0, H / 2, -D / 2 + 0.005), new THREE.MeshStandardMaterial({ map: wall, roughness: 0.5, emissive: '#ffffff', emissiveMap: wall, emissiveIntensity: 0.25 }));

  // The chute: clear walls with a bright rim, a dark hole and a glowing arrow.
  const clear = new THREE.MeshStandardMaterial({ color: '#c9f4ff', transparent: true, opacity: 0.22, roughness: 0.05, depthWrite: false });
  const cw = CHUTE.x + W / 2, cd = D / 2 - CHUTE.z, cx = CHUTE.x - cw / 2, cz = CHUTE.z + cd / 2;
  if (!count && !bed) {
  const pane = add([boxAt(0.07, CHUTE.h, cd, CHUTE.x, CHUTE.h / 2, cz), boxAt(cw, CHUTE.h, 0.07, cx, CHUTE.h / 2, CHUTE.z)], clear);
  pane.receiveShadow = false; pane.renderOrder = 2;
  add([boxAt(0.13, 0.12, cd, CHUTE.x, CHUTE.h, cz), boxAt(cw + 0.06, 0.12, 0.13, cx + 0.03, CHUTE.h, CHUTE.z)], glow('#ffe100', 1.1));
  add([boxAt(0.06, 2.6, cd, CHUTE.x, -1.35, cz), boxAt(cw, 2.6, 0.06, cx, -1.35, CHUTE.z), boxAt(cw, 0.06, cd, cx, -2.6, cz)], std('#3b1170', { roughness: 0.8 }));
  }

  // The cabinet: base, corner posts, roof and sign.
  const bw = W + 0.9, bd = D + 0.9;
  if (bed) { // hollow: a prize box all the way across, open to look into
    add([-1, 1].map((s) => boxAt(0.45, 3.1, bd, s * (W / 2 + 0.225), -1.65, 0)).concat(boxAt(W, 3.1, 0.45, 0, -1.65, -D / 2 - 0.225), boxAt(bw, 2.4, bd, 0, -4.4, 0), boxAt(W, 0.6, 0.4, 0, -0.4, bd / 2 - 0.2)), pink);
    add([-1, 1].map((s) => boxAt(0.06, 3, D, s * (W / 2 - 0.03), -1.55, 0)).concat(boxAt(W, 3, 0.06, 0, -1.55, -D / 2 + 0.03), boxAt(W, 0.06, D, 0, -3, 0)), std('#3b1170', { roughness: 0.8 }));
  } else add([boxAt(bw - cw - 0.45, 3.1, bd, cw / 2 + 0.225, -1.65, 0), boxAt(cw + 0.45, 3.1, bd - cd - 0.45, -bw / 2 + (cw + 0.45) / 2, -1.65, -(cd + 0.45) / 2), boxAt(bw, 2.4, bd, 0, -4.4, 0),
    boxAt(cw + 0.45, 0.75, 0.4, -bw / 2 + (cw + 0.45) / 2, -0.475, bd / 2 - 0.2), boxAt(0.4, 3.1, cd + 0.45, -bw / 2 + 0.2, -1.65, bd / 2 - (cd + 0.45) / 2)], pink);
  add([-1, 1].flatMap((x) => [-1, 1].map((z) => boxAt(0.4, H + 0.7, 0.4, x * (W / 2 + 0.24), H / 2, z * (D / 2 + 0.24)))), yellow, true);
  add(boxAt(bw + 0.2, 0.5, bd + 0.2, 0, H + 0.6, 0), pink);
  add(boxAt(bw + 0.24, 0.16, bd + 0.24, 0, H + 0.3, 0), yellow);
  add([boxAt(bw + 0.1, 0.12, 0.1, 0, 0, bd / 2), boxAt(0.1, 0.12, bd, bw / 2, 0, 0), boxAt(0.1, 0.12, bd, -bw / 2, 0, 0)], yellow);

  const sign = paint(1024, 300, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#6a11ff'); g.addColorStop(0.5, '#ff1493'); g.addColorStop(1, '#ff7a00');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 190px "Black Han Sans", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif'; c.lineJoin = 'round';
    c.lineWidth = 40; c.strokeStyle = '#38007a'; c.strokeText(name, w / 2, h / 2 + 8);
    c.lineWidth = 16; c.strokeStyle = '#ffffff'; c.strokeText(name, w / 2, h / 2 + 8);
    c.fillStyle = '#ffd900'; c.fillText(name, w / 2, h / 2 + 8);
  });
  add(boxAt(bw + 0.2, 2.2, 1, 0, H + 1.95, D / 2), pink);
  add(new THREE.PlaneGeometry(bw - 0.35, 1.8).translate(0, H + 1.95, D / 2 + 0.51), new THREE.MeshBasicMaterial({ map: sign }));

  // Running bulbs round the sign and up the front posts.
  const at = [];
  for (let i = 0; i < 22; i++) for (const y of [H + 0.95, H + 2.95]) at.push([-bw / 2 + 0.05 + (i * (bw - 0.1)) / 21, y, D / 2 + 0.55]);
  for (let i = 0; i < 16; i++) for (const s of [-1, 1]) at.push([s * (W / 2 + 0.24), 0.25 + i * 0.42, D / 2 + 0.47]);
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial(), at.length), M = new THREE.Matrix4();
  at.forEach((p, i) => { bulbs.setMatrixAt(i, M.makeTranslation(...p)); bulbs.setColorAt(i, new THREE.Color('#fff')); });
  scene.add(bulbs);
  // Neon tubes along the inside corners.
  const tube = (c, x) => add([boxAt(0.09, H, 0.09, x, H / 2, -D / 2 + 0.09)], glow(c, 1.2));
  tube('#19e6ff', -W / 2 + 0.08); tube('#19e6ff', W / 2 - 0.08);

  // The front: control shelf with a stick and a button that really move, the prize door.
  add([boxAt(W - 2.6, 0.35, 1.1, 1.1, -0.75, bd / 2 + 0.5)], std('#6a11ff', { roughness: 0.3 }));
  const bx = count ? 1.1 : 2.2, bk = count ? 1.7 : 1; // (its only control, so a big one)
  const stick = new THREE.Group();
  stick.visible = arm || bed === 'push';
  stick.add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.75, 10).translate(0, 0.37, 0), chrome), new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 14).translate(0, 0.82, 0), std('#ffe100', { roughness: 0.15 })));
  stick.position.set(0.1, -0.6, bd / 2 + 0.55);
  scene.add(stick);
  add(new THREE.CylinderGeometry(0.42 * bk, 0.46 * bk, 0.14, 28).translate(bx, -0.52, bd / 2 + 0.55), chrome);
  const button = add(new THREE.CylinderGeometry(0.33 * bk, 0.33 * bk, 0.22, 28).translate(bx, -0.38, bd / 2 + 0.55), std('#ff2020', { emissive: '#ff0000', emissiveIntensity: 0.5, roughness: 0.2 }));
  if (bed) {
    const door = add(boxAt(W, 2.2, 0.06, 0, -1.85, bd / 2), clear);
    door.receiveShadow = false; door.renderOrder = 4;
    add([boxAt(W, 0.12, 0.16, 0, -0.72, bd / 2), boxAt(W, 0.12, 0.16, 0, -3, bd / 2)], glow('#19e6ff', 1.1));
  } else {
  add([boxAt(cw - 0.1, 1.7, 0.08, cx, -1.85, bd / 2)], std('#2a0a52', { transparent: true, opacity: 0.55, roughness: 0.1 }));
  add([boxAt(cw + 0.1, 0.12, 0.16, cx, -0.95, bd / 2), boxAt(cw + 0.1, 0.12, 0.16, cx, -2.75, bd / 2), boxAt(0.12, 1.9, 0.16, cx - cw / 2, -1.85, bd / 2), boxAt(0.12, 1.9, 0.16, cx + cw / 2, -1.85, bd / 2)], glow('#19e6ff', 1.1));

  }

  // Glass: hardly there, with slanting streaks of light.
  const shine = paint(256, 256, (c) => { c.fillStyle = '#fff'; for (const [x, w, a] of [[30, 34, 0.8], [80, 12, 0.6], [190, 22, 0.5]]) { c.globalAlpha = a; c.beginPath(); c.moveTo(x + 60, 0); c.lineTo(x + 60 + w, 0); c.lineTo(x + w - 60, 256); c.lineTo(x - 60, 256); c.fill(); } });
  shine.wrapS = THREE.RepeatWrapping;
  const glass = new THREE.MeshBasicMaterial({ map: shine, transparent: true, opacity: 0.055, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const g = add([new THREE.PlaneGeometry(W, H).translate(0, H / 2, D / 2 + 0.2), new THREE.PlaneGeometry(D, H).rotateY(Math.PI / 2).translate(W / 2 + 0.2, H / 2, 0), new THREE.PlaneGeometry(D, H).rotateY(-Math.PI / 2).translate(-W / 2 - 0.2, H / 2, 0)], glass);
  g.receiveShadow = false; g.renderOrder = 5;

  // The rest of the arcade: a shiny floor and dim neighbours with lit windows.
  add(new THREE.PlaneGeometry(90, 60).rotateX(-Math.PI / 2).translate(0, -5.6, 0), std('#2b0f63', { roughness: 0.3, metalness: 0.3 }));
  const front = (a, b) => paint(256, 512, (c, w, h) => {
    c.fillStyle = a; c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffe9a8'; c.fillRect(20, 14, w - 40, 62);
    const q = c.createLinearGradient(0, 90, 0, 320); q.addColorStop(0, '#ffffff'); q.addColorStop(1, b); c.fillStyle = q; c.fillRect(20, 92, w - 40, 226);
    ['#ff3d7f', '#ffd400', '#27d3a8', '#ff8a12', '#2f7bff', '#ffffff', '#ff8fc4'].forEach((k, i) => { c.fillStyle = k; c.beginPath(); c.arc(44 + i * 28, 288 - (i % 2) * 22, 25, 0, 7); c.fill(); });
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(20, 380, 90, 80);
  });
  const others = [];
  [['#0a5cff', '#8fd8ff'], ['#ff7a00', '#ffd08a'], ['#00b38a', '#a9ffe4'], ['#8a1fff', '#e3b8ff']].forEach(([a, b], i) => {
    const x = (i < 2 ? -1 : 1) * (9.6 + (i % 2) * 8.8), o = new THREE.Mesh(new THREE.BoxGeometry(7.8, 14.6, 6), [0, 1, 2, 3, 4, 5].map((k) => (k === 4 ? new THREE.MeshBasicMaterial({ map: front(a, b), color: '#b9b4c8' }) : std(a))));
    o.position.set(x, 1.7, -2.2);
    scene.add(o);
    others.push(o);
  });

  // Light: a white lamp in the roof that casts the shadows, colour from the sides.
  scene.add(new THREE.HemisphereLight('#ffffff', '#ff5fb0', 0.45));
  const lamp = new THREE.SpotLight('#ffffff', 270, 22, 0.75, 0.5, 2);
  lamp.position.set(0.6, H + 3.6, 1.6);
  lamp.target.position.set(0, 0, 0);
  lamp.castShadow = !low;
  lamp.shadow.mapSize.set(1024, 1024);
  lamp.shadow.camera.near = 4; lamp.shadow.camera.far = 14;
  lamp.shadow.bias = -0.0008; lamp.shadow.normalBias = 0.03; lamp.shadow.radius = 5;
  scene.add(lamp, lamp.target);
  const key = new THREE.DirectionalLight('#fff4e0', 0.85);
  key.position.set(-3, 6, 12);
  scene.add(key);

  // Rails, carriage, cable, claw.
  add([boxAt(0.16, 0.2, D, -W / 2 + 0.2, H - 0.05, 0), boxAt(0.16, 0.2, D, W / 2 - 0.2, H - 0.05, 0)], chrome);
  const beam = add([boxAt(W - 0.3, 0.16, 0.14, 0, H - 0.05, -0.3), boxAt(W - 0.3, 0.16, 0.14, 0, H - 0.05, 0.3)], chrome);
  const cart = add(boxAt(0.95, 0.42, 0.95, 0, H, 0), yellow);
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1, 8).translate(0, 0.5, 0), std('#2a2140', { roughness: 0.6 }));
  const coil = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.03, 6, 14), chrome);
  const claw = new THREE.Group();
  const hub = new THREE.Mesh(mergeGeometries([new THREE.CylinderGeometry(0.2, 0.42, 0.34, 28).translate(0, 0.2, 0), new THREE.CylinderGeometry(0.42, 0.36, 0.24, 28).translate(0, -0.06, 0), new THREE.CylinderGeometry(0.17, 0.2, 0.4, 20).translate(0, 0.5, 0)]), chrome);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.435, 0.435, 0.09, 28).translate(0, 0.04, 0), glow('#ff1f7a', 1.1));
  hub.castShadow = true;
  claw.add(hub, band);
  // A finger: a bent flat bar along FINGER.pts, broad at the tip.
  const [pu, pv] = FINGER.pivot, path = new THREE.CatmullRomCurve3(FINGER.pts.map(([u, v]) => new THREE.Vector3(u - pu, v - pv, 0)), false, 'catmullrom', 0.25);
  const bar = new THREE.BoxGeometry(1, 0.1, 0.2, 26, 1, 1), P = bar.attributes.position, o = new THREE.Vector3(), t = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) {
    const k = P.getX(i) + 0.5, wide = k > 0.7 ? 1 + (k - 0.7) * 2.6 : 1;
    path.getPoint(k, o); path.getTangent(k, t);
    P.setXYZ(i, o.x - t.y * P.getY(i), o.y + t.x * P.getY(i), P.getZ(i) * wide);
  }
  bar.computeVertexNormals();
  const fingers = FINGER_TURN.map((a) => {
    const root = new THREE.Group(), f = new THREE.Mesh(bar, chrome), pin = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.3, 12).rotateX(Math.PI / 2), yellow);
    f.castShadow = true;
    root.rotation.y = -a;
    f.position.set(pu, pv, 0); pin.position.copy(f.position);
    root.add(f, pin);
    claw.add(root);
    return f;
  });
  if (!arm) for (const o of [beam, cart]) o.visible = false;
  else scene.add(cable, coil, claw);

  const up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3(), lean = new THREE.Matrix4(), vx = new THREE.Vector3(), vy = new THREE.Vector3(), vz = new THREE.Vector3(), col = new THREE.Color();
  const BULB = ['#ffe100', '#ff2f8e', '#19e6ff', '#ffffff'];
  let beat = -1;
  // The clock on the ten-second machine's back wall.
  let face = null, faceText = '';
  if (count) {
    const c = document.createElement('canvas');
    c.width = 640; c.height = 200;
    face = { c, t: new THREE.CanvasTexture(c) };
    face.t.colorSpace = THREE.SRGBColorSpace;
    add(boxAt(5.9, 1.95, 0.25, 0, 5.45, -D / 2 + 0.14), yellow);
    add(new THREE.PlaneGeometry(5.6, 1.75).translate(0, 5.45, -D / 2 + 0.275), new THREE.MeshBasicMaterial({ map: face.t }));
  }
  const clock = (text, color) => {
    if (!face || faceText === text + color) return;
    faceText = text + color;
    const x = face.c.getContext('2d');
    x.fillStyle = '#16003a'; x.fillRect(0, 0, 640, 200);
    x.font = '900 170px ui-monospace, "SF Mono", Menlo, Consolas, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.shadowColor = color; x.shadowBlur = 26; x.fillStyle = color; x.fillText(text, 320, 108);
    face.t.needsUpdate = true;
  };
  return {
    lamp, clock,
    drop: (k) => doors.forEach((d, i) => { d.rotation.z = (i ? 1 : -1) * 1.5 * k; }),
    draw(c, now, { stick: s, down, party, yaw }) {
      for (const o of others) o.visible = Math.abs(yaw) < 0.3 || Math.sign(o.position.x) !== Math.sign(yaw); // (not between you and the glass)
      beam.position.z = c.cz; cart.position.set(c.cx, 0, c.cz);
      dir.set(c.cx - c.x, H - 0.1 - c.y - 0.6, c.cz - c.z);
      cable.position.set(c.x, c.y + 0.6, c.z);
      cable.scale.y = dir.length();
      cable.quaternion.setFromUnitVectors(up, dir.normalize());
      claw.position.set(c.x, c.y, c.z);
      claw.quaternion.setFromRotationMatrix(lean.makeBasis(vx.fromArray(c.R, 0), vy.fromArray(c.R, 3), vz.fromArray(c.R, 6))); // (just as the physics has it)
      coil.position.set(c.x, c.y + 0.74, c.z); coil.rotation.x = Math.PI / 2;
      fingers.forEach((f, i) => { f.rotation.z = c.th[i]; });
      stick.rotation.set(s.y * 0.4, 0, -s.x * 0.4);
      button.position.y = down ? -0.1 : 0;
      const b = Math.floor(now / (party ? 70 : 190));
      if (b !== beat) { beat = b; at.forEach((_, i) => bulbs.setColorAt(i, col.set(BULB[((i >> 1) + b) % 4]).multiplyScalar(((i >> 1) + b) % 2 ? 1 : 0.55))); bulbs.instanceColor.needsUpdate = true; }
    },
  };
}
