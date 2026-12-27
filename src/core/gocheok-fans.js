// The crowd in Gocheok Sky Dome (core/gocheok-hall.js): the game's own
// characters, photographed once from five sides (standing and sitting, a light
// stick up in one hand: tools/gocheok-fans/bake.mjs → public/assets/gocheok/
// fans.webp) and drawn as flat cards that always face you, showing the side
// you would see. One InstancedMesh, two triangles a person.
import * as THREE from 'three';

export const FAN_CELL = [96, 128]; // px of one picture
export const FAN_VIEWS = { w: 1.2, h: 1.6, n: 5 }; // metres it covers; front, front-side, side, back-side, back
export const FAN_URL = 'assets/gocheok/fans.webp';
// (columns of the sheet; rows: the five sides standing, then sitting)
export const FAN_LOOKS = [
  { model: 'hoodie-black', hairStyle: 'bob', dye: 'brown', skin: 'fair' },
  { model: 'varsity-navy', hairStyle: 'short', dye: 'black', skin: 'warm' },
  { model: 'knit-cream', hairStyle: 'long', dye: 'black', skin: 'light' },
  { model: 'basic', shirt: 'coral', pants: 'denim', hairStyle: 'twin', dye: 'blonde', skin: 'fair' },
  { model: 'jacket-indigo', hairStyle: 'comma', dye: 'brown', skin: 'tan' },
  { model: 'sweat-pistachio', hairStyle: 'pony', dye: 'ash', skin: 'fair' },
  { model: 'basic', shirt: 'lilac', pants: 'black', hairStyle: 'curly', dye: 'black', skin: 'deep' },
  { model: 'hoodie-orange', hairStyle: 'hush', dye: 'red', skin: 'light' },
  { model: 'breton-navy', hairStyle: 'hime', dye: 'black', skin: 'fair', head: 'beret' },
  { model: 'track-blue', hairStyle: 'short', dye: 'silver', skin: 'warm', head: 'cap' },
  { model: 'cardigan-brown', hairStyle: 'wave', dye: 'pink', skin: 'fair' },
  { model: 'shirt-white', hairStyle: 'dandy', dye: 'black', skin: 'warm' },
  { model: 'varsity-green', hairStyle: 'layered', dye: 'blue', skin: 'light' },
  { model: 'basic', shirt: 'butter', pants: 'navy', hairStyle: 'bangs', dye: 'purple', skin: 'fair' },
  { model: 'knit-grey', hairStyle: 'afro', dye: 'black', skin: 'deep' },
  { model: 'jersey-red', hairStyle: 'bun', dye: 'brown', skin: 'tan' },
];
const COLS = FAN_LOOKS.length, ROWS = FAN_VIEWS.n * 2;
export const FOCUS = [0, -8]; // where everyone looks (x, z): between the two stages

// aSeat: a random number 0–20, angle round the hall, z, the word seat (-1, 0 or 1).
// aKind: which look, 1 sitting / 0 standing, 0–1 when they come in (uFill).
const PLACE = `
  attribute vec4 aSeat; attribute vec3 aKind;
  uniform float uTime, uBeat, uHop, uFill; uniform vec3 uMe; uniform vec2 uOthers[6];
  vec3 at, side, look; float hop; bool gone;
  bool near() { for (int i = 0; i < 6; i++) if (distance(at.xz, uOthers[i]) < .8) return true; return false; } // (room for the other players)
  void place() {
    at = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz;
    vec3 cm = uMe - cameraPosition; float cu = clamp(dot(at - cameraPosition, cm) / dot(cm, cm), 0., 1.);
    gone = aKind.z > uFill || near() || distance(at.xz, uMe.xz) < 1.1 || (distance(at.xz, (cameraPosition + cm * cu).xz) < .8 && distance(at, uMe) < 9.) || distance(at, cameraPosition) < 2.8;
    vec3 c = cameraPosition - at; c.y = 0.; c = normalize(c);
    side = vec3(c.z, 0., -c.x);
    look = normalize(vec3(${FOCUS[0].toFixed(1)} - at.x, 0., ${FOCUS[1].toFixed(1)} - at.z));
    hop = abs(sin(uBeat * 3.14159 + (fract(aSeat.x * 3.3) - .5) * .7)) * uHop * (.5 + .5 * fract(aSeat.x * 7.3)) * (1. - .6 * aKind.y);
  }`;

