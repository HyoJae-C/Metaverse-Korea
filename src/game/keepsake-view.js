// A keepsake at home, looked at closely (Yozi 2026-12-12): the piece big on
// the screen, the view moving in on it, and its plaque read out line by
// line. Downloaded when first used (game/decor.js). Close: tap, or Esc.
import * as THREE from 'three';
import { buildFurniture } from '../core/furniture.js';
import { t } from '../core/i18n.js';

// The plaque of each keepsake (a string of lines), and where the eye ends up: [height, distance].
export const KEEPSAKES = { 'escape-jewel-case': { text: 'keepsake.jewel', at: [0.66, 1.0] } };

let open = null;
export function showKeepsake(id) {
  const k = KEEPSAKES[id];
  if (!k || open) return;
  const wrap = document.createElement('div');
  wrap.className = 'keepsake-view';
  wrap.style.cssText = 'position:fixed;inset:0;z-index:60;background:radial-gradient(circle at 50% 40%,#1c2440 0%,#090b14 75%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;cursor:pointer';
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'width:min(86vw,58vh);height:min(86vw,58vh)';
  const plaque = document.createElement('div');
  plaque.style.cssText = 'background:linear-gradient(#e2c46e,#b8943e);color:#2a2010;border-radius:6px;padding:12px 22px;text-align:center;font-weight:700;line-height:1.55;white-space:pre-line;max-width:86vw;box-shadow:0 4px 18px rgba(0,0,0,.5)';
  plaque.textContent = t(k.text);
  wrap.append(canvas, plaque);
  document.body.append(wrap);
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch { renderer = null; }
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 0.05, 20);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x30364a, 1.6));
  const spot = new THREE.DirectionalLight(0xfff2d0, 2.4);
  spot.position.set(1.5, 3, 2);
  scene.add(spot);
  const piece = buildFurniture(id);
  scene.add(piece);
  // The stone itself, cut finer for the close look, turning under its own light.
  let gem = null;
  piece.traverse((o) => { if (o.geometry?.type === 'OctahedronGeometry') gem = o; });
  if (gem) {
    gem.geometry = new THREE.IcosahedronGeometry(0.06, 1);
    gem.material = new THREE.MeshStandardMaterial({ color: 0xd6f1ff, emissive: 0x2f6fb0, emissiveIntensity: 0.55, flatShading: true, metalness: 0.25, roughness: 0.12 });
    const glow = new THREE.PointLight(0xbfe9ff, 0.25, 0.8);
    glow.position.copy(gem.position).y += 0.14;
    piece.add(glow);
  }
  const t0 = performance.now();
  let raf = 0;
  const frame = () => {
    raf = requestAnimationFrame(frame);
    if (!renderer) return;
    const s = canvas.clientWidth || 300;
    if (canvas.width !== Math.round(s * Math.min(2, devicePixelRatio))) renderer.setSize(s, s, false), renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    const sec = (performance.now() - t0) / 1000, e = 1 - Math.pow(1 - Math.min(1, sec / 2.2), 3); // (moving in over 2.2 s)
    const [y, d] = k.at, dist = 2.6 + (d - 2.6) * e, a = 0.5 + sec * 0.25;
    cam.position.set(Math.sin(a) * dist, 0.5 + (y + 0.12 - 0.5) * e, Math.cos(a) * dist);
    cam.lookAt(0, 0.4 + (y - 0.4) * e, 0);
    if (gem) gem.rotation.y = -sec * 0.9;
    renderer.render(scene, cam);
  };
  frame();
  const close = () => {
    cancelAnimationFrame(raf);
    removeEventListener('keydown', onKey);
    piece.traverse((o) => o.geometry?.dispose?.());
    renderer?.dispose();
    wrap.remove();
    open = null;
  };
  const onKey = (ev) => { if (ev.key === 'Escape') close(); };
  addEventListener('keydown', onKey);
  wrap.onclick = close;
  open = { close };
}
