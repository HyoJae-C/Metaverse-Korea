// The first sunrise of 2027 seen from Baegundae (Yozi 2026-12-31: "the first
// sun should be grander"), one morning only. Its sky is FIRST_SUN: a great
// gold sun with beams, all over Seoul (core/sunset-sky.js `own`). Here, round
// the top: a sea of clouds under the rock that goes from the night's blue to
// rose and gold, flocks of birds across the sun, and drums that quicken until
// the sun stands on the horizon, where the great bell sounds.
// game/newyear-tower.js runs it from 7:20 KST.
import * as THREE from 'three';
import { smooth } from '../core/show-clock.js';
import { SUNRISE, END, HANDOVER } from '../core/newyear-show.js';

export const FIRST_SUN = {
  id: 'first', haze: 0xf2502a, mid: 0xd8604a, top: 0x2b2c70, glow: 0xff7a1c,
  cover: 0.52, stretch: 5, ripple: 0, lit: 0xffb060, dark: 0x6e3458, rays: 0.7, disc: 3.3, sun: 0xffe09a, glint: 1.8,
  water: 0xe8905a, light: 0xffa050,
};

// Drum beats in seconds before the sun stands on the horizon: slow, then a roll.
export const DRUMS = (() => { const out = []; for (let t = -30, gap = 3; t < -0.15; t += gap, gap = Math.max(0.28, gap * 0.9)) out.push(+t.toFixed(2)); return out; })();
const BELLS = [0, 9, 18];
const FLOCKS = [{ from: 35, side: -1, up: 11 }, { from: 130, side: 1, up: 17 }], FLIGHT = 55; // seconds after sunrise; which side they come from; m over the eye
const BIRDS = 15;

const VERT = `attribute vec2 aSeed; uniform vec3 uSunDir; uniform float uTime; varying vec2 vUv; varying float vSun; varying float vSeed;
void main() {
  vUv = uv; vSeed = aSeed.x;
  vec4 at = instanceMatrix * vec4(position, 1.0);
  at.y += sin(uTime * 0.05 + aSeed.x * 6.28) * 2.0;
  vec4 mid = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  vSun = max(dot(normalize(mid.xz), normalize(uSunDir.xz)), 0.0);
  gl_Position = projectionMatrix * modelViewMatrix * at;
}`;
const FRAG = `uniform sampler2D uMap; uniform vec3 uLit; uniform vec3 uShade; uniform vec3 uGold; uniform float uOn; uniform float uGlow; varying vec2 vUv; varying float vSun; varying float vSeed;
void main() {
  float a = texture2D(uMap, vec2(vSeed > 0.5 ? 1.0 - vUv.x : vUv.x, vUv.y)).a;
  vec3 c = mix(uShade, uLit, smoothstep(0.25, 0.85, vUv.y));
  c = mix(c, uGold, pow(vSun, 5.0) * uGlow * smoothstep(0.2, 0.8, vUv.y));
  gl_FragColor = vec4(c, a * uOn);
  #include <colorspace_fragment>
}`;

