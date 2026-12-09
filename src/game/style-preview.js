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
import { DEFAULT_LOOK } from '../data/appearance.js';

// Each piece's picture in the wardrobe (Yozi 2026-12-09: "the clothes' icons
// are bad, can't each have its own?"): the piece worn on a plain model, shot
// close up on the part it goes on. Made in a small 3D view of its own the
// first time Style opens, kept for the session, then that view is let go.
// [centre height, height in view] as parts of the plain model's height, and
// the turn: a hat on the head, shoes on the feet seen from the side, a bag
// from behind.
const PART = {
  head: [0.92, 0.52, 0.45], face: [0.76, 0.42, 0.3], ear: [0.78, 0.34, 1.2], neck: [0.5, 0.42, 0.3],
  model: [0.4, 0.56, 0.3], tee: [0.4, 0.5, 0], pants: [0.16, 0.38, 0.3], skirt: [0.18, 0.4, 0.3],
  shoes: [0.06, 0.22, 0.6], back: [0.3, 0.6, 2.5], hand: [0.34, 0.5, 0.6],
};
const partOf = (wear, tee, kind) => (kind === 'dress' ? [0.5, 1.1, 0.3] : tee ? PART.tee : PART[['head', 'face', 'ear', 'neck', 'back', 'hand', 'shoes', 'pants', 'skirt', 'model'].find((k) => wear?.[k] != null)] || PART.model);
const THUMB = 128;

export function createStylePreview({ look }) {
  let renderer = null, canvas = null, ch = null, shown = '', running = false;
  let spin = 0, swayT = 0, dragging = false, lastX = 0;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfff4e0, 0xc9d6b8, 1.6), new THREE.AmbientLight(0xfff0e0, 0.8));
  const key = new THREE.DirectionalLight(0xfff1d6, 1.3);
  key.position.set(2, 4, 3);
  scene.add(key);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0.95, 4.3); // (head to toe with room round it, Yozi 2026-12-09)
  camera.lookAt(0, 0.6, 0);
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

  // The wardrobe's pictures: thumb(id, piece) gives the picture, or null
  // while it is being made (onThumbs() is called when a batch is done).
  const thumbs = new Map();
  let queue = [], tr = null, tScene = null, tCam = null, baseH = 1, pumping = false;
  const loaded = (c) => Promise.race([c.ready, new Promise((r) => setTimeout(r, 8000))]); // (its model downloads)
  async function shoot({ id, wear, tee, kind }) {
    const c = createCharacter({ ...DEFAULT_LOOK, ...wear, ...(tee ? { tee } : {}) });
    tScene.add(c.root); // (in a scene while it loads: see core/character.js)
    await loaded(c);
    const [y, h, turn] = partOf(wear, tee, kind);
    c.root.rotation.y = turn;
    c.animate?.(0, 0);
    const cy = y * baseH, view = h * baseH;
    const d = view / 2 / Math.tan(THREE.MathUtils.degToRad(tCam.fov / 2));
    tCam.position.set(0, cy + view * 0.05, d);
    tCam.lookAt(0, cy, 0);
    tr.render(tScene, tCam);
    thumbs.set(id, tr.domElement.toDataURL('image/png'));
    tScene.remove(c.root);
  }
  async function pump() {
    tr = new THREE.WebGLRenderer({ canvas: document.createElement('canvas'), antialias: true, alpha: true, preserveDrawingBuffer: true });
    tr.setPixelRatio(1);
    tr.setSize(THUMB, THUMB, false);
    tr.outputColorSpace = THREE.SRGBColorSpace;
    if (!tScene) {
      tScene = new THREE.Scene();
      tScene.add(new THREE.HemisphereLight(0xfff4e0, 0xc9d6b8, 1.6), new THREE.AmbientLight(0xfff0e0, 0.8), key.clone());
      tCam = new THREE.PerspectiveCamera(30, 1, 0.05, 50);
      const base = createCharacter(DEFAULT_LOOK);
      tScene.add(base.root);
      await loaded(base);
      base.animate?.(0, 0);
      baseH = new THREE.Box3().setFromObject(base.root).max.y || 1.26;
      tScene.remove(base.root);
    }
    while (queue.length) {
      await shoot(queue.shift());
      await new Promise((r) => requestAnimationFrame(r)); // (one a frame, so nothing stalls)
    }
    tr.forceContextLoss(); tr.dispose(); tr = null; // (its GPU memory back)
    pumping = false;
    api.onThumbs?.();
  }

  const api = {
    onThumbs: null,
    thumb(id, piece) {
      if (thumbs.has(id)) return thumbs.get(id);
      if (!queue.some((q) => q.id === id)) queue.push({ id, ...piece });
      if (!pumping) { pumping = true; pump().catch(() => { pumping = false; }); }
      return null;
    },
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
  return api;
}
