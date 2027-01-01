// What you see from inside the Namsan cable car (Yozi 2027-01-01: the view
// changes once you are in, slower and finer): a scene of its own, drawn
// instead of the street while you ride (game/namsan-cable.js, 25 seconds).
//
//   outside the cabin as it leaves, then in at the window behind you (drag
//   to look round), then outside again as it pulls in under Namsan Tower;
//   the way down runs the same backwards.
//
// The ground north of Namsan (Inwangsan, Bugaksan, Bukhansan) is the real one
// from an elevation model, the buildings are the map's own at a quarter
// (public/cable-view.json, made by tools/cable-view/bake.py), each a box of
// one instanced mesh with its windows drawn by the shader. The colours follow
// the game's hour, weather, snow and season. Loaded with import() when you
// come to a station. Units: game metres, x east, z south, from the data's `c`.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { namsanTower } from '../core/namsan-tower.js';
import { createCharacter } from '../core/character.js';
import { stationBay } from '../core/cablecar.js';
import { makePrecip, darkness, hourNow } from '../core/weather.js';
import { leafColor, MIX } from '../core/season.js';
import { homesLit } from '../core/night-lights.js';
import { randomLook } from '../data/appearance.js';

const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;
const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x) => { const k = clamp(x); return k * k * (3 - 2 * k); };
const dirOf = (bear, e) => { const b = (bear * Math.PI) / 180, a = (e * Math.PI) / 180; return new THREE.Vector3(Math.sin(b) * Math.cos(a), Math.sin(a), -Math.cos(b) * Math.cos(a)); };

// ---- The light ----------------------------------------------------------------
// sunAt: [bearing, height] in degrees. The evening sun stands where it does in
// summer, over Ansan: in winter it would set behind Namsan, out of this view.
const LOOKS = {
  day: { top: '#3f86d6', mid: '#8fc3ee', hor: '#dcebf3', fog: '#c3dbea', sun: '#fff1d6', sunI: 2.5, hemi: '#cfe4ff', ground: '#b9ae98', hemiI: 1.45, sunAt: [215, 48], lit: 0, glow: '#fff4dc', glowK: 0.25, cloud: '#ffffff', shade: '#c4d3e4', stars: 0, near: 260, far: 5200 },
  sunset: { top: '#39457f', mid: '#c9708a', hor: '#ffc27a', fog: '#eaa07c', sun: '#ffac63', sunI: 2.7, hemi: '#b79ac9', ground: '#8a6a68', hemiI: 1.05, sunAt: [297, 9], lit: 0.33, glow: '#ffdf9c', glowK: 1, cloud: '#ffb89a', shade: '#8e6a94', stars: 0, near: 200, far: 4600 },
  night: { top: '#050a20', mid: '#101d45', hor: '#2f3a68', fog: '#1b2650', sun: '#8fa9ff', sunI: 0.55, hemi: '#4a5c9c', ground: '#2a2740', hemiI: 0.75, sunAt: [330, 40], lit: 1, glow: '#b7c8ff', glowK: 0.12, cloud: '#2a3766', shade: '#141d3f', stars: 1, near: 200, far: 4200 },
};
const GREY = new THREE.Color('#aeb7c0');
const OVERCAST = { clear: 0, cloudy: 0.5, fog: 0.8, rain: 0.8, snow: 0.65, storm: 1 };
// The look for how dark it is (0 day … 1 night: core/weather.js darkness) and the weather.
export function lookAt(dark, kind = 'clear') {
  const [a, b, k] = dark < 0.5 ? [LOOKS.day, LOOKS.sunset, smooth(dark / 0.4)] : [LOOKS.sunset, LOOKS.night, smooth((dark - 0.6) / 0.35)];
  const out = {}, o = OVERCAST[kind] || 0, n = smooth((dark - 0.6) / 0.35);
  for (const key of Object.keys(a)) {
    const u = a[key], v = b[key];
    out[key] = typeof u === 'string' ? new THREE.Color(u).lerp(new THREE.Color(v), k) : Array.isArray(u) ? (k < 0.5 ? u : v) : lerp(u, v, k);
  }
  if (a.sunAt[1] > b.sunAt[1] && b === LOOKS.sunset) out.sunAt = a.sunAt.map((v, i) => lerp(v, b.sunAt[i], k)); // (the sun sinks; the moon is simply there)
  const grey = GREY.clone().multiplyScalar(1 - 0.82 * n);
  for (const key of ['top', 'mid', 'hor', 'fog', 'cloud', 'shade', 'hemi']) out[key].lerp(grey, o * 0.75);
  out.sunI *= 1 - o * 0.7; out.glowK *= 1 - o; out.stars *= 1 - o; out.cover = o;
  if (kind !== 'clear' && kind !== 'cloudy') out.far *= kind === 'fog' ? 0.14 : 0.45;
  if (kind === 'fog') out.near = 20;
  return out;
}