function cloudPicture() { // a flat-bottomed heap of soft puffs
  const c = document.createElement('canvas'); c.width = 256; c.height = 96;
  const x = c.getContext('2d');
  const puff = (px, py, r, a) => { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(0.55, `rgba(255,255,255,${a * 0.6})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); };
  for (let i = 0; i < 26; i++) { const u = i / 25, h = Math.sin(u * Math.PI), wob = Math.abs(Math.sin(i * 2.4)); puff(26 + u * 204, 66 - h * 22 * wob, 14 + h * 16 * (0.6 + wob * 0.4), 0.75); }
  return new THREE.CanvasTexture(c);
}

// peak: the flag's foot in the world; sun(): the sky's own sun (core/sunset-sky.js); sfx()
export function createFirstSunrise({ scene, peak, sun, sfx = () => null, light = false }) {
  const root = new THREE.Group();
  root.name = 'first-sunrise'; root.position.copy(peak);
  const n = light ? 70 : 130, seeds = new Float32Array(n * 2), rnd = (i) => { const s = Math.sin(i * 127.1 + 31.7) * 43758.5453; return s - Math.floor(s); };
  const geo = new THREE.PlaneGeometry(1, 1), map = cloudPicture();
  geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 2));
  const uni = { uMap: { value: map }, uSunDir: { value: new THREE.Vector3(1, 0, 0) }, uTime: { value: 0 }, uOn: { value: 0 }, uGlow: { value: 0 }, uLit: { value: new THREE.Color() }, uShade: { value: new THREE.Color() }, uGold: { value: new THREE.Color(0xffd27a) } };
  const sea = new THREE.InstancedMesh(geo, new THREE.ShaderMaterial({ uniforms: uni, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide }), n);
  sea.name = 'first-sunrise-clouds'; sea.renderOrder = -0.5; sea.frustumCulled = false; sea.userData.noShadow = true;
  const at = new THREE.Object3D();
  for (let i = 0; i < n; i++) { // (the far ones first: they are drawn in this order)
    const far = 1 - i / n, d = 190 + far * 620, a = i * 2.39996 + rnd(i) * 0.5, w = d * (0.5 + rnd(i + 200) * 0.3);
    at.position.set(Math.cos(a) * d, -24 - rnd(i + 300) * 16 - d * 0.03, Math.sin(a) * d);
    at.rotation.set(0, Math.atan2(-at.position.x, -at.position.z), 0);
    at.scale.set(w, w * (0.22 + rnd(i + 400) * 0.08), 1); at.updateMatrix(); sea.setMatrixAt(i, at.matrix); seeds[i * 2] = rnd(i + 500);
  }
  // Under them a level floor of cloud, so no ground shows between.
  const floor = new THREE.Mesh(new THREE.RingGeometry(70, 880, 48, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false }));
  floor.position.y = -58; floor.renderOrder = -0.6; floor.userData.noShadow = true; floor.name = 'first-sunrise-floor';
  // Birds: two wings each, dark against the sky.
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.28, 0, 0, 0.34, 1.5, 0, 0.16], 3));
  const birds = new THREE.InstancedMesh(wing, new THREE.MeshBasicMaterial({ color: '#4a2a34', side: THREE.DoubleSide, fog: false }), BIRDS * 2);
  birds.name = 'first-sunrise-birds'; birds.frustumCulled = false; birds.userData.noShadow = true; birds.visible = false;
  root.add(floor, sea, birds); scene.add(root);

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), size = new THREE.Vector3(2.2, 2.2, 2.2), ahead = new THREE.Vector3(1, 0, 0), across = new THREE.Vector3();
  const mix3 = (out, k, night, rose, day) => (k < 1 ? out.set(night).lerp(tmp.set(rose), k) : out.set(rose).lerp(tmp.set(day), k - 1)), tmp = new THREE.Color();
  function fly(s) {
    const f = FLOCKS.find((o) => s > o.from && s < o.from + FLIGHT);
    birds.visible = !!f; if (!f) return;
    const along = (((s - f.from) / FLIGHT) * 2 - 1) * -f.side * 95, yaw = Math.atan2(-across.z * -f.side, across.x * -f.side); // (a wing's length lies along its x, the bird flies along -z)
    for (let i = 0; i < BIRDS; i++) {
      const row = Math.ceil(i / 2), sd = i % 2 ? 1 : -1, back = row * 5, wide = sd * row * 3.6, flap = Math.sin(s * 5.2 + i * 1.7) * 0.55 + 0.12;
      v.copy(ahead).multiplyScalar(130 + wide).addScaledVector(across, along + f.side * back); v.y = f.up + Math.sin(s * 0.6 + i) * 0.5 + row * 0.35;
      for (const k of [0, 1]) { q.setFromEuler(e.set(0, yaw - Math.PI / 2 + (k ? Math.PI : 0), flap, 'YXZ')); birds.setMatrixAt(i * 2 + k, m.compose(v, q, size)); }
    }
    birds.instanceMatrix.needsUpdate = true;
  }
  let last = null;
  return {
    root,
    update(t, dt, near) {
      root.visible = near;
      const s = t - SUNRISE, dir = sun()?.dome.material.uniforms.uSun.value;
      if (near && last != null && s > last && s - last < 2) {
        for (const b of DRUMS) if (last < b && s >= b) sfx()?.boom?.(0.35 + 0.5 * (1 + b / 30));
        for (const b of BELLS) if (last < b && s >= b) { if (!b) sfx()?.boom?.(1); sfx()?.bigBell?.(1); }
      }
      last = s;
      if (!near) return;
      if (dir && Math.hypot(dir.x, dir.z) > 0.1) { ahead.set(dir.x, 0, dir.z).normalize(); uni.uSunDir.value.copy(ahead); }
      across.set(-ahead.z, 0, ahead.x);
      const k = smooth((s + 420) / 400) + smooth(s / 420); // 0 night, 1 rose, 2 morning
      mix3(uni.uLit.value, k, '#3a4468', '#ffa47c', '#ffe9cc'); mix3(uni.uShade.value, k, '#1c2440', '#9a5068', '#dba088');
      uni.uGlow.value = smooth((s + 200) / 220);
      uni.uTime.value = t % 1000;
      uni.uOn.value = smooth((t - HANDOVER) / 30) * (1 - smooth((t - END + 150) / 140));
      floor.material.color.copy(uni.uShade.value).lerp(uni.uLit.value, 0.3); floor.material.opacity = 0.95 * uni.uOn.value;
      fly(s);
    },
    dispose() { root.removeFromParent(); geo.dispose(); map.dispose(); sea.material.dispose(); floor.geometry.dispose(); floor.material.dispose(); wing.dispose(); birds.material.dispose(); },
  };
}
