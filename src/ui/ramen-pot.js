// The machine of the Han River ramen corner (core/ramen-corner.js), close up
// in the cooking panel: the water comes to the boil, the noodles and the red
// soup go in, an egg drops on top, and each cheer stirs it. A little picture
// of its own; where 3D can't start, the panel keeps its old emoji pot.
import * as THREE from 'three';
import { cooker, foilPot, noodles } from '../core/ramen-corner.js';
import { assemble, pack, pic } from '../core/piece-kit.js';

const Y = 0.088; // the pot's bottom, on the hot plate
const WATER = new THREE.Color('#bfe3f2'), SOUP = new THREE.Color('#d9481c');

export function createRamenPot(canvas) {
  let gl;
  try { gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch { return null; }
  gl.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 2, 0.05, 5);
  cam.position.set(0, 0.72, 0.86); cam.lookAt(0, 0.13, 0.01);
  scene.add(new THREE.HemisphereLight('#ffffff', '#c98f6a', 2.1));
  const sun = new THREE.DirectionalLight('#fff2d8', 1.9); sun.position.set(-0.6, 1.5, 0.8); scene.add(sun);
  const still = assemble((_, part, box) => { box(1.9, 0.04, 0.9, 0, -0.02, 0, '#f4f1ea'); box(1.9, 0.9, 0.04, 0, 0.45, -0.34, '#2f6fb0'); cooker(part, box, 0, 0, -0.04); foilPot(part, 0, Y, 0); });
  pack(still); scene.add(still);
  // The machine's own clock.
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 128; c.height = 48;
  const face = new THREE.CanvasTexture(c); face.colorSpace = THREE.SRGBColorSpace;
  const clock = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.1), new THREE.MeshBasicMaterial({ map: face })); clock.position.set(-0.03, 0.178, -0.225); scene.add(clock);
  let shown = '';
  const tell = (text) => { if (text === shown) return; shown = text; g.fillStyle = '#16211c'; g.fillRect(0, 0, 128, 48); g.fillStyle = '#ff5a3a'; g.font = '700 34px ui-monospace, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 64, 26); face.needsUpdate = true; };
  const soup = new THREE.Mesh(new THREE.CircleGeometry(0.158, 36).rotateX(-Math.PI / 2), new THREE.MeshPhongMaterial({ color: WATER.clone(), shininess: 110, specular: '#888888' })); soup.position.y = Y + 0.066; scene.add(soup);
  const bubbles = Array.from({ length: 16 }, (_, i) => { const o = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 8), new THREE.MeshPhongMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, shininess: 120 })); o.userData = { a: i * 2.4, r: 0.03 + ((i * 7) % 11) / 90, p: i / 16 }; scene.add(o); return o; });
  const food = assemble((_, part) => noodles(part, 0, 0, 0, { egg: false })); pack(food); food.visible = false; scene.add(food);
  const egg = assemble((_, part) => { part(new THREE.SphereGeometry(0.05, 18, 12).scale(1.15, 0.35, 1), '#fffaf0'); part(new THREE.SphereGeometry(0.024, 14, 10), '#ff9f12', 0, 0.014, 0); }); egg.visible = false; scene.add(egg);
  const mist = pic('ramen-steam', 64, 64, (q) => { const r = q.createRadialGradient(32, 32, 1, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = r; q.fillRect(0, 0, 64, 64); });
  const steam = Array.from({ length: 7 }, (_, i) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: mist, transparent: true, depthWrite: false })); o.userData.p = i / 7; scene.add(o); return o; });
  const s = { heat: 0, cooked: false, egg: false, chew: 0 };
  let raf = 0, last = performance.now(), t = 0, dropped = 9, eggAt = 9, stir = 0, turn = 0, size = '';
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000), w = canvas.clientWidth, h = canvas.clientHeight;
    last = now; t += dt; dropped += dt; eggAt += dt; stir *= Math.exp(-dt * 3.5); turn += stir * dt * 7;
    if (!w) return;
    if (size !== w + 'x' + h) { size = w + 'x' + h; gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
    const boil = s.cooked ? 1 : s.heat, fall = (a) => Math.max(0, 0.42 - a * a * 2.6);
    soup.material.color.copy(WATER).lerp(SOUP, s.cooked ? Math.min(1, Math.max(0, dropped - 0.3) * 1.6) : 0);
    for (const b of bubbles) { const u = (t * (0.7 + b.userData.r * 4) + b.userData.p) % 1; b.visible = boil > 0.35; b.scale.setScalar(boil * (0.4 + u) * (u > 0.92 ? 0.4 : 1)); b.position.set(Math.cos(b.userData.a + turn) * b.userData.r, soup.position.y - 0.006 + u * 0.012, Math.sin(b.userData.a + turn) * b.userData.r); }
    food.visible = s.cooked; food.position.y = soup.position.y + fall(dropped) + Math.sin(t * 9) * 0.0012; food.rotation.y = turn; food.scale.set(0.86 + s.chew * 0.24, 1 + s.chew * 0.8, 0.86 + s.chew * 0.24);
    egg.visible = s.egg; egg.position.set(Math.cos(turn + 0.8) * 0.05, soup.position.y + 0.024 + fall(eggAt), Math.sin(turn + 0.8) * 0.05);
    for (const o of steam) { const u = (t * 0.32 + o.userData.p) % 1; o.position.set(Math.sin(o.userData.p * 20 + t) * 0.07, Y + 0.12 + u * 0.36, -0.02); o.scale.setScalar(0.1 + u * 0.24); o.material.opacity = Math.sin(u * Math.PI) * 0.55 * boil; }
    gl.render(scene, cam);
  };
  raf = requestAnimationFrame(frame);
  return {
    // heat 0..1 until it boils; then cooked, with egg and chew 0..1
    set(v) { if (v.cooked && !s.cooked) dropped = 0; if (v.egg && !s.egg) eggAt = 0; Object.assign(s, v); tell(v.cooked ? `0${3 - Math.round(s.chew * 3)}:${s.chew >= 1 ? '00' : '20'}` : `${Math.round(25 + s.heat * 75)}°C`); },
    cheer() { stir = 1; },
    stop() {
      cancelAnimationFrame(raf);
      scene.traverse((o) => { if (o.geometry && !o.isSprite) o.geometry.dispose(); });
      for (const o of steam) o.material.dispose();
      face.dispose(); gl.dispose(); gl.forceContextLoss();
    },
  };
}