export function fanMeshes(seats, u) {
  const n = seats.length, seat = new THREE.InstancedBufferAttribute(new Float32Array(seats.flatMap((s) => s.seat)), 4);
  const kind = new THREE.InstancedBufferAttribute(new Float32Array(seats.flatMap((s) => s.kind)), 3);
  const instanced = (geo, material, name) => {
    geo.setAttribute('aSeat', seat); geo.setAttribute('aKind', kind);
    const m = new THREE.InstancedMesh(geo, material, n), o = new THREE.Matrix4();
    seats.forEach((s, i) => m.setMatrixAt(i, o.makeTranslation(s.x, s.y, s.z)));
    m.frustumCulled = false; m.name = name;
    return m;
  };
  // Until the sheet is here the cards are left out (a see-through pixel).
  const blank = new THREE.DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true;
  const map = { value: blank };
  const people = instanced(new THREE.PlaneGeometry(FAN_VIEWS.w, FAN_VIEWS.h).translate(0, FAN_VIEWS.h / 2, 0), new THREE.ShaderMaterial({
    uniforms: { ...u, map },
    side: THREE.DoubleSide,
    vertexShader: `${PLACE} uniform vec3 uA; uniform float uHouse; varying vec2 vUv; varying vec3 vC, vG;
      void main() {
        place();
        if (gone) { gl_Position = vec4(2., 2., 2., 1.); return; }
        float front = dot(look, normalize(vec3(-side.z, 0., side.x))), right = dot(look, side);
        float view = floor(acos(clamp(front, -1., 1.)) / .785398 + .5);
        vec2 q = right > 0. ? vec2(1. - uv.x, uv.y) : uv;
        vUv = vec2((aKind.x + mix(.01, .99, q.x)) / ${COLS}., 1. - (aKind.y * ${FAN_VIEWS.n}. + view + 1. - mix(.005, .995, q.y)) / ${ROWS}.);
        float lit = exp(-distance(at, vec3(0., -2., -24.)) / 26.);
        vC = vec3(.17 + .45 * lit) + uA * (.03 + .13 * lit) * (1. - uHouse) + vec3(.5) * uHouse;
        vG = uA * .04 * uv.y * (1. - uHouse);
        gl_Position = projectionMatrix * viewMatrix * vec4(at + side * position.x + vec3(0., position.y + hop * .16 - .27 * aKind.y, 0.), 1.); // (sitting: feet on the step)
      }`,
    fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying vec3 vC, vG;
      void main() { vec4 t = texture2D(map, vUv); if (t.a < .5) discard; gl_FragColor = vec4(t.rgb * vC + vG, 1.);
      #include <colorspace_fragment>
      }`,
  }), 'gocheok-crowd');

  const stick = document.createElement('canvas'); stick.width = stick.height = 64;
  const g = stick.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.2, 'rgba(255,255,255,.95)'); r.addColorStop(0.34, 'rgba(255,255,255,.32)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(30, 40, 4, 22); // its handle
  const lights = instanced(new THREE.PlaneGeometry(0.8, 0.8), new THREE.ShaderMaterial({
    uniforms: { ...u, map: { value: new THREE.CanvasTexture(stick) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    // uRip: my light stick's wave going out (x, z, how far it has come, how strong); uRipC its colour.
    vertexShader: `${PLACE} uniform float uWave, uWords, uOn, uFlash; uniform vec3 uA, uB, uRipC; uniform vec4 uRip; varying vec2 vUv; varying vec3 vC;
      void main() {
        place();
        if (gone || uOn < .01) { gl_Position = vec4(2., 2., 2., 1.); return; }
        vUv = uv;
        float swing = sin(uBeat * 1.5708 + (fract(aSeat.x * 5.1) - .5) * .8) * .16;
        vec3 c = mix(uA, uB, smoothstep(.25, .75, .5 + .5 * sin(aSeat.y * 3. + aSeat.z * .16 - uTime * 2.4)) * uWave);
        c = mix(c, vec3(1.1), uFlash) * (.75 + .5 * fract(aSeat.x * 3.7));
        if (aSeat.w > -.5) c = mix(c, mix(uA * .16, vec3(1.25, 1.05, .7), aSeat.w), uWords);
        float rd = distance(at.xz, uRip.xy) - uRip.z;
        c = mix(c, uRipC * 1.5, uRip.w * exp(-rd * rd / 14.));
        vC = c * uOn;
        float hand = dot(look, side) > 0. ? -1. : 1.; // (the mirrored pictures hold it in the other hand)
        vec3 tip = at + vec3(look.z, 0., -look.x) * hand * HAND_X + look * HAND_F + side * swing + vec3(0., mix(HAND_Y, HAND_SIT, aKind.y) + hop * .16 - abs(swing) * .25, 0.);
        vec4 mv = viewMatrix * vec4(tip, 1.);
        float s = 1. + clamp(-mv.z / 60., 0., 1.) * .9 + max(aSeat.w, 0.) * uWords * .7; // (far ones stay big enough to see)
        gl_Position = projectionMatrix * (mv + vec4(position.xy * s, .12, 0.));
      }`.replace('HAND_X', '-.36').replace('HAND_F', '.12').replace('HAND_Y', '1.24').replace('HAND_SIT', '1.02'),
    fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying vec3 vC;
      void main() { float a = texture2D(map, vUv).a; gl_FragColor = vec4((vC + vec3(.55) * smoothstep(.85, 1., a) * step(.02, vC.r + vC.g + vC.b)) * a, a); }`,
  }), 'gocheok-sticks');
  lights.renderOrder = 5;
  const ready = typeof Image === 'undefined' ? Promise.resolve() : new THREE.TextureLoader().loadAsync(FAN_URL).then((t) => {
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2;
    map.value = t; blank.dispose();
  }).catch((e) => console.warn('fans', e));
  return { people, lights, ready };
}
