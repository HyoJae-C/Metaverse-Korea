// The northern lights over Rovaniemi (Yozi 12-24: "오로라도 더 멋있게 하고 항상 있지
// 않게"): most of the time a sky full of stars, and once in every quarter of an
// hour, by the shared clock, a short and mighty show that everyone in the village
// sees at once. A glow behind the woods and a chime call you first; then curtains
// of rays rise, fold over the whole sky, flare purple and pink, and go.
import * as THREE from 'three';
import { canvasTex } from './three-kit.js';

export const AURORA_SLOT = 15 * 60e3;
export const CALL = 9, SHOW = 95; // seconds: the glow that calls you, the show itself
const hash = (n) => { const s = Math.sin(n * 53.31 + 9.1) * 43758.5453; return s - Math.floor(s); };
const step = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

export const auroraStart = (k) => k * AURORA_SLOT + 60e3 + hash(k) * (AURORA_SLOT - (CALL + SHOW) * 1000 - 120e3); // ms: slot k's call

// Now: { k, t (seconds from the call), call (0-1), power (0-1: how bright), flare (0-1: the purple and pink) } or null.
export function auroraAt(now) {
  const k = Math.floor(now / AURORA_SLOT), start = auroraStart(k), t = (now - start) / 1000;
  if (t < 0 || t > CALL + SHOW) return null;
  const s = t - CALL;
  return { k, t, start, call: step(0, 5, t) * (1 - step(CALL, CALL + 14, t)), power: step(-2, 16, s) * (1 - step(SHOW - 16, SHOW, s)), flare: step(34, 46, s) * (1 - step(66, 80, s)) };
}

const VERT = `
uniform float t, seed, tall, amp; uniform vec3 mid; uniform vec2 along;
varying vec2 q; varying float fold;
void main() {
  float u = position.x, v = position.y;
  float a = u * 3.1 + t * .10 + seed, b = u * 7.7 - t * .16 + seed * 2.3, c = u * 19. + t * .45 + seed;
  vec2 side = normalize(vec2(-along.y, along.x));
  float off = sin(a) * amp + sin(b) * amp * .42 + sin(c) * amp * .10;
  fold = cos(a) * 3.1 * amp + cos(b) * 7.7 * .42 * amp + cos(c) * 1.9 * amp;
  vec3 p = mid + vec3(along.x, 0., along.y) * u + vec3(side.x, 0., side.y) * off;
  p.y += v * tall * (.72 + .28 * sin(u * 5. + t * .21 + seed)) + sin(u * 4. - t * .13 + seed) * 5.;
  q = vec2(u, v);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`;
const FRAG = `
uniform sampler2D noise; uniform float t, seed, power, flare, len;
varying vec2 q; varying float fold;
void main() {
  float u = q.x, v = q.y;
  float fine = texture2D(noise, vec2(u * 2.1 + t * .006 + seed, .2)).r, wide = texture2D(noise, vec2(u * .55 - t * .011 + seed * .7, .7)).r;
  float ray = fine * .65 + wide * .6;                      // rays side by side, some far taller
  float reach = .22 + .9 * wide * wide + .25 * fine;
  float body = smoothstep(0., .045, v) * exp(-v / reach * 2.6) * (.35 + ray * 1.15);
  float hem = smoothstep(0., .02, v) * exp(-v * 26.) * (.5 + ray);  // the bright lower hem
  float thick = 1. + min(.9, abs(fold) / len * 1.1);       // brighter where the curtain folds edge on
  float run = .72 + .5 * smoothstep(.35, 1., sin(u * 7. - t * (1.1 + flare * 1.5) + seed)); // a wave of light runs along it
  float ends = smoothstep(1., .62, abs(u));
  vec3 green = vec3(.16, 1., .50), teal = vec3(.06, .62, .70), violet = vec3(.56, .20, 1.), pink = vec3(1., .24, .62);
  vec3 col = mix(green, teal, smoothstep(.10, .42, v));
  col = mix(col, violet, smoothstep(.26, .85, v) * (.55 + .45 * flare));
  col = mix(col, pink, flare * .55 * smoothstep(.45, 0., v) * smoothstep(.5, .95, wide));
  vec3 lit = col * body * .92 + mix(vec3(.30, 1., .55), pink, flare * .85) * hem * .42;
  gl_FragColor = vec4(lit * thick * run * ends * power * (1. + flare * .3), 1.);
}`;

