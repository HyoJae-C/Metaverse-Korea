// The wood on Bukhansan's way up, by ear and in the air (Yozi 2026-11-29:
// "now and then leaves blowing, a rustle as you walk, birdsong, and at
// night an owl"). Everything is made here, no sound files, nothing in the
// first download (it comes with game/bukhansan-park.js):
//
//   - leaves: now and then a gust brings a few down round you, rocking side
//     to side as they float down, then they lie a moment and fade (the
//     season's colours, dulled towards dry brown: core/season.js; none when
//     it snows);
//   - a dry rustle under your feet on the earth paths (more when it is
//     autumn), over the game's own footsteps (core/motion-sound.js);
//   - birdsong by day, a few calls a minute, here and there round you;
//   - at night an eagle-owl (부엉이), its low "hoo-hoo" from far off.
// Only below the gate, under the trees: the top has its own wind
// (game/bukhansan-summit.js).
//
//   const amb = createBukhanAmbience({ group, sfx, daylight, snow, ground });
//   amb.update(p, dt, { onPath, wood })   p: you (world); onPath: on an earth path; wood: 0-1 how much you are in the wood
import * as THREE from 'three';
import { SEASON, MIX, leafColor, leafHash } from '../core/season.js';

export const AMBIENCE = {
  leaves: 20, // at most in the air at once
  gust: [10, 24], // s between gusts of falling leaves
  perGust: [3, 7], // leaves a gust brings down
  fall: [0.35, 0.6], // m/s down (a leaf floats: slowest when it lies level at the end of a swing)
  swing: [0.9, 1.5], // s for a swing side to side and back
  around: 7, // m round you they come down
  from: [3.5, 6], // m over you they start
  lie: 2.5, // s a leaf lies on the ground before it fades
  size: 0.2, // m long (a leaf at 1/4 would vanish; the trees are 1/4 too, a game-size leaf reads)
  dull: 0.35, // how far the season's colour goes towards dry brown (bright flat colours tumbling read as confetti: Yozi 2026-11-29)
  rustle: { gap: [0.46, 0.31], vol: 0.03, autumn: 1.6 }, // s between steps walking / running, how loud, how much more in autumn
  birds: { every: [4, 11], vol: 0.035 }, // s between calls by day
  owl: { every: [14, 30], vol: 0.05 }, // s between calls at night
  night: 0.3, // daylight under this: night
};

const rnd = (a, b) => a + Math.random() * (b - a);
const GREENS = ['#5d8f4a', '#6a9550', '#4f8045'].map((c) => new THREE.Color(c));
const DRY = new THREE.Color('#7a5a34');

