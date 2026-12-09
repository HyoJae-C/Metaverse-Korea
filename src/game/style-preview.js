// 🪞 Style's preview (Yozi 2026-12-09: "like the character maker on the
// start screen"): your character, as you look now, turning slowly in a box
// at the top of the window; drag to turn it round. It has its own small 3D
// view (the game behind is still while Style is open: game/screen-covered.js),
// made the first time Style opens and kept for the next time; it only draws
// while Style is open.
//
//   const preview = createStylePreview({ look: () => currentLook });
//   preview.start(canvas); preview.refresh(); preview.stop();
import * as THREE from 'three';
import { createCharacter } from '../core/character.js';

export function createStylePreview({ look }) {
  let renderer = null, canvas = null, ch = null, shown = '', running = false;
  let spin = 0, swayT = 0, dragging = false, lastX = 0;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfff4e0, 0xc9d6b8, 1.6), new THREE.AmbientLight(0xfff0e0, 0.8));
  const key = new THREE.DirectionalLight(0xfff1d6, 1.3);
  key.position.set(2, 4, 3);
  scene.add(key);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 1.0, 3.6);
  camera.lookAt(0, 0.62, 0);
  const timer = new THREE.Timer();

  function attach(c) {
    canvas = c;
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    canvas.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => { if (!dragging) return; spin += (e.clientX - lastX) * 0.012; lastX = e.clientX; });
    const up = () => { dragging = false; };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
  }
  function resize() {
    const w = canvas.clientWidth || 200, h = canvas.clientHeight || 260;
    const s = renderer.getSize(new THREE.Vector2());
    if (s.x === w && s.y === h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  function loop() {
    if (running && !canvas.offsetParent) running = false; // (Style closed while this was loading)
    if (!running) return;
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.05);
    swayT += dt;
    resize();
    // A gentle sway round the drag angle, so the face stays in view.
    ch.root.rotation.y = spin + (dragging ? 0 : Math.sin(swayT * 0.8) * 0.5);
    ch.animate(dt, 0);
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }

  return {
    start(c) {
      if (c !== canvas) attach(c);
      this.refresh();
      if (!running) { running = true; timer.reset?.(); requestAnimationFrame(loop); }
    },
    stop() { running = false; },
    // Dress the preview as you look now (after a tap in the wardrobe).
    refresh() {
      const l = look(), k = JSON.stringify(l);
      if (k === shown && ch) return;
      shown = k;
      if (ch) scene.remove(ch.root);
      ch = createCharacter(l);
      scene.add(ch.root);
    },
  };
}
