// The hair of a parka hood's fur trim (core/outfit-mesh.js furTrim): fine
// strands painted on a see-through tile, solid at the root (the bottom),
// thinning to loose tips, one tile per trim's colours, shared by everyone.
import * as THREE from 'three';

const mats = new Map();
// colors: [root, middle, tip] as '#rrggbb'.
export function furMaterial(colors) {
  const key = colors.join();
  if (mats.has(key)) return mats.get(key);
  const c = document.createElement('canvas');
  const w = (c.width = 256), h = (c.height = 128), g = c.getContext('2d');
  let seed = 5;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.fillStyle = colors[0];
  g.fillRect(0, h * 0.72, w, h * 0.28);
  g.lineCap = 'round';
  for (let i = 0; i < 300; i++) {
    const x = rnd() * w, tip = h * (0.03 + rnd() * 0.42), lean = (rnd() - 0.35) * 30;
    const gr = g.createLinearGradient(0, h, 0, tip);
    gr.addColorStop(0, colors[0]); gr.addColorStop(0.5, colors[1]); gr.addColorStop(1, colors[rnd() < 0.6 ? 2 : 1]);
    g.fillStyle = gr;
    for (const dx of [-w, 0, w]) { g.beginPath(); g.moveTo(x + dx - 4, h); g.quadraticCurveTo(x + dx - 3, h * 0.5, x + dx + lean, tip); g.quadraticCurveTo(x + dx + 4, h * 0.5, x + dx + 4, h); g.fill(); }
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  const m = new THREE.MeshLambertMaterial({ map, alphaTest: 0.35, side: THREE.DoubleSide });
  mats.set(key, m);
  return m;
}
