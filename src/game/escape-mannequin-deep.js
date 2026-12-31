// 「눈 떼지 마」 (escape-mannequin-stage.js): 9 the staff room (who looks at whom), 10 the mirror room (one stands only in the mirror), 11 children's wear (a child that moves when it is seen).
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createMannequin } from './escape-mannequin-figure.js';
import { STAFF, LOCKERS, HALL, KID, MOTHER } from './escape-mannequin-floor.js';
import { sound } from './escape-mannequin-sound.js';

export function createDeep(G) {
  const { scene, S, p, add, lam, boxAt, say, win, ask, change, near2, seen, flash, later, paint, lead, side, look: LOOK, TALL, TOUCH } = G, views = G.views;
  paint('직원 탈의실', 'STAFF ROOM', 12, 1.9, -14.51, Math.PI, 1.8); paint('마네킹 창고', 'MANNEQUIN STORE', 15.49, 1.75, -19, -Math.PI / 2, 2, '#e0634c'); paint('거울방', 'MIRRORS', 7.49, 1.8, -16, -Math.PI / 2, 1.5, '#f0d9a0'); paint('아동복', 'CHILDREN', 6, 1.8, -22.51, Math.PI, 1.6, '#c9543f'); paint('뛰지 마세요', 'NO RUNNING', 10, 1.8, -29.49, 0, 2, '#c9543f'); paint('비상구', 'EXIT', 6, 1.9, -30.51, Math.PI, 1.4, '#3f9a5a');
  // 9 lockers
  const steel = lam(0x5f9a86), doors = LOCKERS.map(([x, z]) => { add(boxAt(0.92, 1.7, 0.3, x, 0.85, z + 0.1), lam(0x3f6b5c)); const d = add(new THREE.BoxGeometry(0.84, 1.58, 0.04), steel, x, 0.86, z + 0.27); add(boxAt(0.05, 0.16, 0.03, x + 0.32, 0.9, z + 0.31), lam(0xc9ced3)); return d; });
  const staff = STAFF.map(() => createMannequin(LOOK)), scarf = () => { const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: 0xd0301f }), a = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.055, 8, 20), m); a.position.y = 0.6; a.rotation.x = Math.PI / 2; const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.34, 0.04), m); b.position.set(0.1, 0.44, 0.23); g.add(a, b); return g; };
  staff[S.staff.chain[0]].who.addProp('body', scarf());
  const fdoor = add(new THREE.BoxGeometry(0.12, TALL, 1), lam(0x5a3a33), 8, TALL / 2, -18), mdoor = add(new THREE.BoxGeometry(1, TALL, 0.12), lam(0x5a3a33), 3, TALL / 2, -22), xdoor = add(new THREE.BoxGeometry(1, TALL, 0.12), lam(0x5d6a62), 12, TALL / 2, -30);
  // 10 the big mirror; the one who stands only in it is drawn for the mirror's own camera alone (layer 1)
  const glass = new Reflector(new THREE.PlaneGeometry(5.8, 1.9), { textureWidth: TOUCH ? 512 : 1024, textureHeight: TOUCH ? 256 : 420, clipBias: 0.003, color: 0x9aa3a8 }); glass.position.set(0.53, 1.12, -18); glass.rotation.y = Math.PI / 2; scene.add(glass); { const own = glass.getReflectionCamera.bind(glass); glass.getReflectionCamera = (c) => { const k = own(c); k.layers.enable(1); return k; }; }
  add(mergeGeometries([boxAt(0.06, 0.08, 6, 0.54, 2.1, -18), boxAt(0.06, 0.08, 6, 0.54, 0.14, -18)]), lam(0x8a6f55));
  const hall = HALL.map(() => createMannequin(LOOK)), ghost = createMannequin(LOOK);
  // 11
  const kid = createMannequin(LOOK), mother = createMannequin(LOOK); let kt = 0, stuck = 0;
  const toys = [0xc9543f, 0xe0b84a, 0x4f73a0, 0x5b8a5f]; for (let i = 0; i < 9; i++) add(new THREE.BoxGeometry(0.2, 0.2, 0.2), lam(toys[i % 4]), 1 + ((i * 5.3) % 13.6), 0.1, -29.3 + (i % 2) * 6.6).rotation.y = i; add(new THREE.RingGeometry(1.35, 1.45, 28, 1, Math.PI / 2 - 0.05, Math.PI + 0.1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xe0b84a }), 15, 0.007, -29);
  const figs = [...staff, ...hall, ghost, kid, mother]; for (const f of figs) scene.add(f.root);
  const setKid = (ry) => { kid.stand(S.child.x, S.child.z, ry, 0); kid.root.scale.setScalar(0.62); };
  const ready = Promise.all(figs.map((f) => f.ready)).then(() => {
    staff.forEach((f, i) => { const [x, z] = STAFF[i], t = S.staff.look[i]; f.stand(x, z, Math.atan2(t[0] - x, t[1] - z), 0); f.uFace.value = 0.6; }); hall.forEach((f, i) => f.stand(...HALL[i], [0.4, 2.6, 1.2, -1, -1.6][i], [0, 2, 1, 0, 3][i]));
    ghost.stand(...S.ghostAt, -Math.PI / 2, 3); ghost.uFace.value = 1; ghost.root.traverse((o) => o.layers.set(1)); setKid(0); mother.stand(...MOTHER, -Math.PI / 4, 3); mother.uFace.value = 0.5;
  });
  function action() {
    if (p.x > 8 && p.z > -22) {
      if (!S.fkey) { let b = -1, bd = 1.15; LOCKERS.forEach(([x, z], i) => { const d = Math.hypot(x - p.x, z - p.z); if (d < bd && Math.cos(p.yaw) < 0) { bd = d; b = i; } }); if (b >= 0 && !doors[b].open) return ['locker', () => locker(b)]; }
      if (!S.gaze && near2(8.4, -18, 1.3)) return S.fkey ? ['key', () => win('gaze')] : ['door', () => say('fdoor')];
    }
    if (p.x < 7.6 && p.z > -22) {
      if (S.mkey && !S.ghost && near2(3, -21.6, 1.3)) return ['key', () => win('ghost')];
      if (!S.mkey) return ['reach', reach];
    }
    if (S.ghost && !S.kid && p.z < -22 && Math.hypot(S.child.x - p.x, S.child.z - p.z) < 1.25) return ['child', () => { ask('kid'); sound.patter(0, 1); say('kidHome'); }];
    return null;
  }
  function locker(i) { change((h) => { h.d |= 1 << i; }); sound.lid(); if (i === S.staff.box) win('fkey'); else { flash(0.7); sound.wrong(); say('locker'); } }
  function reach() { // half a step in front of me
    const x = p.x + Math.sin(p.yaw) * 0.75, z = p.z + Math.cos(p.yaw) * 0.75; if (Math.hypot(x - S.ghostAt[0], z - S.ghostAt[1]) < 0.62) win('mkey'); else { sound.cloth(); say('reach'); }
  }
  const hands = (h) => doors.forEach((d, i) => { if ((h.d >> i) & 1 && !d.open) { d.open = true; d.position.x -= 0.4; d.position.z += 0.36; d.rotation.y = 1.35; } });
  const DONE = {
    fkey(q) { if (!q) { sound.pick(); say('fkey'); } },
    gaze(q) { if (!q) { sound.metal(0.6); say('gaze'); } },
    mkey(q) { ghost.root.traverse((o) => { o.visible = false; }); ghost.hide = true; if (!q) { flash(1); sound.breath(0.5); sound.pick(); say('mkey'); } },
    ghost(q) { if (!q) { sound.metal(0.6); say('ghost'); } },
    kid(q) {
      if (!S.withMother()) { S.child.x = MOTHER[0] - 1; S.child.z = MOTHER[1] + 1; }
      const b = Math.atan2(MOTHER[0] - S.child.x, MOTHER[1] - S.child.z); setKid(b); mother.stand(...MOTHER, b + Math.PI, 3); if (!q) { sound.bell(); later(() => sound.metal(0.7), 900); say('kid'); }
    },
  };
  // The child has a new place: it looks at whoever is nearest.
  const near1 = () => views().reduce((a, v) => (Math.hypot(v.x - S.child.x, v.z - S.child.z) < Math.hypot(a.x - S.child.x, a.z - S.child.z) ? v : a));
  const turnKid = () => { const v = near1(); setKid(Math.atan2(v.x - S.child.x, v.z - S.child.z)); };
  const at = new THREE.Vector3();
  function play(dt) {
    fdoor.position.z += ((S.gaze ? -18.98 : -18) - fdoor.position.z) * Math.min(1, dt * 3); mdoor.position.x += ((S.ghost ? 2.02 : 3) - mdoor.position.x) * Math.min(1, dt * 3); xdoor.position.y += ((S.kid ? 2.2 : 0) - xdoor.position.y) * Math.min(1, dt * 1.6);
    glass.visible = p.z < -14 && p.z > -22 && (S.gaze || p.x < 8);
    if (!S.ghost || S.kid) return;
    if (S.withMother()) { win('kid'); return; }
    if (!lead()) return;
    // looked at, near the middle of someone's screen: it backs away. Not looked at: it stands.
    const who = views().filter((v) => v.z < -21.5 && Math.hypot(S.child.x - v.x, S.child.z - v.z) < 7 && at.set(S.child.x, 0.5, S.child.z).project(v.cam).z < 1 && Math.abs(at.x) < 0.75);
    if (!who.length || !seen(S.child)) { kt = Math.max(0, kt - dt); return; }
    if ((kt += dt) <= 0.75) return;
    kt = 0; const v = who[0]; if (S.shy(v.x, v.z)) { stuck = 0; G.moves(); turnKid(); sound.patter(side(S.child.x, S.child.z), Math.hypot(S.child.x - p.x, S.child.z - p.z)); } else if (++stuck === 3) say('stuck');
  }
  function lamps() {
    if (p.z < -22) return { a: [7, 2.05, -26, 10, 0xffe3b8], b: [14, 1.9, -28, 5, 0xffc98a] };
    if (p.x < 8) return { a: [4.5, 2.05, -18, 8, 0xdfe9ff], b: [11, 2, -18, 2, 0xffe6c4] };
    return { a: [12, 2.05, -18, 9, 0xffe6c4], b: [5, 2, -18, 3, 0xdfe9ff] };
  }
  return {
    action, play, lamps, ready, figs, hands, apply: (k, q) => DONE[k]?.(q), items: () => ((S.fkey && !S.gaze) || (S.mkey && !S.ghost) ? ' 🗝️' : ''),
    home() { S.child.x = KID[0]; S.child.z = KID[1]; turnKid(); },
    taken(s) { if (S.child.x === s.c[0] && S.child.z === s.c[1]) return; [S.child.x, S.child.z] = s.c; turnKid(); sound.patter(side(...s.c), Math.hypot(S.child.x - p.x, S.child.z - p.z)); },
  };
}