// A leaf: pointed at both ends, wider near the stalk, a little cupped along its middle, lying in x-z (tip to +z).
export function leafGeometry(len = AMBIENCE.size) {
  const w = len * 0.5, pts = [[0, -0.5], [0.3, -0.36], [0.5, -0.08], [0.42, 0.18], [0.22, 0.38], [0, 0.5]];
  const pos = [], idx = [];
  pos.push(0, len * 0.04, 0); // (the middle, raised: the cup)
  for (const [x, z] of pts) pos.push(x * w, 0, z * len);
  for (let i = pts.length - 2; i >= 1; i--) pos.push(-pts[i][0] * w, 0, pts[i][1] * len);
  const n = pos.length / 3 - 1;
  for (let i = 1; i <= n; i++) idx.push(0, i, (i % n) + 1);
  pos.push(0, 0, -0.5 * len, 0, 0, -0.68 * len, len * 0.02, 0, -0.5 * len); // the stalk
  idx.push(n + 1, n + 2, n + 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function createBukhanAmbience({ group, sfx = () => null, daylight = () => 1, snow = () => 0, ground = () => null }) {
  const A = AMBIENCE;
  // --- Leaves ---------------------------------------------------------------------
  const leafGeo = leafGeometry();
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  const mesh = new THREE.InstancedMesh(leafGeo, mat, A.leaves);
  mesh.name = 'bukhansan-leaves';
  mesh.frustumCulled = false;
  mesh.count = 0;
  const color = new THREE.Color();
  const tint = (c) => color.copy(leafColor(GREENS[c % 3], leafHash(c, 77), MIX.wood, SEASON)).lerp(DRY, A.dull * (0.6 + leafHash(c, 5) * 0.8)).multiplyScalar(0.85 + leafHash(c, 9) * 0.2);
  for (let i = 0; i < A.leaves; i++) mesh.setColorAt(i, tint(i));
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  group.add(mesh);
  const leaves = []; // { x, y, z, vy, wx, wz, w, yaw, turn, phase, tilt, ground, t, lie, c }
  let gustIn = rnd(3, 8);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();

  // --- Sound ----------------------------------------------------------------------
  let noise = null, stepIn = 0, birdIn = rnd(1, 4), owlIn = rnd(4, 10), last = null;
  const ctx = () => { const x = sfx(); return x?.on ? x._ctx?.() : null; };
  const noiseBuf = (c) => {
    if (noise) return noise;
    const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return (noise = b);
  };
  const out = (c, pan, vol) => {
    const g = c.createGain(); g.gain.value = vol;
    if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(c.destination); } else g.connect(c.destination);
    return g;
  };
  // A dry rustle: a few crackles of high noise in a short burst.
  const rustle = (c, vol) => {
    const t0 = c.currentTime, n = 2 + Math.floor(Math.random() * 3), dest = out(c, rnd(-0.2, 0.2), 1);
    for (let k = 0; k < n; k++) {
      const src = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain(), t = t0 + k * rnd(0.018, 0.04), d = rnd(0.03, 0.07);
      src.buffer = noiseBuf(c); bp.type = 'bandpass'; bp.frequency.value = rnd(2600, 5200); bp.Q.value = 0.9;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * rnd(0.5, 1), t + 0.004); g.gain.exponentialRampToValueAtTime(0.0005, t + d);
      src.connect(bp).connect(g).connect(dest); src.start(t, Math.random() * 0.8, d + 0.02);
    }
  };
  // A bird: a few quick whistled notes (a tit's "tsee-tsee", a bulbul's sharp rising call, or a short trill).
  const SONGS = [
    (k) => [[5200, 4600, 0.09], [5200, 4600, 0.09], [5200, 4600, 0.09]][k],
    (k) => [[2600, 3900, 0.16], [3400, 2900, 0.12]][k],
    (k) => (k < 7 ? [4200 + (k % 2) * 500, 4300 + (k % 2) * 500, 0.035] : undefined),
    (k) => [[3100, 3100, 0.12], [3900, 3500, 0.18]][k],
  ];
  const bird = (c, vol) => {
    const song = SONGS[Math.floor(Math.random() * SONGS.length)], pitch = rnd(0.88, 1.12), dest = out(c, rnd(-0.85, 0.85), 1);
    let t = c.currentTime + 0.02;
    for (let k = 0; ; k++) {
      const n = song(k); if (!n) break;
      const [f0, f1, d] = n, o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(f0 * pitch, t); o.frequency.exponentialRampToValueAtTime(f1 * pitch, t + d);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.linearRampToValueAtTime(0, t + d);
      o.connect(g).connect(dest); o.start(t); o.stop(t + d + 0.02);
      t += d + rnd(0.04, 0.09);
    }
  };
  // The eagle-owl: two low hoots, the second a little lower, softened as from far off.
  const owl = (c, vol) => {
    const dest = out(c, rnd(-0.7, 0.7), 1), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.connect(dest);
    let t = c.currentTime + 0.02;
    for (const [f, d] of [[rnd(300, 340), 0.42], [rnd(270, 300), 0.55]]) {
      const o = c.createOscillator(), vib = c.createOscillator(), vg = c.createGain(), g = c.createGain();
      o.type = 'sine'; o.frequency.value = f; vib.frequency.value = 6; vg.gain.value = 4; vib.connect(vg).connect(o.frequency);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.08); g.gain.setValueAtTime(vol, t + d - 0.15); g.gain.linearRampToValueAtTime(0, t + d);
      o.connect(g).connect(lp); o.start(t); vib.start(t); o.stop(t + d + 0.05); vib.stop(t + d + 0.05);
      t += d + 0.28;
    }
  };

  return {
    mesh,
    get falling() { return leaves.length; },
    update(p, dt, { onPath = false, wood = 0 } = {}) {
      const moved = last ? Math.hypot(p.x - last[0], p.z - last[1]) / Math.max(dt, 1e-3) : 0;
      last = [p.x, p.z];
      const on = wood > 0.01;
      // the leaves
      gustIn -= dt;
      if (on && gustIn <= 0 && snow() < 0.5) {
        gustIn = rnd(...A.gust);
        const n = Math.round(rnd(...A.perGust)), wx = rnd(-1, 1), wz = rnd(-1, 1);
        for (let k = 0; k < n && leaves.length < A.leaves; k++) {
          const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * A.around;
          const x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
          leaves.push({ x, y: p.y + rnd(...A.from), z, vy: rnd(...A.fall), wx: wx * rnd(0.15, 0.45), wz: wz * rnd(0.15, 0.45), w: (Math.PI * 2) / rnd(...A.swing), yaw: Math.random() * 6.28, turn: rnd(-0.5, 0.5), phase: Math.random() * 6.28, ground: ground(x, z) || p.y, t: 0, lie: 0, c: Math.floor(Math.random() * 1000) });
        }
      }
      for (let i = leaves.length - 1; i >= 0; i--) {
        const f = leaves[i];
        f.t += dt;
        if (f.y > f.ground + 0.02) {
          // (a leaf rocks down like a falling feather: it glides side to side along where it faces, tilting into each swing, slowest at the ends)
          const sw = Math.sin(f.t * f.w + f.phase), sv = Math.cos(f.t * f.w + f.phase) * 0.55;
          f.yaw += f.turn * dt;
          f.y = Math.max(f.ground + 0.02, f.y - f.vy * (0.45 + 0.75 * Math.abs(sv / 0.55)) * dt); // (never a step under the ground)
          f.x += (f.wx + Math.cos(f.yaw) * sv) * dt; f.z += (f.wz - Math.sin(f.yaw) * sv) * dt;
          f.tilt = sw * 0.6;
        } else { f.y = f.ground + 0.02; f.lie += dt; if (f.lie > A.lie) leaves.splice(i, 1); }
      }
      mesh.count = leaves.length;
      leaves.forEach((f, i) => {
        const flat = f.lie > 0, k = flat ? Math.max(0, 1 - (f.lie - A.lie + 0.6) / 0.6) : 1; // (shrinks away at the end of its lie)
        q.setFromEuler(flat ? e.set(0, f.yaw, 0, 'YXZ') : e.set(0.25, f.yaw, f.tilt || 0, 'YXZ')); // (lies flat on the ground; in the air nose a little down, rolled into its swing)
        mesh.setMatrixAt(i, m4.compose(v.set(f.x, f.y, f.z), q, s.set(k, k, k)));
        mesh.setColorAt(i, tint(f.c));
      });
      if (leaves.length) { mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; }
      // the sounds
      const c = on ? ctx() : null;
      if (!c) return;
      const night = daylight() < A.night;
      if (onPath && moved > 0.5) {
        stepIn -= dt;
        if (stepIn <= 0) { const run = moved > 3.2; stepIn = (run ? A.rustle.gap[1] : A.rustle.gap[0]) * rnd(0.9, 1.1); rustle(c, A.rustle.vol * (SEASON === 'autumn' ? A.rustle.autumn : 1) * (run ? 1.3 : 1) * wood); }
      } else stepIn = 0.1;
      if (!night) { birdIn -= dt; if (birdIn <= 0) { birdIn = rnd(...A.birds.every); bird(c, A.birds.vol * wood); } }
      else { owlIn -= dt; if (owlIn <= 0) { owlIn = rnd(...A.owl.every); owl(c, A.owl.vol * wood); } }
    },
  };
}
