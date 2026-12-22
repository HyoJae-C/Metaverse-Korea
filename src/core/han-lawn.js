// A Han River park's grass, up close (core/han-park.js, loaded with the
// park): the street's flat green lawn there gets blades and soft patches, as
// Seoul Plaza's lawn has (core/city-hall-model.js buildPlazaLawn), but tiled
// so it fits a lawn of any size and shape. Until the park is built (and from
// far off, when the park is hidden) the plain green shows, so nothing of it
// is in the first download.
//
// The shape is the street's own grass (world.js's 'grass' and 'park'
// meshes), cut to the park's area plus a margin: lawns, holes and edges
// match exactly. Over the last FADE metres to the margin's edge the blades
// thin out into the plain colour, so there is no line where they stop.
import * as THREE from 'three';
import { canvasTex } from './three-kit.js';
import { addSnowCover } from './snow-cover.js';

const TILE = 3.2; // metres per repeat of the picture
const LIFT = 0.003; // over the street's grass (0.022), under paving and paths (0.06+)
const FADE = 10; // (m) blades thinning out to the plain green at the edge
const MARGIN = 14; // (m) past the park's area, inland and along the bank

// One tile of grass round a base colour (the street's flat green, so the
// two meet without a seam and the far blades blur into the same colour).
// The same every time.
export function grassTexture(base) {
  return canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = base; c.fillRect(0, 0, w, h);
    let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    // soft patches, a little lighter and darker, drawn three times over
    // the tile's edges so they wrap round
    for (let i = 0; i < 14; i++) {
      const x = rnd() * w, y = rnd() * h, r = 18 + rnd() * 30, light = rnd() < 0.5;
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
        const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        g.addColorStop(0, light ? 'rgba(255,255,220,0.10)' : 'rgba(40,90,20,0.07)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g; c.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
      }
    }
    // blades: short strokes, darker and lighter evenly, so the average stays the base
    const tones = ['rgba(70,130,45,0.28)', 'rgba(235,252,200,0.4)', 'rgba(95,160,60,0.24)', 'rgba(215,242,175,0.34)'];
    for (let i = 0; i < 2600; i++) {
      const x = rnd() * w, y = rnd() * h, k = Math.floor(rnd() * tones.length);
      c.strokeStyle = tones[k]; c.lineWidth = 1.3;
      const tx = (rnd() - 0.5) * 3, ty = -3 - rnd() * 4;
      for (const dx of [0, x + tx < 0 ? w : x + tx > w ? -w : 0]) for (const dy of [0, y + ty < 0 ? h : 0]) {
        c.beginPath(); c.moveTo(x + dx, y + dy); c.lineTo(x + dx + tx, y + dy + ty); c.stroke();
      }
    }
  }, { anisotropy: 4, repeat: [1, 1] });
}

// Cut a convex polygon by the line where f(p) = 0, keeping f >= 0.
function cut(P, f) {
  const out = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], fa = f(a), fb = f(b);
    if (fa >= 0) out.push(a);
    if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}

// The lawn for a park: meshes, the street's grass; toLocal(x, z), the
// street's metres to the park's; area [x0, z0, x1, z1] in the park's
// metres (its bounds; the river side, z < 0, has no grass anyway).
// Returns a mesh in the park's metres (y as the street's), or null.
export function buildLawn(meshes, toLocal, area, base) {
  const x0 = area[0] - MARGIN, z0 = area[1], x1 = area[2] + MARGIN, z1 = area[3] + MARGIN;
  // The inner lines where the fade starts: every piece is cut on them too,
  // so the fade is even (a long triangle would otherwise smear it).
  const ix0 = x0 + FADE, ix1 = x1 - FADE, iz1 = z1 - FADE;
  const pos = [], fade = [], v = new THREE.Vector3();
  for (const m of meshes) {
    m.updateWorldMatrix(true, false);
    const P = m.geometry.attributes.position, I = m.geometry.index, n = I ? I.count : P.count;
    const at = (k) => { v.fromBufferAttribute(P, I ? I.getX(k) : k).applyMatrix4(m.matrixWorld); return [v.x, v.z, v.y]; };
    for (let t = 0; t < n; t += 3) {
      const W = [at(t), at(t + 1), at(t + 2)];
      if (W.every((q) => q[2] > 0.1)) continue; // (not ground)
      const y = W[0][2];
      let tri = W.map(([x, z]) => toLocal(x, z));
      const xs = tri.map((q) => q[0]), zs = tri.map((q) => q[1]);
      if (Math.max(...xs) < x0 || Math.min(...xs) > x1 || Math.max(...zs) < z0 || Math.min(...zs) > z1) continue;
      tri = cut(cut(cut(cut(tri, (q) => q[0] - x0), (q) => x1 - q[0]), (q) => q[1] - z0), (q) => z1 - q[1]);
      if (tri.length < 3) continue;
      let pieces = [tri];
      for (const f of [(q) => q[0] - ix0, (q) => ix1 - q[0], (q) => iz1 - q[1]]) pieces = pieces.flatMap((p) => [cut(p, f), cut(p, (q) => -f(q))]).filter((p) => p.length >= 3);
      for (const p of pieces) {
        // (ShapeGeometry's winding: keep the face up)
        let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; }
        const q = s > 0 ? p : p.slice().reverse();
        for (let i = 1; i < q.length - 1; i++) for (const [px, pz] of [q[0], q[i + 1], q[i]]) {
          pos.push(px, y + LIFT, pz);
          const d = Math.min(px - x0, x1 - px, z1 - pz);
          fade.push(Math.max(0, Math.min(1, d / FADE)));
        }
      }
    }
  }
  if (!pos.length) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aFade', new THREE.Float32BufferAttribute(fade, 1));
  const uv = []; for (let i = 0; i < pos.length; i += 3) uv.push(pos[i] / TILE, pos[i + 2] / TILE);
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  const material = new THREE.MeshLambertMaterial({ map: grassTexture(base) });
  // The fade: towards the edge the picture gives way to its own base colour.
  const baseLin = new THREE.Color(base); // (linear, as the shader's colours)
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uBase = { value: baseLin };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aFade;\nvarying float vFade;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFade = aFade;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uBase;\nvarying float vFade;')
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = mix(uBase, diffuseColor.rgb, vFade);');
  };
  material.customProgramCacheKey = () => 'hanlawn';
  addSnowCover(material); // (chained after the fade: snow settles on it like the rest of the street)
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = 'hanlawn';
  mesh.receiveShadow = true;
  return mesh;
}