// light: a plain phone (fewer curtains, fewer folds). hemi: the scene's sky light, tinted while it shines.
export function createAurora(scene, { light = false, hemi = null, ice = [] } = {}) {
  const noise = canvasTex(512, 2, (g) => { // two rows of smooth noise that wraps round
    for (const [row, n] of [[0, 64], [1, 21]]) {
      const pts = Array.from({ length: n }, (_, i) => hash(i * 3.7 + row * 91));
      for (let x = 0; x < 512; x++) { const f = x / 512 * n, i = Math.floor(f), k = f - i, s = k * k * (3 - 2 * k), c = Math.round((pts[i] * (1 - s) + pts[(i + 1) % n] * s) * 255); g.fillStyle = `rgb(${c},${c},${c})`; g.fillRect(x, row, 1, 1); }
    }
  });
  noise.wrapS = THREE.RepeatWrapping; noise.magFilter = noise.minFilter = THREE.LinearFilter; noise.generateMipmaps = false; noise.colorSpace = THREE.NoColorSpace;
  const n = light ? 90 : 170, strip = new THREE.PlaneGeometry(2, 1, n, 1).translate(0, 0.5, 0);
  strip.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
  // [middle, half its length as (x, z), height, how widely it folds]: two in the north, one far west, two right over the village.
  const all = [[[-10, 24, -128], [150, 8], 74, 17], [[18, 52, -62], [150, -26], 70, 21], [[0, 78, 6], [152, 34], 58, 24], [[-120, 30, 10], [20, 130], 66, 15], [[30, 92, 58], [140, 50], 46, 20]];
  const group = new THREE.Group(), mats = [];
  for (const [i, [mid, along, tall, amp]] of all.slice(0, light ? 3 : 5).entries()) {
    const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
      uniforms: { noise: { value: noise }, t: { value: 0 }, seed: { value: i * 2.17 + 0.4 }, power: { value: 0 }, flare: { value: 0 }, tall: { value: tall }, amp: { value: amp }, len: { value: Math.hypot(...along) }, mid: { value: new THREE.Vector3(...mid) }, along: { value: new THREE.Vector2(...along) } } });
    const mesh = new THREE.Mesh(strip, m); mesh.renderOrder = -1; mesh.frustumCulled = false; group.add(mesh); mats.push(m);
  }
  // The glow low behind the northern woods that comes first.
  const glowTex = canvasTex(4, 64, (g) => { const f = g.createLinearGradient(0, 0, 0, 64); f.addColorStop(0, 'rgba(40,220,140,0)'); f.addColorStop(0.75, 'rgba(60,240,160,.42)'); f.addColorStop(1, 'rgba(130,255,200,.8)'); g.fillStyle = f; g.fillRect(0, 0, 4, 64); });
  const glow = new THREE.Mesh(new THREE.CylinderGeometry(165, 165, 46, 40, 1, true, Math.PI * 0.55, Math.PI * 0.9), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, fog: false }));
  glow.position.y = 16; glow.renderOrder = -2; group.add(glow);
  // Its light on the ice.
  const shine = new THREE.MeshBasicMaterial({ color: '#39ffa0', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  for (const o of ice) { const m = new THREE.Mesh(new THREE.CircleGeometry(o.r, 40).rotateX(-Math.PI / 2), shine); m.position.set(o.x, 0.03, o.z); group.add(m); }
  group.visible = false; scene.add(group);
  const sky0 = hemi?.color.clone(), i0 = hemi?.intensity, green = new THREE.Color('#86ffc4'), pink = new THREE.Color('#e9a6ff'), now2 = new THREE.Color();
  return {
    // now: ms of the shared clock. Returns auroraAt(now).
    tick(now) {
      const a = auroraAt(now);
      group.visible = !!a;
      if (hemi && (a || this.was)) {
        const k = a ? a.power * (0.36 + 0.06 * Math.sin(now / 700)) : 0;
        now2.copy(green).lerp(pink, (a?.flare || 0) * 0.7); hemi.color.copy(sky0).lerp(now2, k); hemi.intensity = i0 * (1 + k * 0.25);
      }
      this.was = !!a;
      if (!a) return null;
      for (const m of mats) { m.uniforms.t.value = a.t + 40; m.uniforms.power.value = a.power; m.uniforms.flare.value = a.flare; }
      glow.material.opacity = Math.max(a.call * (0.75 + 0.25 * Math.sin(now / 260)), a.power * 0.4);
      shine.opacity = a.power * 0.15; shine.color.set('#39ffa0').lerp(pink, a.flare * 0.8);
      return a;
    },
    group,
  };
}
