// The bare ground at the all-1/4 size (?scale=quarter): what lies between the
// real buildings is mostly concrete and asphalt in Seoul, and it was one plain
// cream sheet with brown patches where land is closed. Both wear one worn
// concrete now, a shade apart. Only materials change: nothing more to draw.
import * as THREE from 'three';

const GROUND = 0xccc8bc, CLOSED = 0xc3c0b2; // (warm, not grey: Yozi 2026-12-26)
export const CONCRETE_TILE = 8; // m the pattern takes to repeat

// Cast concrete: big slabs with thin joints, each its own shade, soft stains.
function concrete() {
  if (typeof document === 'undefined') return null;
  const N = 512, SLABS = 8, cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const g = cv.getContext('2d');
  let seed = 23;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const s = N / SLABS;
  for (let i = 0; i < SLABS; i++) for (let j = 0; j < SLABS; j++) {
    const v = 226 + Math.floor(rand() * 20);
    g.fillStyle = `rgb(${v},${v},${v - 3})`;
    g.fillRect(i * s, j * s, s + 1, s + 1);
  }
  for (let k = 0; k < 60; k++) { // (stains, drawn over the edges too so the tile joins up)
    const x = rand() * N, y = rand() * N, r = 12 + rand() * 46, dark = rand() < 0.6;
    for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) {
      const f = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      f.addColorStop(0, dark ? 'rgba(120,118,112,0.13)' : 'rgba(255,255,250,0.2)');
      f.addColorStop(1, dark ? 'rgba(120,118,112,0)' : 'rgba(255,255,250,0)');
      g.fillStyle = f;
      g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
    }
  }
  g.fillStyle = 'rgba(110,108,102,0.3)';
  for (let i = 0; i < SLABS; i++) { g.fillRect(i * s - 0.75, 0, 1.5, N); g.fillRect(0, i * s - 0.75, N, 1.5); }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1 / CONCRETE_TILE, 1 / CONCRETE_TILE); // (the ground's uv is in metres)
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function paintGround(scene) {
  const map = concrete(), world = scene.getObjectByName('world')?.children || [], blocks = world.find((o) => o.name === 'paving')?.material.map;
  let n = 0;
  for (const o of world) {
    if (o.name === 'plaza' && blocks) { o.material.map = blocks; o.material.needsUpdate = true; } // (a square was one plain sheet too: the sidewalks' blocks)
    if (o.name !== 'ground' && o.name !== 'closed') continue;
    o.material.color.set(o.name === 'ground' ? GROUND : CLOSED);
    o.material.map = map;
    o.material.needsUpdate = true;
    n++;
  }
  return n;
}