// ---- The cabin ------------------------------------------------------------------
export const CAB = 0.45; // the cabin and the people in it, against the quarter-size city
const HANG = 4.7; // the cable over the cabin's floor, in the cabin's own metres
const SIDE = 1; // m from the line's middle to each cabin: what the stations' bays (half size) hold
// Where people stand, looking down the hill at the city: me first.
const SPOTS = [[0.25, -1.6, 0], [1.25, -1.1, 0.25], [-1.15, -1.5, 0.3], [-1.3, 0.2, 1.2], [1.3, 0.3, -1.2], [-0.45, -0.7, 0.1]];

function merged(parts) { // [[geometry, material]…] → one mesh a material
  const by = new Map();
  for (const [g, m] of parts) by.set(m, [...(by.get(m) || []), g.index ? g.toNonIndexed() : g]);
  const out = new THREE.Group();
  for (const [m, list] of by) out.add(new THREE.Mesh(mergeGeometries(list), m));
  return out;
}
function makeCabin(color, lamp) {
  const lam = (c) => new THREE.MeshLambertMaterial({ color: c }), parts = [];
  const box = (sx, sy, sz, x, y, z, m) => parts.push([new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z), m]);
  const W = 3.4, D = 4.2, H = 2.25, LOW = 0.46, red = lam(color), white = lam('#f7f3ea'), wood = lam('#c99a66'), seam = lam('#a97c4e'), metal = lam('#d5dade'), dark = lam('#3a3f46');
  box(W, 0.12, D, 0, -0.06, 0, wood);
  for (let i = -4; i <= 4; i++) box(0.02, 0.005, D, i * 0.38, 0.003, 0, seam);
  for (const s of [-1, 1]) {
    box(0.1, LOW, D, (s * W) / 2, LOW / 2, 0, red); box(W, LOW, 0.1, 0, LOW / 2, (s * D) / 2, red);
    box(0.06, LOW - 0.1, D - 0.2, s * (W / 2 - 0.06), LOW / 2, 0, white); box(W - 0.2, LOW - 0.1, 0.06, 0, LOW / 2, s * (D / 2 - 0.06), white);
    for (const z of [-D / 2, -0.7, 0.7, D / 2]) { const r = Math.abs(z) > 1 ? 0.07 : 0.035; parts.push([new THREE.CylinderGeometry(r, r, H - LOW, 8).translate((s * W) / 2, LOW + (H - LOW) / 2, z), white]); }
    const rail = (l, x, z, ry) => parts.push([new THREE.CylinderGeometry(0.035, 0.035, l, 8).rotateX(Math.PI / 2).rotateY(ry).translate(x, LOW + 0.07, z), metal]);
    rail(D - 0.3, s * (W / 2 - 0.16), 0, 0); rail(W - 0.3, 0, s * (D / 2 - 0.16), Math.PI / 2);
    // The roof: red sides, glass down the middle (the tower shows through it).
    box(0.85, 0.2, D + 0.14, s * (W / 2 - 0.36), H + 0.08, 0, red); box(W, 0.2, 0.22, 0, H + 0.08, s * (D / 2 - 0.04), red);
    box(0.75, 0.05, D - 0.1, s * (W / 2 - 0.42), H - 0.03, 0, white); box(0.12, 0.02, D - 1.2, s * 1.25, H - 0.065, 0, lamp);
  }
  box(W, 0.2, 0.5, 0, H + 0.08, 0, red);
  box(0.16, 2.2, 0.16, 0, H + 1.3, 0, dark); box(0.3, 0.3, 1.5, 0, HANG, 0, dark);
  const g = merged(parts);
  g.scale.setScalar(CAB);
  return g;
}

