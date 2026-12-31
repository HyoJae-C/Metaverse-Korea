// 「눈 떼지 마」 (escape-mannequin-stage.js), behind the shutter: 4 the sewing machine, 5 the storeroom, 6 the photo booth, 7 the corridor, 8 the show window, 12 the way out (9 to 11: -deep.js). G: what the stage lends.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createCharacter } from '../core/character.js';
import { PALETTES } from '../data/appearance.js';
import { createMannequin, litOutward } from './escape-mannequin-figure.js';
import { clear, MARKS, POSTS, SEAT, MIRROR, JOINT, TRUE } from './escape-mannequin-floor.js';
import { outfit, hung, shade, ICON } from './escape-mannequin-wear.js';
import { sound } from './escape-mannequin-sound.js';

const SEW = 22, clamp = (a, lo, hi) => Math.max(lo, Math.min(hi, a));
const TURN = Math.PI / 12, turned = (m) => 0.785 - (m ? ((m - 1) % 6) + 1 : 0) * TURN; // (the mirror on wheels after m pushes)
export function createBack(G) {
  const { scene, S, rules, p, men, add, lam, boxAt, say, win, ask, change, near2, aimed, flash, later, camera, paint, lead, side, far, seen, look: LOOK, TALL, TOUCH } = G, views = G.views, H = G.hands;
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const plane = (w, h, t, x, y, z, ry = 0, o = {}) => { const m = add(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t, transparent: true, ...o }), x, y, z); m.rotation.y = ry; return m; };
  paint('수선', 'ALTERATIONS', 3.5, 1.8, 0.51, 0, 1.3); paint('촬영실', 'PHOTO BOOTH', 9.6, 1.8, 0.51, 0, 1.5); paint('마네킹 창고', 'MANNEQUIN STORE', 3.4, 1.8, -6.49, 0, 2.2, '#e0634c'); paint('마네킹 창고', 'MANNEQUIN STORE', 0.51, 1.75, -10.5, Math.PI / 2, 2.6, '#c9543f'); paint('움직이지 말 것', 'DO NOT MOVE', 3.5, 1.7, -13.49, 0, 2.4, '#c9543f');
  paint('전시용', 'FOR DISPLAY', 15.49, 1.75, -10, -Math.PI / 2, 1.6); paint('비상구', 'EXIT', 13.3, 1.85, -14.51, Math.PI, 1.3, '#5fd08a'); paint('마네킹 창고', 'MANNEQUIN STORE', 9.49, 1.7, -9, -Math.PI / 2, 1.9, '#e0634c');

  // ---- 4 the sewing machine and a mirror on wheels
  const wood = lam(0x6b5138); add(mergeGeometries([boxAt(2, 0.06, 0.9, 3.5, 0.74, -6), boxAt(0.08, 0.74, 0.8, 2.6, 0.37, -6), boxAt(0.08, 0.74, 0.8, 4.4, 0.37, -6)]), wood);
  const iron = new THREE.MeshPhongMaterial({ color: 0x23252b, shininess: 60 }); add(mergeGeometries([boxAt(0.5, 0.05, 0.22, 2.95, 0.8, -5.85), boxAt(0.1, 0.3, 0.12, 3.14, 0.95, -5.85), boxAt(0.42, 0.09, 0.1, 2.95, 1.08, -5.85), boxAt(0.07, 0.16, 0.08, 2.77, 0.98, -5.85)]), iron);
  const wheel = add(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 16).rotateZ(Math.PI / 2), iron, 3.23, 1.04, -5.85), needle = add(new THREE.CylinderGeometry(0.006, 0.006, 0.14, 6), new THREE.MeshPhongMaterial({ color: 0xdddddd }), 2.77, 0.88, -5.85);
  const cloth = add(new THREE.BoxGeometry(0.7, 0.03, 0.4), lam(0x22335c), 2.9, 0.835, -5.72); add(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 16), wood, SEAT.x, 0.42, SEAT.z + 0.05); add(new THREE.CylinderGeometry(0.03, 0.12, 0.4, 8), iron, SEAT.x, 0.2, SEAT.z + 0.05);
  const stand = new THREE.Group(); stand.position.set(MIRROR.x, 0, MIRROR.z); scene.add(stand); let turnTo = 0.785, sit = null; stand.rotation.y = turnTo;
  const glass = new Reflector(new THREE.PlaneGeometry(MIRROR.w, MIRROR.h), { textureWidth: TOUCH ? 384 : 640, textureHeight: TOUCH ? 300 : 490, clipBias: 0.003, color: 0x9aa3a8 }); glass.position.y = MIRROR.y; stand.add(glass);
  const frame = new THREE.Mesh(mergeGeometries([boxAt(MIRROR.w + 0.1, 0.05, 0.05, 0, MIRROR.y + MIRROR.h / 2 + 0.02, -0.02), boxAt(MIRROR.w + 0.1, 0.05, 0.05, 0, MIRROR.y - MIRROR.h / 2 - 0.02, -0.02), boxAt(0.05, MIRROR.h, 0.05, MIRROR.w / 2 + 0.03, MIRROR.y, -0.02), boxAt(0.05, MIRROR.h, 0.05, -MIRROR.w / 2 - 0.03, MIRROR.y, -0.02), boxAt(MIRROR.w, MIRROR.h, 0.02, 0, MIRROR.y, -0.03)]), lam(0x8a6f55)); stand.add(frame);
  const n = new THREE.Vector3(), mc = new THREE.Vector3(MIRROR.x, MIRROR.y, MIRROR.z), e2 = new THREE.Vector3(), hit = new THREE.Vector3();
  // Is a spot on v's screen by way of the mirror?
  function mirrorSees(v, pt) {
    if (v.x > 7.4 || v.z > 2.5 || v.z < -6.6 || !clear(v.pos, mc, rules)) return false;
    n.set(Math.sin(stand.rotation.y), 0, Math.cos(stand.rotation.y)); const de = e2.copy(v.pos).sub(mc).dot(n), dp = hit.copy(pt).sub(mc).dot(n); if (de <= 0 || dp <= 0) return false;
    e2.copy(v.pos).addScaledVector(n, -2 * de); const k = de / (de + dp); hit.copy(e2).lerp(pt, k); // where the line meets the glass
    const dx = (hit.x - mc.x) * n.z - (hit.z - mc.z) * n.x; if (Math.abs(dx) > MIRROR.w / 2 - 0.03 || Math.abs(hit.y - mc.y) > MIRROR.h / 2 - 0.02) return false;
    return v.fr.containsPoint(hit) && clear({ x: hit.x + n.x * 0.05, y: hit.y, z: hit.z + n.z * 0.05 }, pt, rules);
  }
  function sitDown() { sit = { t: 0 }; Object.assign(p, SEAT, { yaw: Math.PI, pitch: 0.02, seat: true }); ask('sit'); say('sit'); }
  function stop(why) { sit = null; p.seat = false; sound.motor(0); if (why) { sound.wrong(); ask('cut'); say('cut'); } }
  const box3 = G.ui.bar, fill = G.ui.fill;

  // ---- 5 the storeroom
  const qdoor = add(new THREE.BoxGeometry(1, TALL, 0.1), lam(0x5a3a33), 6, TALL / 2, -7); add(new THREE.BoxGeometry(0.08, 0.14, 0.04), new THREE.MeshPhongMaterial({ color: 0xc9a24a }), 5.66, 0.95, -6.93);
  const store = S.store.map(() => createMannequin(LOOK)), setStore = () => store.forEach((f, i) => { const m = S.store[i]; f.stand(m.x, m.z, m.ry, m.k); }); let away = 0;

  // ---- 6 the booth: a lamp, three marks, pegs with clothes, a plan of the corridor
  const bdoor = new THREE.Group(); { const g = []; for (let i = 0; i < 13; i++) g.push(boxAt(0.04, 2.1, 0.04, 11.55 + i * 0.16, 1.05, 0)); for (let i = 0; i < 4; i++) g.push(boxAt(2, 0.04, 0.05, 12.5, 0.25 + i * 0.5, 0)); bdoor.add(new THREE.Mesh(mergeGeometries(g), lam(0x90939a))); scene.add(bdoor); }
  add(boxAt(0.16, 0.24, 0.06, 11.2, 0.95, 0.54), lam(0x1d1f24)); const led = add(new THREE.SphereGeometry(0.025, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff5a3c }), 11.2, 1.02, 0.58);
  add(mergeGeometries([new THREE.CylinderGeometry(0.02, 0.02, 0.5, 8).translate(13, 0.28, -2), new THREE.CylinderGeometry(0.2, 0.24, 0.05, 14).translate(13, 0.03, -2)]), iron);
  const bulb = add(new THREE.CylinderGeometry(0.2, 0.09, 0.2, 16, 1, true).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x3a3a38, side: THREE.DoubleSide }), 13, 0.55, -2.05);
  const sheet = add(new THREE.PlaneGeometry(5.9, 2.2), lam(0xc9c6bd), 12.95, 1.1, -6.49); for (const [x, z] of MARKS) add(new THREE.RingGeometry(0.4, 0.46, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xd8b13a }), x, 0.006, z);
  const shades = MARKS.map(([x], i) => { const m = plane(1.5, 2.1, canvas(300, 420, (c) => { c.fillStyle = '#0a0a0c'; c.filter = 'blur(2px)'; shade(c, S.who[i], 150, 408, 330); }), x, 1.07, -6.47, 0, { depthWrite: false }); m.visible = false; return m; });
  const PEG = [[10, -1.35], [11, -1.35], [14, -1.35], [15, -1.35], [15.2, -3]], KINDS = ['porter', 'chef', 'sew', 'sport', 'guard'], order = KINDS.map((k, i) => [k, i]).sort((a, b) => ((a[1] * 7 + S.gap * 3) % 5) - ((b[1] * 7 + S.gap * 3) % 5)).map(([k]) => k);
  add(boxAt(6, 0.04, 0.04, 12.95, 1.25, -1.15).translate(0, 0, 0), iron);
  const pegs = PEG.map(([x, z], i) => { const g = hung(order[i]); g.scale.setScalar(0.8); g.position.set(x, 0.2, z); g.rotation.y = i === 4 ? -Math.PI / 2 : Math.PI; scene.add(g); return { x, z, kind: order[i], g }; });
  const worn = [null, null, null], on = [null, null, null]; let judge = 0;
  const wear = (i, kind) => { if (worn[i] === kind) return; on[i]?.forEach((g) => g.removeFromParent()); on[i] = null; worn[i] = kind; if (kind) { const o = outfit(kind); men[i].who.addProp('head', o.head); men[i].who.addProp('body', o.body); on[i] = [o.head, o.body]; } };
  const hangs = (kind) => (kind !== 'guard' || S.lamp) && !H().w.includes(kind) && !views().some((v) => v.carry === kind); // (still on its peg)
  const dressAs = (i, kind) => change((h) => { h.w = h.w.map((k, j) => (j === i ? kind : k)); });
  const icon = (kind, w, h, bg) => canvas(w, h, (c) => { if (bg) { c.fillStyle = bg; c.fillRect(0, 0, w, h); } c.fillStyle = bg ? '#1a1c20' : '#ffcf6a'; shade(c, kind, w / 2, h * 0.93, h * 0.72); });
  plane(1.7, 1.1, canvas(680, 440, (c) => { // the plan: this room, the narrow way, and who belongs how far in
    c.fillStyle = '#d9d2bf'; c.fillRect(0, 0, 680, 440); c.strokeStyle = '#2a2c31'; c.lineWidth = 7; c.strokeRect(14, 170, 130, 200); c.beginPath(); c.moveTo(144, 240); c.lineTo(660, 240); c.moveTo(144, 300); c.lineTo(660, 300); c.lineTo(660, 240); c.stroke(); c.fillStyle = '#d9d2bf'; c.fillRect(138, 245, 14, 50);
    c.fillStyle = '#c33d31'; for (const y of [210, 270, 330]) { c.beginPath(); c.arc(70, y, 15, 0, 7); c.fill(); } S.depth.forEach((k, i) => { const x = 250 + i * 165; c.fillStyle = '#2a2c31'; shade(c, k, x, 225, 160); c.beginPath(); c.arc(x, 270, 17, 0, 7); c.lineWidth = 5; c.stroke(); });
  }), 9.52, 1.25, -5, Math.PI / 2);
  // ---- 7 the corridor: a sign over each post
  POSTS.forEach(([x, z], i) => { const m = plane(0.6, 0.72, icon(S.depth[i], 200, 240, '#ffd98a'), x + [-0.12, 0.1, 0][i], 1.75 + i * 0.09, z + 0.3, 0, { emissive: 0xffffff, emissiveIntensity: 0.35 }); m.material.emissiveMap = m.material.map; add(new THREE.RingGeometry(0.36, 0.42, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xd8b13a }), x, 0.006, z); });

  // ---- 8 the show window
  const kdoor = add(mergeGeometries([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => boxAt(0.25, TALL, 0.12 + (i % 2) * 0.1, 11.63 + i * 0.25, TALL / 2, -7))), lam(0x7a2f38));
  add(new THREE.PlaneGeometry(5, 1.9), new THREE.MeshBasicMaterial({ map: canvas(512, 200, (c) => { const g = c.createLinearGradient(0, 0, 0, 200); g.addColorStop(0, '#1b2a52'); g.addColorStop(0.7, '#53639a'); g.addColorStop(1, '#c98f77'); c.fillStyle = g; c.fillRect(0, 0, 512, 200); c.fillStyle = '#0d1226'; for (let i = 0; i < 14; i++) { const h = 40 + ((i * 53) % 70); c.fillRect(i * 38, 200 - h, 34, h); } c.fillStyle = '#ffd98a'; for (let i = 0; i < 46; i++) c.fillRect((i * 97) % 512, 110 + ((i * 37) % 85), 3, 4); }) }), 12, 1.25, -12.49);
  add(mergeGeometries([0, 1, 2, 3, 4].map((i) => new THREE.CylinderGeometry(0.4, 0.44, 0.3, 24).translate(10 + i, 0.15, -12))), lam(0xb9b6ad));
  const row = [0, 1, 2, 3, 4].map((i) => (i === S.gap ? null : createMannequin(LOOK))), jointed = createMannequin(LOOK); let tried = false, back = 0; const joints = G.ui.joints;
  const setJoint = () => jointed.joint(...(S.shown ? [10 + S.gap, 0.3, -12] : [JOINT[0], 0, JOINT[1]]), 0, S.joints); let jointsWas = '0,0,0';
  [...joints.children].forEach((b, j) => { b.onpointerdown = (e) => e.stopPropagation(); b.onclick = () => change((h) => { h.j = h.j.map((v, i) => (i === j ? (v + 1) % 5 : v)); }); });
  // ---- 12 the way out
  const edoor = add(new THREE.BoxGeometry(1, TALL, 0.12), lam(0x5d6a62), 15, TALL / 2, -14); add(new THREE.PlaneGeometry(3, 2.1), new THREE.MeshBasicMaterial({ map: canvas(256, 180, (c) => { const g = c.createLinearGradient(0, 0, 0, 180); g.addColorStop(0, '#8fb0d8'); g.addColorStop(1, '#ffd9a8'); c.fillStyle = g; c.fillRect(0, 0, 256, 180); c.fillStyle = '#4a3c36'; for (const x of [0, 83, 168, 250]) c.fillRect(x, 0, 6, 180); c.fillRect(0, 0, 256, 7); }) }), 0.52, 1.1, -32).rotation.y = Math.PI / 2;
  const crowd = [...store, men[2]]; let follow = 0, count = 0, people = null, outT = 0, inside = false;
  function place() { const r = Math.round(p.x) + 2; crowd.forEach((f, i) => { const x = r + Math.floor(i / 3) * 1.05, on1 = i < count && x < 15.6; f.root.visible = on1; if (on1) f.stand(x + ((i * 37) % 5) * 0.05, -33 + (i % 3) + ((i * 13) % 5) * 0.06 - 0.1, -Math.PI / 2, 0); }); }

  const figs = [...store, ...row.filter(Boolean), jointed]; for (const f of figs) scene.add(f.root);
  const ready = Promise.all(figs.map((f) => f.ready)).then(() => { setStore(); row.forEach((f, i) => f?.joint(10 + i, 0.3, -12, 0, [0, 1, 2].map((j) => S.level(i, j)))); setJoint(); });

  function action() {
    if (sit) return ['rise', () => stop(false)];
    if (!S.sewn && near2(SEAT.x, SEAT.z, 1) && !views().some((v) => v !== p && v.seat)) { const f = Math.sin(p.yaw) * (MIRROR.x - p.x) + Math.cos(p.yaw) * (MIRROR.z - p.z); if (f > 0) return p.x > 4.15 ? ['spin', spin] : ['sit', sitDown]; }
    if (!S.sewn && near2(MIRROR.x, MIRROR.z, 2)) return ['spin', spin];
    if (S.sewn && !S.key && near2(6, -6.6, 1.2)) return ['key', () => win('key')];
    if (!S.sewn && near2(6, -6.6, 1.1)) return ['door', () => say('qdoor')];
    if (S.key && !S.got && p.z < -7.4 && p.x < 7) { const i = aimed(S.store.map((m) => [m.x, m.z]), 1.5); if (i >= 0) return ['touch', () => touch(i)]; }
    if (!S.card && near2(12, 0.8, 1.6)) return S.got ? ['card', () => win('card')] : ['pad', () => say('pad')];
    if (S.card && !S.lamp && near2(13, -2, 1.3)) return ['lamp', () => win('lamp')];
    if (S.dressed && !S.lights && near2(13, -2, 1.1)) return ['relamp', () => { ask('marks'); say('marks'); }];
    if (S.lamp && !S.dressed) {
      const i = aimed(MARKS, 1.35), c = p.carry; if (i >= 0 && c && !worn[i]) return ['wear', () => { p.carry = null; dressAs(i, c); sound.cloth(); if (worn.every(Boolean)) judge = 1; }]; if (i >= 0 && worn[i] && !c) return ['undress', () => { p.carry = worn[i]; dressAs(i, null); sound.cloth(); }];
      const k = aimed(pegs.map((q) => [q.x, q.z]), 1.25); if (k >= 0) { const q = pegs[k]; if (hangs(q.kind)) return ['take.' + q.kind, () => { p.carry = q.kind; sound.cloth(); }]; if (c) return ['hang', () => { p.carry = null; sound.cloth(); }]; }
    }
    if (S.kid && !S.out && p.z < -30.5 && p.x < 1.9) return ['out', () => win('out')];
    return null;
  }
  function spin() { change((h) => { h.m += 1; }); sound.wheel(); }
  function touch(i) {
    if (i === S.odd && H().l === S.shifts && H().f) { say('warm' + Math.min(2, H().f)); return; } // (felt already, by me or a friend: nothing is lost)
    if (i !== S.odd) { change((h) => { h.f = 0; }); sound.wrong(); flash(0.5); say('cold'); return; }
    change((h) => { h.f += 1; h.l = S.shifts; }); sound.pick(); if (H().f < 3) say('warm' + H().f); else win('got');
  }
  // What hands have changed, mine or my team's.
  function hands(h) { turnTo = turned(h.m); h.w.forEach((k, i) => wear(i, k)); if (String(h.j) !== jointsWas) { jointsWas = String(h.j); tried = true; back = 0; sound.joint(); setJoint(); } }
  // The three on the marks, on their way, or each at its post.
  function placed(i, put = false) {
    const m = S.men[i], [px, pz] = S.post(i), home = m.x === px && m.z === pz, mark = MARKS.some(([x, z]) => m.x === x && m.z === z);
    men[i].stand(m.x, m.z, S.dressed && home ? 0 : mark ? (S.dressed && !put ? -1.2 : 0) : m.from ? Math.atan2(m.x - m.from[0], m.z - m.from[1]) : 0, 0);
    if (S.dressed && home && !m.home && !S.lights) sound.bell(); m.home = home;
  }
  const toMarks = () => { MARKS.forEach(([x, z], i) => { Object.assign(S.men[i], { x, z, t: 0, on: true }); placed(i); }); };
  // A step is done (quiet: long ago, before I came).
  const DONE = {
    sewn(q) { cloth.visible = false; if (sit) stop(false); if (!q) { sound.pick(); say('sewn'); } },
    key(q) { if (!q) { sound.metal(0.6); say('key'); } },
    got(q) { if (!q) say('got'); },
    card(q) { led.material.color.setHex(0x6dff8a); if (!q) { sound.pad(true); sound.metal(0.6); say('card'); } },
    lamp(q) { bulb.material.color.setHex(0xfff2cf); toMarks(); shades.forEach((m) => { m.visible = true; }); if (!q) { sound.torch(); flash(0.9); say('lamp'); } },
    dressed(q) { shades.forEach((m) => { m.visible = false; }); judge = 0; S.who.forEach((k, i) => wear(i, k)); p.carry = null; toMarks(); if (!q) { change((h) => { h.w = [...S.who]; }); sound.bell(); say('dressed'); } },
    lights(q) { sheet.visible = false; S.men.forEach((m, i) => { [m.x, m.z] = S.post(i); m.home = true; placed(i); }); if (!q) { flash(0.6); sound.metal(); say('lights'); } },
    shown(q) { const i = S.still.findIndex((m) => m.joint); if (i >= 0) S.still.splice(i, 1); if (q) S.joints = [0, 1, 2].map((j) => S.level(S.gap, j)); setJoint(); if (!q) { sound.step(0, 3); later(() => sound.step(0, 3), 350); later(() => sound.metal(0.8), 800); say('shown'); } },
    kid() { crowdSoon(); },
    out(q) { if (!q) { sound.hush(); sound.dawn(); sound.curtain(); } },
  };

  function play(dt) {
    qdoor.position.x += ((S.key ? 5.02 : 6) - qdoor.position.x) * Math.min(1, dt * 3); bdoor.position.y += ((S.card ? 2 : 0) - bdoor.position.y) * Math.min(1, dt * 3); kdoor.position.y += ((S.lights ? 2.2 : 0) - kdoor.position.y) * Math.min(1, dt * 1.2); edoor.position.y += ((S.shown && S.deep ? 2.2 : 0) - edoor.position.y) * Math.min(1, dt * 1.6);
    stand.rotation.y += (turnTo - stand.rotation.y) * Math.min(1, dt * 7); glass.visible = p.x < 7.4 && p.z < 2.5 && p.z > -6.6;
    pegs.forEach((q) => { q.g.visible = hangs(q.kind); });
    // 4
    box3.hidden = !sit; if (sit) {
      sit.t += dt; fill.style.width = clamp(sit.t / SEW, 0, 1) * 100 + '%'; sound.motor(1); wheel.rotation.x -= dt * 14; needle.position.y = 0.88 + Math.sin(sit.t * 40) * 0.025; cloth.position.x = 3.1 - 0.4 * clamp(sit.t / SEW, 0, 1);
      if (S.men.some((m, i) => i < 2 && !m.seen && m.t > 0.05 && rules.near(m, p.x, p.z))) stop(true); else if (sit.t >= SEW) win('sewn');
    }
    // 5: look at them, look away for a second, and one has changed (with every back turned on most of them, one that had been seen changes)
    if (S.key && !S.got && lead() && views().some((v) => v.z < -7 && v.x < 7.2)) {
      const out = []; let n = 0; S.store.forEach((m, i) => { if (seen(m)) { m.was = true; n++; } else if (m.was && i !== S.odd) out.push(i); });
      if (n > 2) away = 0; else if (out.length > 4 && (away += dt) > 1) { away = 0; S.store.forEach((m) => { m.was = false; }); S.shift(out); G.moves(); setStore(); sound.creak(); } }
    // 6: all three dressed: is it who they were? (whoever put on the last one asks)
    if (judge > 0 && (judge -= dt) <= 0 && !S.dressed && worn.every(Boolean)) { if (worn.every((k, i) => k === S.who[i])) win('dressed'); else { change((h) => { h.w = [null, null, null]; }); flash(0.8); sound.wrong(); say('undress'); } }
    // 7: each to its own post, one cell for every 1.2 s nobody looks
    if (S.dressed && !S.lights) {
      let home = 0; S.men.forEach((m, i) => { const [px, pz] = S.post(i); if (m.x === px && m.z === pz) { home++; return; } if (!lead()) return; if (seen(m)) { m.t = 0; return; } if ((m.t += dt) < 1.2) return; m.t = 0; const old = [m.x, m.z], c = (rules.toPost(i, views()) || []).find(([x, z]) => { [m.x, m.z] = [x, z]; const s = seen(m); [m.x, m.z] = old; return !s; }); if (!c) { m.t = 0.8; return; } // (it is only ever found standing where nobody was looking)
        m.from = old; [m.x, m.z] = c; G.moves(); placed(i); sound.step(side(m.x, m.z), far(m.x, m.z)); });
      if (home === 3) win('lights');
    }
    // 8: set its joints, turn away, and it takes its place if it fits
    const by = S.lights && !S.shown && near2(...JOINT, 2) && aimed([JOINT], 2) === 0; joints.hidden = !by;
    if (S.lights && !S.shown && tried) { if (seen({ x: JOINT[0], z: JOINT[1] })) back = 0; else if ((back += dt) > 1.6) { tried = false; back = 0; if (S.joints.every((v, j) => v === S.level(S.gap, j))) win('shown'); else { sound.creak(); say('joints'); } } }
    // 12: facing the door they come after me; if I look round they stand still
    const now = S.kid && p.z < -30.4; if (now && !inside) { inside = true; count = 1; S.store.length = 0; S.still.length = 0; S.men.forEach((m) => { m.x = -9; m.z = 99; }); say('way'); place(); }
    if (now && !S.out) { const ahead = Math.sin(p.yaw) < 0.1 && !crowd.some((f) => f.root.visible && p.fr.containsPoint(hit.copy(f.root.position).setY(0.8))); if (ahead) { if ((follow += dt) > 0.62) { follow = 0; count = Math.min(crowd.length, 1 + Math.floor((12.5 - p.x) * 0.75)); place(); for (let i = 0; i < Math.min(4, count); i++) later(() => sound.step((Math.random() - 0.5) * 1.4, 2 + Math.random() * 3), i * 130 + Math.random() * 60); } } else follow = 0; }
  }
  function crowdSoon() { if (people) return; // the people they were, loaded now and shown at the end
    const c = (o, i) => Object.keys(o)[i % Object.keys(o).length]; people = [0, 1, 2, 3, 4, 5].map((i) => { const w = litOutward(createCharacter({ shirt: c(PALETTES.shirt, i * 3 + 1), pants: c(PALETTES.pants, i), hair: c(PALETTES.hair, i * 2 + 1), skin: c(PALETTES.skin, i) })); w.root.visible = false; w.root.position.set(4.3 + Math.floor(i / 3) * 1.1, 0, -33 + (i % 3) + (i > 2 ? 0.35 : 0)); w.root.rotation.y = -Math.PI / 2; scene.add(w.root); return w; });
    TRUE.forEach((k, i) => { const o = outfit(k); people[i].addProp('head', o.head); people[i].addProp('body', o.body); });
  }
  // The door opens and I look back: they are people again.
  const q0 = new THREE.Quaternion(), dummy = new THREE.Object3D();
  function outro(dt, light) {
    if (!outT) q0.copy(camera.quaternion); outT += dt; const k = clamp((outT - 1.2) / 1.6, 0, 1), e = k * k * (3 - 2 * k); crowd.forEach((f) => { f.root.visible = false; }); people.forEach((w) => { w.root.visible = true; w.animate(dt, 0); }); if (outT > 2.6 && !outro.hi) { outro.hi = true; people.forEach((w, i) => later(() => w.emote?.('wave'), i * 140)); }
    camera.position.set(1.35, 1.1, -32); dummy.position.copy(camera.position); dummy.rotation.set(0.02, -Math.PI / 2, 0, 'YXZ'); camera.quaternion.copy(q0).slerp(dummy.quaternion, e); light(clamp(outT / 1.5, 0, 1)); return outT > 6.2;
  }
  // Which lamp burns where I am: { a: [x, y, z, strength, colour], b }.
  function lamps() {
    if (p.z < -30.2) return { a: [2, 1.7, -32, 9, 0xffdcb0], b: [13, 1.9, -32, 1.4, 0x9fb4ff] };
    if (p.z < -14) return null;
    if (p.x < 7.5 && p.z < -7) return { a: [3.5, 2.1, -10.6, 5.5, 0xcfe0ff], b: [6, 1.9, -8.2, 1, 0xffd9b0] };
    if (p.x < 7.5 && p.z < 0.4) return { a: [3.5, 2.1, -2.4, 8, 0xffe6c4], b: [3.5, 2, 1.4, 5, 0xcfe0ff] };
    if (p.z < -7) return { a: [12, 1.95, -10.6, 11, 0xffe9cf], b: [12.5, 1.9, -8, 3, 0xffffff] };
    if (p.x > 7.5 && p.z < 0.4) return { a: [13, 0.8, -2.5, S.lamp ? 13 : 0, 0xfff0d0], b: [8, 2, -4.4, S.dressed ? 4 : 1.2, 0xffd98a] };
    return { a: [3.5, 2, -1.8, 7, 0xffe6c4], b: [12.5, 2, 1.4, 4, 0xcfe0ff] };
  }
  const items = () => (S.sewn && !S.lamp ? ' 🧥' : '') + (S.sewn && !S.key ? ' 🗝️' : '') + (S.got && !S.card ? ' 💳' : '') + (p.carry ? ' ' + ICON[p.carry] : '');
  return {
    action, play, outro, lamps, ready, mirrorSees, hands, items, stand: placed, figs, people: () => (people || []).map((w) => w.root),
    apply: (k, q) => DONE[k]?.(q), slow: () => (inside ? 0.5 : 1), pace: () => (views().some((v) => v.seat) ? 0.8 : 2),
    told: () => ({ k: S.store.map((m) => [Math.round(m.ry * 100) / 100, m.k]), o: S.odd, u: S.shifts }),
    taken(s) { if (s.u !== S.shifts && s.k.length === S.store.length) { s.k.forEach(([ry, k], i) => Object.assign(S.store[i], { ry, k })); setStore(); sound.creak(); } S.odd = s.o; S.shifts = s.u; },
    test: { row, pegs, worn, spin, set mirror(m) { change((h) => { h.m = m; }); stand.rotation.y = turnTo; } },
  };
}
