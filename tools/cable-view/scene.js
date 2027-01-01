// Draft of the Namsan cable car's own scene: the real ground (AWS terrain
// tiles) and the game's own quarter-size buildings north of Namsan, drawn as
// one instanced mesh, seen from inside the cabin. Units: game metres, x east,
// z south, from view.json's `c`.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { namsanTower } from '../../src/core/namsan-tower.js';
import { createCharacter } from '../../src/core/character.js';

const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;
const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x) => { const k = clamp(x); return k * k * (3 - 2 * k); };

export const LOOKS = {
  day: { top: '#3f86d6', mid: '#8fc3ee', hor: '#dcebf3', fog: '#c3dbea', sun: '#fff1d6', sunI: 2.5, hemi: '#cfe4ff', ground: '#b9ae98', hemiI: 1.45, sunAt: [215, 48], lit: 0, glow: '#fff4dc', glowK: 0.25, cloud: '#ffffff', shade: '#c4d3e4', stars: 0, near: 260, far: 5200 },
  sunset: { top: '#39457f', mid: '#c9708a', hor: '#ffc27a', fog: '#eaa07c', sun: '#ffac63', sunI: 2.7, hemi: '#b79ac9', ground: '#8a6a68', hemiI: 1.05, sunAt: [297, 9], lit: 0.33, glow: '#ffdf9c', glowK: 1, cloud: '#ffb89a', shade: '#8e6a94', stars: 0, near: 200, far: 4600 },
  night: { top: '#050a20', mid: '#101d45', hor: '#2f3a68', fog: '#1b2650', sun: '#8fa9ff', sunI: 0.55, hemi: '#4a5c9c', ground: '#2a2740', hemiI: 0.75, sunAt: [330, 40], lit: 1, glow: '#b7c8ff', glowK: 0.12, cloud: '#2a3766', shade: '#141d3f', stars: 1, near: 200, far: 4200 },
};
const dirOf = (bear, e) => { const b = bear * Math.PI / 180, a = e * Math.PI / 180; return new THREE.Vector3(Math.sin(b) * Math.cos(a), Math.sin(a), -Math.cos(b) * Math.cos(a)); };

