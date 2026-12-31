// 「범인은 나」 (I Am the Culprit): last night, played back. A recorder in the
// hotel room shows whoever moved there as a see-through figure walking the
// real room. The figure wears the player's own look (the thief dressed as
// me), so what tells the two of us apart is only how each one moves: the
// hand that is used, and the walk under a heavy bag.
//
// A track is a list of keys { t, x, z, ry?, pose?, hand?, load? }, t in
// seconds. Between two keys apart from each other the figure walks; a pose
// ('sit', 'lie', 'reach') holds until the next key. at(t) sets it to any
// moment, so the dial can go back and forth. Nothing here decides a puzzle.
import * as THREE from 'three';
import { createCharacter } from '../core/character.js';

const TAU = Math.PI * 2;
const near = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

// Where a track's figure is at time t: { x, z, ry, walk (m/s), pose, hand, load }.
export function sampleTrack(keys, t) {
  let i = 0;
  while (i < keys.length - 1 && keys[i + 1].t <= t) i++;
  const a = keys[i], b = keys[i + 1];
  const still = { x: a.x, z: a.z, ry: a.ry ?? 0, walk: 0, pose: a.pose || null, hand: a.hand || null, load: a.load || 0 };
  if (!b || t <= a.t) return still;
  const dx = b.x - a.x, dz = b.z - a.z, far = Math.hypot(dx, dz);
  if (far < 0.05) return { ...still, ry: still.ry + near(still.ry, b.ry ?? still.ry) * Math.min(1, (t - a.t) / (b.t - a.t)) };
  const k = (t - a.t) / (b.t - a.t);
  return { ...still, x: a.x + dx * k, z: a.z + dz * k, ry: Math.atan2(dx, dz), walk: far / (b.t - a.t), pose: null, hand: null };
}

// Bone offsets ([x, y, z] radians, core/model-pack.js) over the clip: a hand reaching out (left or right), the lean of a heavy bag.
export function ghostPose({ pose, hand, load, walk }, t) {
  const o = {}, side = (left) => (left ? ['armL', 'foreL'] : ['armR', 'foreR']);
  if (pose === 'reach') { const [arm, fore] = side(hand === 'left'); o[arm] = [-2.35 + Math.sin(t * 3) * 0.08, 0, 0]; o[fore] = [-0.15, 0, 0]; }
  // (poses that say nothing of a hand)
  if (pose === 'both') { const up = -1.35 + Math.sin(t * 5) * 0.12; Object.assign(o, { armL: [up, 0, 0], armR: [up, 0, 0], foreL: [-0.35, 0, 0], foreR: [-0.35, 0, 0] }); }
  if (pose === 'bow') Object.assign(o, { spine: [0.55, 0, 0], head: [0.25, 0, 0] });
  if (pose === 'stretch') Object.assign(o, { armL: [-2.7, 0, 0.25], armR: [-2.7, 0, -0.25], spine: [-0.12, 0, 0] });
  if (pose === 'look') o.head = [0, Math.sin(t * 2.2) * 0.75, 0];
  // the neck cracked: the head thrown over to one shoulder, held, then the other
  if (pose === 'crack') { const k = Math.sin(t * 3.4); o.head = [0.05, 0, Math.sign(k) * Math.min(1, Math.abs(k) * 2.2) * 0.72]; }
  if (pose === 'drink') { const [arm, fore] = side(hand === 'left'); o[arm] = [-1.5, 0, 0]; o[fore] = [-1.15, 0, 0]; }
  if (load) { // (load > 0: the bag hangs from the right hand, so the body leans left)
    const s = Math.sign(load), k = Math.min(1, Math.abs(load)), [arm, fore] = side(s < 0);
    o.spine = [walk ? 0.12 * k : 0, 0, 0.24 * s * k];
    o[arm] = [0, 0, 0]; o[fore] = [0, 0, 0];
  }
  return o;
}

const TINT = { mine: '#7fe3ff', other: '#ff8f8f', unknown: '#cfe6ff' };

export function createGhost(look, keys, { tint = 'unknown', opacity = 0.62 } = {}) {
  const who = createCharacter(look);
  const mats = new Map();
  let now = null, clock = 0;
  who.setMoves(() => (now ? ghostPose(now, clock) : {}));
  // Its own see-through copies of the look's materials (the look's are shared with the living player).
  const veil = (m) => {
    if (!mats.has(m)) {
      const c = m.clone();
      c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey;
      c.transparent = true; c.opacity = opacity; c.depthWrite = true;
      if (c.emissive) { c.emissive.set(TINT[tint]); c.emissiveMap = null; c.emissiveIntensity = 0.28; } else if (c.color) c.color.lerp(new THREE.Color(TINT[tint]), 0.3);
      mats.set(m, c);
    }
    return mats.get(m);
  };
  const ready = who.ready.then(() => {
    who.shadow.visible = false;
    who.root.traverse((o) => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(veil) : veil(o.material); });
  });
  return {
    root: who.root, ready, keys,
    end: keys[keys.length - 1].t,
    at(t, dt = 0.016) {
      clock = t; now = sampleTrack(keys, t);
      who.root.position.set(now.x, now.pose === 'lie' ? 0.62 : now.pose === 'sit' ? 0.08 : 0, now.z);
      who.root.rotation.y = now.ry;
      who.activity(now.pose === 'lie' ? 'lie' : null);
      who.animate(dt, Math.min(1, now.walk / 3.2), now.pose === 'sit' || now.pose === 'lie');
      return now;
    },
    dispose() { who.root.removeFromParent(); for (const m of mats.values()) m.dispose(); mats.clear(); },
  };
}