// ---- The scene --------------------------------------------------------------------
function build(data, { lowSpec = false } = {}) {
  const S = new THREE.Scene(), U = { t: { value: 0 }, lit: { value: 0 }, share: { value: 0.3 } };
  S.fog = new THREE.Fog('#ffffff', 200, 5000);
  const su = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, sd: { value: new THREE.Vector3() }, gk: { value: 0 }, stars: { value: 0 }, cl: { value: new THREE.Color() }, sh: { value: new THREE.Color() }, cover: { value: 0 }, t: U.t };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(5500, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: su,
    vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 top,mid,hor,glow,sd,cl,sh; uniform float gk,stars,t,cover;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fb(vec2 p){ float a=.5,s=0.; for(int i=0;i<${lowSpec ? 3 : 5};i++){ s+=a*n(p); p=p*2.03+7.1; a*=.5; } return s${lowSpec ? '+.06' : ''}; }
      void main(){ vec3 v=normalize(d); float e=max(v.y,0.);
        vec3 c=mix(hor,mid,smoothstep(0.,.17,e)); c=mix(c,top,smoothstep(.1,.62,e));
        float s=max(dot(v,sd),0.); c+=glow*gk*(pow(s,7.)*.32+pow(s,60.)*.5);
        c=mix(c,vec3(1.,.97,.88),smoothstep(.99935,.99965,s)*(1.-cover));
        vec2 q=v.xz/(e+.16)*vec2(1.15,1.55); q.x+=t*.006; float f=fb(q), lo=mix(.5,.28,cover);
        float m=smoothstep(lo,lo+.28,f)*smoothstep(.015,.12,e)*(1.-smoothstep(.55,.95,e)*.5);
        float li=clamp((f-fb(q+sd.xz*.18))*2.6+.55,0.,1.); c=mix(c,mix(sh,cl,li),m*.82);
        if(stars>.01){ vec3 g=floor(v*260.); c+=stars*step(.9975,h(g.xy+g.z*17.))*smoothstep(.1,.4,e)*(1.-m)*(.45+.55*h(g.yz)); }
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  }));
  sky.frustumCulled = false;
  const sun = new THREE.DirectionalLight(), hemi = new THREE.HemisphereLight();
  S.add(sky, sun, hemi);

  // The ground: a wide coarse sheet, and a finer one round the line.
  const [cx, cz] = data.c, G = {}, paints = []; // paints: (snow) => the colours again, with that much snow lying
  for (const k of ['far', 'near']) { const g = data[k]; G[k] = { ...g, x: g.x - cx, z: g.z - cz, y: new Uint16Array(bytes(g.y)), m: new Uint8Array(bytes(g.m)) }; }
  const sample = (g, x, z) => { const u = clamp((x - g.x) / g.s, 0, g.w - 1.001), v = clamp((z - g.z) / g.s, 0, g.h - 1.001), i = u | 0, j = v | 0, p = u - i, q = v - j, o = j * g.w + i; return lerp(lerp(g.y[o], g.y[o + 1], p), lerp(g.y[o + g.w], g.y[o + g.w + 1], p), q); };
  const inside = (g, x, z, r = 0) => x > g.x + r && z > g.z + r && x < g.x + (g.w - 1) * g.s - r && z < g.z + (g.h - 1) * g.s - r;
  const groundY = (x, z) => sample(inside(G.near, x, z) ? G.near : G.far, x, z) / 4;
  const col = (h) => new THREE.Color(h), C = { city: col('#b3ab9b'), wood: col('#66794d'), wood2: col('#807352'), pine: col('#47694a'), rock: col('#cfc6b8'), snow: col('#f2f6fb') };
  const tint = new THREE.Color(), M = new THREE.Object3D();
  for (const k of ['far', 'near']) {
    const g = G[k], geo = new THREE.PlaneGeometry(1, 1, g.w - 1, g.h - 1), p = geo.attributes.position, c = new THREE.BufferAttribute(new Float32Array(p.count * 3), 3);
    for (let j = 0, n = 0; j < g.h; j++) for (let i = 0; i < g.w; i++, n++) {
      const x = g.x + i * g.s, z = g.z + j * g.s;
      p.setXYZ(n, x, g.y[n] / 4 - (k === 'far' && inside(G.near, x, z, g.s) ? 12 : 0), z); // (under the fine sheet)
    }
    geo.computeVertexNormals();
    geo.setAttribute('color', c);
    paints.push((snow) => {
      for (let j = 0, n = 0; j < g.h; j++) for (let i = 0; i < g.w; i++, n++) {
        const y = g.y[n] / 4, e = g.y[Math.min(n + 1, g.w * (j + 1) - 1)] / 4, s = g.y[Math.min(n + g.w, p.count - 1)] / 4, steep = Math.hypot(e - y, s - y) / g.s, r = hash(i * 1.7, j * 2.3);
        tint.copy(C.wood).lerp(C.wood2, r * 0.9).lerp(C.pine, hash(j, i) * 0.6)
          .lerp(C.rock, smooth((steep - 0.42) * 3) * smooth((y - 55) / 50)) // (Bukhansan's bare granite)
          .lerp(C.city, smooth((g.m[n] / 255) * 2.2) * (1 - smooth((y - 45) / 30)));
        if (snow) tint.lerp(C.snow, snow * (0.35 + 0.65 * r) * smooth(0.3 + y / 120));
        c.setXYZ(n, tint.r, tint.g, tint.b);
      }
      c.needsUpdate = true;
    });
    S.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true })));
  }

  // The buildings.
  const B = new Int16Array(bytes(data.b)), BY = new Uint16Array(bytes(data.by)), n = B.length / 6;
  const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), seed = new Float32Array(n), glass = new Float32Array(n);
  box.setIndex([...box.index.array].filter((_, i) => i < 18 || i > 23)); // (no undersides)
  const bm = new THREE.MeshLambertMaterial();
  bm.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { lit: U.lit, share: U.share });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float seed; attribute float glassy; varying vec3 vP; varying vec3 vN2; varying float vS; varying float vG;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vP=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); vN2=normal; vS=seed; vG=glassy;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vP; varying vec3 vN2; varying float vS; varying float vG; uniform float lit, share;
      float h2(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float wl=0.; vec3 wc=vec3(0.);
      if(vN2.y<.5){ vec2 uv=vec2(abs(vN2.x)>.5?vP.z:vP.x, vP.y)/vec2(vG>.5?.62:.95,.825); uv.x+=vS*9.; vec2 id=floor(uv), f=fract(uv);
        float aa=max(fwidth(uv.x),fwidth(uv.y)); vec2 w=vG>.5?vec2(.07,.13):vec2(.2,.24);
        float m=smoothstep(w.x-aa,w.x+aa,f.x)*smoothstep(w.x-aa,w.x+aa,1.-f.x)*smoothstep(w.y-aa,w.y+aa,f.y)*smoothstep(w.y*.6-aa,w.y*.6+aa,1.-f.y);
        m=mix(m,vG>.5?.66:.36,smoothstep(.35,.95,aa));
        vec3 g=vG>.5?vec3(.25,.42,.56):vec3(.27,.36,.46); g+=.16*h2(id+vS); diffuseColor.rgb=mix(diffuseColor.rgb,g,m*.85);
        float on=mix(step(1.-share,h2(id+vS*31.)),share,smoothstep(.5,1.2,aa));
        wc=mix(vec3(1.,.68,.32),vec3(1.,.9,.7),h2(id.yx+vS)); wc=mix(wc,vec3(.72,.86,1.),step(.8,h2(vec2(vS,id.y))));
        wl=m*on*lit*mix(1.,.42,smoothstep(.4,1.1,aa)); diffuseColor.rgb*=.8+.2*smoothstep(0.,2.5,vP.y); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=wc*wl*1.25;');
  };
  const city = new THREE.InstancedMesh(box, bm, n), caps = [];
  const WALL = ['#efe6d6', '#e6d3bd', '#f3efe8', '#d9dde0', '#e9c9b2', '#cfd8dc', '#dcae92', '#e8dcc0', '#c9d3c6', '#f0dfd3'], HIGH = ['#b6c9d8', '#dfe5ea', '#9fb7ca', '#cdd6dc', '#e8e2d6', '#8fa9bd'];
  for (let i = 0; i < n; i++) {
    const [x, z, w, d, a, f] = B.subarray(i * 6, i * 6 + 6), h = f * 0.825;
    M.position.set(x / 10, BY[i] / 10 - 0.6, z / 10); M.rotation.y = -a / 1000; M.scale.set(w / 20, h + 0.6, d / 20); M.updateMatrix();
    city.setMatrixAt(i, M.matrix);
    seed[i] = hash(x, z); glass[i] = f > 11 && hash(z, x) < 0.72 ? 1 : 0;
    if (f > 16) caps.push([x / 10, BY[i] / 10 + h + 0.8, z / 10]);
  }
  paints.push((snow) => {
    for (let i = 0; i < n; i++) { const x = B[i * 6], z = B[i * 6 + 1], list = B[i * 6 + 5] > 11 ? HIGH : WALL; city.setColorAt(i, tint.set(list[Math.floor(hash(x + 3, z) * list.length)]).lerp(C.snow, snow * 0.15)); }
    city.instanceColor.needsUpdate = true;
  });
  box.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 1));
  box.setAttribute('glassy', new THREE.InstancedBufferAttribute(glass, 1));
  city.frustumCulled = false;
  S.add(city);

  // The big roads, and after dark their traffic and the red lights on the tall roofs.
  const T = new Int16Array(bytes(data.tr)), N = T.length / 6;
  const road = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#7d7f86', polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -20 }), N);
  const pos = [], cl = [], run = [];
  for (let o = 0; o < T.length; o += 6) {
    const x = T[o] / 10, z = T[o + 1] / 10, y = Math.max(T[o + 2] / 10, groundY(x, z)) + 0.35, dx = T[o + 3] / 1000, dz = T[o + 4] / 1000, w = T[o + 5] / 10;
    M.position.set(x, y, z); M.rotation.y = Math.atan2(dx, dz); M.scale.set(w * 0.5, 1, 7.6); M.updateMatrix();
    road.setMatrixAt(o / 6, M.matrix);
    for (const s of [-1, 1]) { pos.push(x - dz * w * 0.14 * s, y + 0.35, z + dx * w * 0.14 * s); run.push(dx * s, dz * s, 3.2); cl.push(...(s * (dx * 0.4 - dz) > 0 ? [1, 0.25, 0.14] : [1, 0.86, 0.62])); } // (tail lights going away, headlights coming)
  }
  road.frustumCulled = false;
  S.add(road);
  const dotC = document.createElement('canvas'); dotC.width = dotC.height = 64;
  { const g = dotC.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(0.25, 'rgba(255,255,255,.75)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
  const dot = new THREE.CanvasTexture(dotC);
  const lights = [[caps.flat(), caps.flatMap(() => [1, 0.16, 0.1]), 5], [pos, cl, 2.6, run]].map(([at, c, size, extra]) => {
    const g = new THREE.BufferGeometry(), m = new THREE.PointsMaterial({ size, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    if (extra) {
      g.setAttribute('run', new THREE.Float32BufferAttribute(extra, 3));
      m.onBeforeCompile = (s) => { s.uniforms.t = U.t; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 run; uniform float t;').replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.xz+=run.xy*mod(t*run.z,7.);'); };
    }
    const q = new THREE.Points(g, m); q.frustumCulled = false; S.add(q);
    return q;
  });

  // The line, between the stations' real places, over the ground between them.
  const low = new THREE.Vector3(data.low[0] - cx, 0, data.low[1] - cz), top = new THREE.Vector3(data.top[0] - cx, 0, data.top[1] - cz);
  const up = new THREE.Vector3().subVectors(top, low).normalize(), side = new THREE.Vector3(-up.z, 0, up.x), heading = Math.atan2(up.x, up.z);
  low.y = groundY(low.x, low.z) + 1.4; top.y = groundY(top.x, top.z) + 1.2;
  let pk = 0.5, worst = -Infinity; // the pylon, where the ground comes nearest to the line
  for (let k = 0.15; k < 0.9; k += 0.01) { const c = groundY(lerp(low.x, top.x, k), lerp(low.z, top.z, k)) - lerp(low.y, top.y, k); if (c > worst) { worst = c; pk = k; } }
  const py = groundY(lerp(low.x, top.x, pk), lerp(low.z, top.z, pk)) + 8.5;
  const pathY = (k) => { const a = k < pk, u = a ? k / pk : (k - pk) / (1 - pk); return (a ? lerp(low.y, py, u) : lerp(py, top.y, u)) - 4 * u * (1 - u) * 2.2; };
  const at = (k, s = 0) => new THREE.Vector3(lerp(low.x, top.x, k), pathY(k), lerp(low.z, top.z, k)).addScaledVector(side, s * SIDE);
  const ropeM = new THREE.MeshLambertMaterial({ color: '#30353c' }), rope = HANG * CAB;
  for (const s of [-1, 1]) S.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...Array(41)].map((_, i) => at(i / 40, s).setY(pathY(i / 40) + rope))), 80, 0.03, 4), ropeM));
  const p0 = at(pk), gy = groundY(p0.x, p0.z), ph = p0.y + rope - gy, pm = new THREE.MeshLambertMaterial({ color: '#dfe3e6' });
  const pylon = merged([[new THREE.CylinderGeometry(0.2, 0.45, ph, 8).translate(0, ph / 2 - 0.3, 0), pm], [new THREE.BoxGeometry(SIDE * 2 + 0.8, 0.25, 0.4).translate(0, ph - 0.1, 0), pm]]);
  pylon.position.set(p0.x, gy, p0.z); pylon.rotation.y = heading;
  S.add(pylon);
  // The stations' bays, as on the street (core/cablecar.js), at half their size.
  for (const [p, end] of [[low, -1], [top, 1]]) { const g = new THREE.Group(); stationBay(g, 0, 0, 0, heading, 2.6, 2.6, { end, signAt: true }); g.position.copy(p).y -= 0.05; g.scale.setScalar(0.5); S.add(g); }
  const tower = new THREE.Group(), tx = data.tower[0] - cx, tz = data.tower[1] - cz;
  namsanTower(tower, 0);
  tower.scale.setScalar(0.75); tower.position.set(tx, groundY(tx, tz) - 1, tz);
  S.add(tower);

  // Namsan's woods along the line: pines, and round trees in the season's colours.
  const offLine = (x, z) => { const dx = tx - low.x, dz = tz - low.z, t = clamp(((x - low.x) * dx + (z - low.z) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - low.x - dx * t, z - low.z - dz * t); };
  const keep = [[low.x, low.z, 5], [top.x, top.z, 5], [tx, tz, 17]], trees = [[], []], most = lowSpec ? 1300 : 1800;
  for (let i = 0; i < n; i++) { const o = i * 6, x = B[o] / 10, z = B[o + 1] / 10; if (offLine(x, z) < 95) keep.push([x, z, Math.hypot(B[o + 2], B[o + 3]) / 40 + 1.2]); }
  for (let i = 0; i < 16000 && trees[0].length + trees[1].length < most; i++) {
    const x = (hash(i, 1) - 0.5) * 300, z = (hash(i, 2) - 0.5) * 340 + 10, d = offLine(x, z);
    if (d > 65 || hash(i, 6) < (d - 18) / 55 || keep.some(([a, b, r]) => Math.hypot(x - a, z - b) < r)) continue;
    const y = groundY(x, z);
    if (y < 17 || Math.abs((x - low.x) * up.z - (z - low.z) * up.x) < 2.6 && pathY(clamp(((x - low.x) * up.x + (z - low.z) * up.z) / low.clone().setY(0).distanceTo(top.clone().setY(0)))) - y < 4.2) continue; // (none in the cabins' way)
    trees[hash(i, 3) < 0.72 ? 0 : 1].push([x, y, z, hash(i, 4)]);
  }
  const pine = mergeGeometries([new THREE.ConeGeometry(0.95, 1.7, 5, 1, true).translate(0, 1.2, 0), new THREE.ConeGeometry(0.68, 1.5, 5, 1, true).translate(0, 2.1, 0)]);
  const round = mergeGeometries([new THREE.IcosahedronGeometry(1, 0).scale(0.78, 1.15, 0.78).translate(0, 2, 0), new THREE.CylinderGeometry(0.09, 0.13, 1.2, 3, 1, true).toNonIndexed().translate(0, 0.5, 0)]);
  const PINE = ['#3f6f4c', '#4c7f55', '#57895a'].map(col), GREEN = col('#6a9a50');
  trees.forEach((list, k) => {
    const m = new THREE.InstancedMesh(k ? round : pine, new THREE.MeshLambertMaterial({ flatShading: true }), list.length);
    list.forEach(([x, y, z, r], i) => { M.position.set(x, y - 0.3, z); M.rotation.y = r * 9; M.scale.setScalar(0.5 + r * 0.5); M.updateMatrix(); m.setMatrixAt(i, M.matrix); });
    paints.push((snow) => { list.forEach(([, , , r], i) => m.setColorAt(i, tint.copy(k ? leafColor(GREEN, r, MIX.wood) : PINE[(r * 3) | 0]).lerp(C.snow, snow * 0.6))); m.instanceColor.needsUpdate = true; });
    m.frustumCulled = false; S.add(m);
  });

  return { S, U, su, sun, hemi, lights, at, heading, tower, paints };
}