export function buildScene(data, look, { snow = 0 } = {}) {
  const L = LOOKS[look], S = new THREE.Scene(), sunDir = dirOf(...L.sunAt);
  const fog = S.fog = new THREE.Fog(L.fog, L.near, L.far);
  const U = { t: { value: 0 }, lit: { value: L.lit } };
  // Sky
  const sky = new THREE.Mesh(new THREE.SphereGeometry(5500, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(L.top) }, mid: { value: new THREE.Color(L.mid) }, hor: { value: new THREE.Color(L.hor) }, glow: { value: new THREE.Color(L.glow) }, sd: { value: sunDir }, gk: { value: L.glowK }, stars: { value: L.stars }, cl: { value: new THREE.Color(L.cloud) }, sh: { value: new THREE.Color(L.shade) }, t: U.t },
    vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 top,mid,hor,glow,sd,cl,sh; uniform float gk,stars,t;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fb(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+7.1; a*=.5; } return s; }
      void main(){ vec3 v=normalize(d); float e=max(v.y,0.);
        vec3 c=mix(hor,mid,smoothstep(0.,.17,e)); c=mix(c,top,smoothstep(.1,.62,e));
        float s=max(dot(v,sd),0.); c+=glow*gk*(pow(s,7.)*.32+pow(s,60.)*.5); c=mix(c,vec3(1.,.97,.88),smoothstep(.99935,.99965,s)*step(.01,1.-stars*.0)*(stars>.5?.9:1.));
        vec2 q=v.xz/(e+.16)*1.15; q.x+=t*.006; float f=fb(q*vec2(1.,1.35)); float m=smoothstep(.5,.78,f)*smoothstep(.015,.12,e)*(1.-smoothstep(.55,.95,e)*.5);
        float li=clamp((f-fb(q*vec2(1.,1.35)+sd.xz*.18))*2.6+.55,0.,1.); c=mix(c,mix(sh,cl,li),m*.82);
        if(stars>.5){ vec3 g=floor(v*260.); float k=h(g.xy+g.z*17.); c+=step(.9975,k)*smoothstep(.1,.4,e)*(1.-m)*(.45+.55*h(g.yz)); }
        gl_FragColor=vec4(c,1.); #include <colorspace_fragment>
      }`.replace('#include <colorspace_fragment>', '\n#include <colorspace_fragment>\n'),
  }));
  S.add(sky);
  const sun = new THREE.DirectionalLight(L.sun, L.sunI); sun.position.copy(sunDir).multiplyScalar(300); S.add(sun);
  S.add(new THREE.HemisphereLight(L.hemi, L.ground, L.hemiI));

  // Ground
  const [cx, cz] = data.c, G = {};
  for (const k of ['far', 'near']) { const g = data[k]; G[k] = { ...g, x: g.x - cx, z: g.z - cz, y: new Uint16Array(bytes(g.y)), m: new Uint8Array(bytes(g.m)) }; }
  const sample = (g, x, z, a = g.y) => { const u = clamp((x - g.x) / g.s, 0, g.w - 1.001), v = clamp((z - g.z) / g.s, 0, g.h - 1.001), i = u | 0, j = v | 0, p = u - i, q = v - j, o = j * g.w + i; return lerp(lerp(a[o], a[o + 1], p), lerp(a[o + g.w], a[o + g.w + 1], p), q); };
  const inside = (g, x, z, r = 0) => x > g.x + r && z > g.z + r && x < g.x + (g.w - 1) * g.s - r && z < g.z + (g.h - 1) * g.s - r;
  const groundY = (x, z) => sample(inside(G.near, x, z) ? G.near : G.far, x, z) / 4;
  const cityAt = (x, z) => { const g = inside(G.near, x, z) ? G.near : G.far; return sample(g, x, z, g.m) / 255; };
  const col = (h) => new THREE.Color(h), C = { city: col('#b3ab9b'), wood: col('#66794d'), wood2: col('#807352'), pine: col('#47694a'), rock: col('#cfc6b8'), snow: col('#f2f6fb') };
  for (const k of ['far', 'near']) {
    const g = G[k], geo = new THREE.PlaneGeometry(1, 1, g.w - 1, g.h - 1), p = geo.attributes.position, c = new Float32Array(p.count * 3), t = new THREE.Color();
    for (let j = 0, n = 0; j < g.h; j++) for (let i = 0; i < g.w; i++, n++) {
      const x = g.x + i * g.s, z = g.z + j * g.s, y = g.y[n] / 4;
      const e = g.y[Math.min(n + 1, g.w * (j + 1) - 1)] / 4, s = g.y[Math.min(n + g.w, p.count - 1)] / 4, steep = Math.hypot(e - y, s - y) / g.s;
      const hole = k === 'far' && inside(G.near, x, z, g.s); // (the fine ground is drawn there)
      p.setXYZ(n, x, hole ? y - 12 : y, z);
      const r = hash(i * 1.7, j * 2.3);
      t.copy(C.wood).lerp(C.wood2, r * 0.9).lerp(C.pine, hash(j, i) * 0.6);
      t.lerp(C.rock, smooth((steep - 0.42) * 3) * smooth((y - 55) / 50));
      t.lerp(C.city, smooth(g.m[n] / 255 * 2.2) * (1 - smooth((y - 45) / 30)));
      if (snow) t.lerp(C.snow, snow * (0.35 + 0.65 * r) * smooth(0.3 + y / 120));
      t.toArray(c, n * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); geo.computeVertexNormals();
    S.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true })));
  }

  // Buildings: one draw call, windows in the shader.
  const B = new Int16Array(bytes(data.b)), BY = new Uint16Array(bytes(data.by)), n = B.length / 6;
  const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), seed = new Float32Array(n), glass = new Float32Array(n);
  box.setIndex([...box.index.array].filter((_, i) => i < 18 || i > 23)); // (no undersides)
  const bm = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  bm.onBeforeCompile = (s) => {
    s.uniforms.lit = U.lit; s.uniforms.t = U.t;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float seed; attribute float glassy; varying vec3 vP; varying vec3 vN2; varying float vS; varying float vG;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); vP=position*sc; vN2=normal; vS=seed; vG=glassy;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vP; varying vec3 vN2; varying float vS; varying float vG; uniform float lit; uniform float t;
      float h2(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float wl=0.; vec3 wc=vec3(0.);
      if(vN2.y<.5){ vec2 uv=vec2(abs(vN2.x)>.5?vP.z:vP.x, vP.y)/vec2(vG>.5?.62:.95,.825); uv.x+=vS*9.; vec2 id=floor(uv), f=fract(uv);
        float aa=max(fwidth(uv.x),fwidth(uv.y)); vec2 w=vG>.5?vec2(.07,.13):vec2(.2,.24);
        float m=smoothstep(w.x-aa,w.x+aa,f.x)*smoothstep(w.x-aa,w.x+aa,1.-f.x)*smoothstep(w.y-aa,w.y+aa,f.y)*smoothstep(w.y*.6-aa,w.y*.6+aa,1.-f.y);
        float av=vG>.5?.66:.36; m=mix(m,av,smoothstep(.35,.95,aa));
        vec3 g=vG>.5?vec3(.25,.42,.56):vec3(.27,.36,.46); g+=.16*h2(id+vS); diffuseColor.rgb=mix(diffuseColor.rgb,g,m*.85);
        float r=h2(id+vS*31.), on=step(1.-(.1+.33*lit)*step(.01,lit),r); on=mix(on,(.1+.33*lit)*step(.01,lit),smoothstep(.5,1.2,aa));
        wc=mix(vec3(1.,.68,.32),vec3(1.,.9,.7),h2(id.yx+vS)); wc=mix(wc,vec3(.72,.86,1.),step(.8,h2(vec2(vS,id.y)))); wl=m*on*lit*mix(1.,.42,smoothstep(.4,1.1,aa));
        diffuseColor.rgb*=.8+.2*smoothstep(0.,2.5,vP.y); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=wc*wl*1.25;');
  };
  const city = new THREE.InstancedMesh(box, bm, n), M = new THREE.Object3D(), tint = new THREE.Color();
  const WALL = ['#efe6d6', '#e6d3bd', '#f3efe8', '#d9dde0', '#e9c9b2', '#cfd8dc', '#dcae92', '#e8dcc0', '#c9d3c6', '#f0dfd3'], HIGH = ['#b6c9d8', '#dfe5ea', '#9fb7ca', '#cdd6dc', '#e8e2d6', '#8fa9bd'];
  const caps = [];
  for (let i = 0; i < n; i++) {
    const [x, z, w, d, a, f] = B.subarray(i * 6, i * 6 + 6), h = f * 0.825;
    M.position.set(x / 10, BY[i] / 10 - 0.6, z / 10); M.rotation.y = -a / 1000; M.scale.set(w / 20, h + 0.6, d / 20); M.updateMatrix(); city.setMatrixAt(i, M.matrix);
    seed[i] = hash(x, z); glass[i] = f > 11 && hash(z, x) < 0.72 ? 1 : 0;
    const list = f > 11 ? HIGH : WALL; tint.set(list[Math.floor(hash(x + 3, z) * list.length)]); if (snow) tint.lerp(C.snow, snow * 0.15);
    city.setColorAt(i, tint);
    if (f > 16) caps.push([x / 10, BY[i] / 10 + h, z / 10, w / 20, d / 20, -a / 1000, f]);
  }
  box.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 1)); box.setAttribute('glassy', new THREE.InstancedBufferAttribute(glass, 1));
  city.frustumCulled = false; S.add(city);
  // Red lights on the tall roofs at night, and traffic on the big roads.
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(0.25, 'rgba(255,255,255,.75)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const lights = (pos, colr, size, extra) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); if (extra) g.setAttribute('run', new THREE.Float32BufferAttribute(extra, 3));
    const m = new THREE.PointsMaterial({ size, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: clamp(L.lit * 1.4) });
    if (extra) m.onBeforeCompile = (s) => { s.uniforms.t = U.t; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 run; uniform float t;').replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.xz+=run.xy*(mod(t*run.z,7.));'); };
    const q = new THREE.Points(g, m); q.frustumCulled = false; S.add(q); return q; };
  { const T = new Int16Array(bytes(data.tr)), N = T.length / 6, road = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#7d7f86', polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -20 }), N);
    for (let i = 0; i < N; i++) { const o = i * 6, x = T[o] / 10, z = T[o + 1] / 10; M.position.set(x, Math.max(T[o + 2] / 10, groundY(x, z)) + 0.35, z); M.rotation.y = Math.atan2(T[o + 3], T[o + 4]); M.scale.set(T[o + 5] / 10 * 0.5, 1, 7.6); M.updateMatrix(); road.setMatrixAt(i, M.matrix); }
    road.frustumCulled = false; S.add(road); }
  if (L.lit) {
    lights(caps.flatMap(([x, y, z]) => [x, y + 0.8, z]), caps.flatMap(() => [1, 0.16, 0.1]), 5);
    const T = new Int16Array(bytes(data.tr)), pos = [], cl = [], run = [];
    for (let i = 0; i < T.length; i += 6) { const x = T[i] / 10, z = T[i + 1] / 10, y = T[i + 2] / 10 + 0.7, dx = T[i + 3] / 1000, dz = T[i + 4] / 1000, w = T[i + 5] / 10 * 0.14;
      for (const s of [-1, 1]) { pos.push(x - dz * w * s, y, z + dx * w * s); run.push(dx * s, dz * s, 3.2); cl.push(...(s * (dx * 0.4 - dz) > 0 ? [1, 0.25, 0.14] : [1, 0.86, 0.62])); } }
    lights(pos, cl, 2.6, run);
  }

  // Woods on Namsan: bare twig crowns, pines.
  const tr = [[], []], ax = [-1580.1 - cx, -333 - cz], bx = [-1488.8 - cx, -182.8 - cz];
  const offLine = (x, z) => { const dx = bx[0] - ax[0], dz = bx[1] - ax[1], t = clamp(((x - ax[0]) * dx + (z - ax[1]) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - ax[0] - dx * t, z - ax[1] - dz * t); };
  const near = []; for (let i = 0; i < n; i++) { const o = i * 6, x = B[o] / 10, z = B[o + 1] / 10; if (offLine(x, z) < 95) near.push([x, z, Math.hypot(B[o + 2], B[o + 3]) / 40 + 1.2]); }
  for (const o of [[ax[0], ax[1], 5]]) near.push(o);
  for (let i = 0; i < 16000 && tr[0].length + tr[1].length < 4200; i++) { const x = (hash(i, 1) - 0.5) * 300, z = (hash(i, 2) - 0.5) * 340 + 10, d = offLine(x, z); if (d > 75 || hash(i, 6) < (d - 30) / 70 || near.some(([a, b, r]) => Math.hypot(x - a, z - b) < r)) continue; const y = groundY(x, z); if (y < 17 || Math.hypot(x - bx[0], z - bx[1]) < 17) continue; tr[hash(i, 3) < 0.74 ? 0 : 1].push([x, y, z, hash(i, 4)]); }
  const pine = mergeGeometries([new THREE.ConeGeometry(0.95, 1.7, 6, 1, true).translate(0, 1.2, 0), new THREE.ConeGeometry(0.68, 1.5, 6, 1, true).translate(0, 2.1, 0)]), leaf = mergeGeometries([new THREE.IcosahedronGeometry(1, 0).toNonIndexed().scale(0.78, 1.15, 0.78).translate(0, 2.0, 0), new THREE.CylinderGeometry(0.09, 0.13, 1.2, 4, 1, true).toNonIndexed().translate(0, 0.5, 0)]);
  tr.forEach((list, k) => { const m = new THREE.InstancedMesh(k ? leaf : pine, new THREE.MeshLambertMaterial({ flatShading: true }), list.length);
    list.forEach(([x, y, z, r], i) => { M.position.set(x, y - 0.3, z); M.rotation.y = r * 9; M.scale.setScalar(0.5 + r * 0.5); M.updateMatrix(); m.setMatrixAt(i, M.matrix); tint.set(k ? ['#8d7a60', '#9a7c57', '#7d7059', '#8a7355'][(r * 4) | 0] : ['#3f6f4c', '#4c7f55', '#57895a'][(r * 3) | 0]); if (snow) tint.lerp(C.snow, snow * 0.6); m.setColorAt(i, tint); });
    m.frustumCulled = false; S.add(m); });

  // The line: real ground heights under it, one sagging span each side of the pylon.
  const low = new THREE.Vector3(-1580.1 - cx, 0, -333 - cz), top = new THREE.Vector3(-1505.9 - cx, 0, -219.1 - cz);
  const up = new THREE.Vector3().subVectors(top, low).setY(0), len = up.length(); up.normalize();
  const side = new THREE.Vector3(-up.z, 0, up.x), head = Math.atan2(up.x, up.z);
  low.y = groundY(low.x, low.z) + 1.4; top.y = groundY(top.x, top.z) + 1.2;
  let pk = 0.55, clear = 0; // the pylon where the ground comes nearest the line
  for (let k = 0.15; k < 0.9; k += 0.01) { const x = lerp(low.x, top.x, k), z = lerp(low.z, top.z, k), c = groundY(x, z) - lerp(low.y, top.y, k); if (c > clear || k < 0.16) { clear = c; pk = k; } }
  const py = groundY(lerp(low.x, top.x, pk), lerp(low.z, top.z, pk)) + 8.5;
  const pathY = (k) => { const a = k < pk, u = a ? k / pk : (k - pk) / (1 - pk), y = a ? lerp(low.y, py, u) : lerp(py, top.y, u); return y - 4 * u * (1 - u) * 2.2; };
  const at = (k, s = 0) => new THREE.Vector3(lerp(low.x, top.x, k), pathY(k), lerp(low.z, top.z, k)).addScaledVector(side, s * 2.1);
  const ROPE = 2.35;
  for (const s of [-1, 1]) S.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...Array(41)].map((_, i) => at(i / 40, s).add(new THREE.Vector3(0, ROPE, 0)))), 120, 0.035, 5), new THREE.MeshLambertMaterial({ color: '#30353c' })));
  const pyl = new THREE.Group(), g0 = at(pk), gy = groundY(g0.x, g0.z), ph = g0.y + ROPE - gy; pyl.position.set(g0.x, gy, g0.z); pyl.rotation.y = head;
  const pm = new THREE.MeshLambertMaterial({ color: '#dfe3e6' }); const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.5, ph, 8), pm); leg.position.y = ph / 2 - 0.3; const arm = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.3, 0.5), pm); arm.position.y = ph - 0.1; pyl.add(leg, arm); S.add(pyl);

  // The tower at the top
  const tower = new THREE.Group(); namsanTower(tower, 0); tower.scale.setScalar(0.75);
  const tp = [-1348 + 0, 0]; S.add(tower);
  const placeTower = (x, z) => tower.position.set(x, groundY(x, z) - 1, z); placeTower(data.tower[0] - cx, data.tower[1] - cz);

  return { S, U, at, head, up, side, groundY, sky, pk, count: n, lit: L.lit, tower, dot };
}

// The cabin, in its own metres (people 1.2 m tall); open all round at the
// waist up. +z is uphill.
export function makeCabin(color = '#e8443a', { lit = 0 } = {}) {
  const g = new THREE.Group(), lam = (c, o) => new THREE.MeshLambertMaterial({ color: c, ...o });
  const box = (sx, sy, sz, x, y, z, m) => { const q = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); q.position.set(x, y, z); g.add(q); return q; };
  const W = 3.4, D = 4.2, H = 2.25, red = lam(color), white = lam('#f7f3ea'), wood = lam('#c99a66'), metal = lam('#d5dade'), dark = lam('#3a3f46');
  box(W, 0.12, D, 0, -0.06, 0, wood); for (let i = -4; i <= 4; i++) box(0.02, 0.005, D, i * 0.38, 0.003, 0, lam('#a97c4e'));
  const LOW = 0.46;
  for (const s of [-1, 1]) { box(0.1, LOW, D, s * W / 2, LOW / 2, 0, red); box(W, LOW, 0.1, 0, LOW / 2, s * D / 2, red); box(0.06, LOW - 0.1, D - 0.2, s * (W / 2 - 0.06), LOW / 2, 0, white); box(W - 0.2, LOW - 0.1, 0.06, 0, LOW / 2, s * (D / 2 - 0.06), white); }
  for (const s of [-1, 1]) { for (const z of [-D / 2, -0.7, 0.7, D / 2]) { const big = Math.abs(z) > 1, p = new THREE.Mesh(new THREE.CylinderGeometry(big ? 0.07 : 0.035, big ? 0.07 : 0.035, H - LOW, 10), white); p.position.set(s * W / 2, LOW + (H - LOW) / 2, z); g.add(p); } }
  for (const s of [-1, 1]) { const r = (l, x, z, ry) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, l, 10).rotateX(Math.PI / 2), metal); q.position.set(x, LOW + 0.07, z); q.rotation.y = ry; g.add(q); }; r(D - 0.3, s * (W / 2 - 0.16), 0, 0); r(W - 0.3, 0, s * (D / 2 - 0.16), Math.PI / 2); }
  for (const s of [-1, 1]) { box(0.85, 0.2, D + 0.14, s * (W / 2 - 0.36), H + 0.08, 0, red); box(W, 0.2, 0.22, 0, H + 0.08, s * (D / 2 - 0.04), red); } box(W, 0.2, 0.5, 0, H + 0.08, 0, red); for (const s of [-1, 1]) { box(0.75, 0.05, D - 0.1, s * (W / 2 - 0.42), H - 0.03, 0, white); }
  const glow = new THREE.MeshBasicMaterial({ color: lit > 0.2 ? '#ffe6b8' : '#fffdf6' }); for (const s of [-1, 1]) box(0.12, 0.02, D - 1.2, s * 1.25, H - 0.065, 0, glow);
  box(0.16, 2.2, 0.16, 0, H + 1.3, 0, dark); box(0.3, 0.3, 1.5, 0, H + 2.45, 0, dark);
  const gl = new THREE.MeshBasicMaterial({ color: '#dff1ff', transparent: true, opacity: lit > 0.9 ? 0.03 : 0.06, depthWrite: false, side: THREE.DoubleSide });
  for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.PlaneGeometry(W, H - LOW), gl); a.position.set(0, LOW + (H - LOW) / 2, s * D / 2); g.add(a); const b = new THREE.Mesh(new THREE.PlaneGeometry(D, H - LOW), gl); b.rotation.y = Math.PI / 2; b.position.set(s * W / 2, LOW + (H - LOW) / 2, 0); g.add(b); }
  if (lit > 0.2) { const p = new THREE.PointLight('#ffdcaa', lit * 3.2, 4, 1.4); p.position.set(0, 1.8 * 0.45, 0); p.distance = 2.4; p.decay = 1; p.intensity = lit * 0.9; g.add(p); }
  return g;
}
export const CAB = 0.45; // the cabin and its people against the 1/4 city
export { createCharacter };