// createCableView(data, { lowSpec }): one scene, kept between rides.
//   start(opts)        a ride: { up, cabin, look, riders: [look…], weather kind, snow (0–1) }
//   update(k, t, dt, { yaw, pitch })   u 0…1 through the ride
//   render(renderer, aspect)
export function createCableView(data, opts) {
  const V = build(data, opts), cam = new THREE.PerspectiveCamera(58, 1, 0.06, 6000);
  const lamp = new THREE.MeshBasicMaterial(), cabins = ['#e8443a', '#f2b134'].map((c) => makeCabin(c, lamp));
  const glow = new THREE.PointLight('#ffdcaa', 0, 2.4, 1);
  glow.position.y = 1.2; // (in the cabin's own metres; the distance is the world's)
  for (const c of cabins) { c.rotation.y = V.heading; V.S.add(c); }
  let people = [], precip = null, snowAt = -1, ride = { up: true, mine: 0 };
  // Everything loaded and every shader made before the doors close.
  const person = (look) => createCharacter(look);
  const clear = () => { for (const p of people) p.ch.root.removeFromParent(); people = []; };

  function setSky(dark, kind, snow) {
    const L = lookAt(dark, kind), { su, U } = V;
    for (const [u, k] of [['top', 'top'], ['mid', 'mid'], ['hor', 'hor'], ['glow', 'glow'], ['cl', 'cloud'], ['sh', 'shade']]) su[u].value.copy(L[k]);
    su.gk.value = L.glowK; su.stars.value = L.stars; su.cover.value = L.cover; su.sd.value.copy(dirOf(...L.sunAt));
    V.S.fog.color.copy(L.fog); V.S.fog.near = L.near; V.S.fog.far = L.far;
    V.sun.color.copy(L.sun); V.sun.intensity = L.sunI; V.sun.position.copy(su.sd.value).multiplyScalar(300);
    V.hemi.color.copy(L.hemi); V.hemi.groundColor.copy(L.ground); V.hemi.intensity = L.hemiI;
    U.lit.value = L.lit; U.share.value = Math.max(0.1, Math.min(0.45, homesLit(hourNow()) * 0.7)); // (windows go out through the night, as on the street)
    for (const q of V.lights) { q.visible = L.lit > 0.02; q.material.opacity = clamp(L.lit * 1.4); }
    lamp.color.set(L.lit > 0.2 ? '#ffe6b8' : '#fffdf6'); glow.intensity = L.lit * 0.9;
    const s = Math.round(snow * 5) / 5;
    if (s !== snowAt) { snowAt = s; for (const f of V.paints) f(s); }
    if (precip) { precip.removeFromParent(); precip.geometry.dispose(); precip.material.dispose(); precip = null; }
    if (kind === 'rain' || kind === 'storm' || kind === 'snow') V.S.add(precip = makePrecip(kind));
  }
  setSky(0, 'clear', 0);

  return {
    scene: V.S, camera: cam, get people() { return people.length; },
    start({ up, cabin, look, riders = [], kind = 'clear', snow = 0 }) {
      clear();
      ride = { up, mine: cabin };
      setSky(darkness(), kind, snow);
      // Me, whoever got in with me, and travellers if that leaves it empty.
      const looks = [look, ...riders.slice(0, SPOTS.length - 1)];
      while (looks.length < 3) looks.push(randomLook());
      people = looks.map((l, i) => { const ch = person(l), [x, z, ry] = SPOTS[i]; ch.root.position.set(x, 0, z); ch.root.rotation.y = Math.PI + ry; cabins[cabin].add(ch.root); return { ch }; });
      cabins[cabin].add(glow);
    },
    // A friend's place while they join late (their state came after the doors closed).
    join(look) { if (people.length >= SPOTS.length) return; const ch = person(look), [x, z, ry] = SPOTS[people.length]; ch.root.position.set(x, 0, z); ch.root.rotation.y = Math.PI + ry; cabins[ride.mine].add(ch.root); people.push({ ch }); },
    update(u, t, dt, { yaw = 0, pitch = 0 } = {}, aspect = 1) {
      const E = 0.12, q = clamp(u), e = q < E ? (q * q) / (2 * E * (1 - E)) : q > 1 - E ? 1 - (1 - q) ** 2 / (2 * E * (1 - E)) : (q - E / 2) / (1 - E); // (soft start and stop)
      const k = ride.up ? e : 1 - e, v = ride.up ? q : 1 - q, mine = cabins[ride.mine], sway = Math.sin(t * 1.3) * 0.008 * Math.sin(Math.PI * q);
      V.U.t.value = t % 3600;
      cabins.forEach((c, i) => { c.position.copy(V.at(i === ride.mine ? k : 1 - k, i ? 1 : -1)); c.rotation.z = i ? -sway : sway; });
      for (const p of people) p.ch.animate(dt, 0);
      mine.updateMatrixWorld(true);
      const L = (x, y, z) => mine.localToWorld(new THREE.Vector3(x, y, z)), tall = aspect < 1, part = (a, b) => smooth((v - a) / (b - a));
      if (v < 0.18) { // beside the cabin, over its low end: the city it leaves
        const d = 1.25 - 0.3 * part(0, 0.18);
        cam.fov = tall ? 66 : 48; cam.position.copy(L(9 * d, 5.5 * d, 17 * d)); cam.lookAt(L(tall ? -1 : -4, -2.5, -16));
      } else if (v < 0.78) { // at the window, behind me
        const a = Math.PI - 0.28 + 0.5 * part(0.18, 0.78) + yaw, tilt = clamp(0.12 + pitch, -0.35, 0.8);
        cam.fov = tall ? 88 : 62; cam.position.copy(L(0.5, 1.86, 1.95)); cam.lookAt(L(0.5 + Math.sin(a) * 20, 1.86 - 20 * tilt, 1.95 + Math.cos(a) * 20));
      } else { // from below, the tower over the cabin
        const d = 1.05 + 0.2 * part(0.78, 1);
        cam.fov = tall ? 82 : 52; cam.position.copy(L(-5 * d, 0.2, -11 * d)); cam.lookAt(L(tall ? -1.5 : 3, 5.5, 10));
      }
      cam.aspect = aspect; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      if (precip) { const w = precip.userData.uniforms; w.uTime.value = t % 1000; w.uCenter.value.set(cam.position.x, cam.position.z); precip.position.y = cam.position.y - 9; }
    },
    render(renderer) { renderer.render(V.S, cam); },
    dispose() {
      clear();
      const shared = new Set(); V.tower.traverse((o) => { if (o.material) shared.add(o.material); }); // (the street's tower wears them too)
      V.S.traverse((o) => { o.geometry?.dispose(); if (o.material && !shared.has(o.material)) { o.material.map?.dispose(); o.material.dispose(); } if (o.isInstancedMesh) o.dispose(); });
    },
  };
}
