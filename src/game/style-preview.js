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
import { artReady } from '../core/level-rewards.js';

// Each piece's picture in the wardrobe (Yozi 2026-12-09: "the clothes' icons
// are bad, can't each have its own?", then "the piece alone, the trousers
// themselves"): the piece is put on a plain model, everything else is
// hidden, and it is shot close up, turned a little. Made in a small 3D view
// of its own the first time Style opens, kept for the session, then that
// view is let go.
// What stays in view for each kind of piece: the outfit's own meshes
// (core/outfit-mesh.js names), or what hangs on the head or the body.
const TOP = /^Outfit_(Body|Limbs|Print|Tail|Fur)/;
const SHOW = {
  head: 'head', face: 'head', ear: 'head', neck: 'body', back: 'body', hand: 'body', toy: 'held',
  shoes: /^Outfit_Shoes/, pants: /^Outfit_Legs/, skirt: /^Skirt$/, model: TOP,
};
const TURN = { head: 0.5, face: 0.3, ear: 1.1, neck: 0.3, back: 2.5, hand: 0.6, toy: 0, shoes: 0.8, pants: 0.35, skirt: 0.35, model: 0.35 };
const slotOf = (wear) => ['head', 'face', 'ear', 'neck', 'back', 'hand', 'toy', 'shoes', 'skirt', 'pants', 'model'].find((k) => wear?.[k] != null) || 'model';
const THUMB = 128;

export function createStylePreview({ look }) {
  let renderer = null, canvas = null, ch = null, shown = '', running = false;
  let spin = 0, swayT = 0, dragging = false, zoom = 0; // zoom: 0 head to toe ... 1 the face close up
  const touches = new Map(); // (fingers down: one turns and zooms, two pinch)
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
    // Drag sideways to turn, up and down to zoom; two fingers or the wheel zoom too.
    const gap = () => { const [a, b] = [...touches.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    const zoomBy = (k) => { zoom = Math.min(1, Math.max(0, zoom + k)); };
    canvas.addEventListener('pointerdown', (e) => { touches.set(e.pointerId, { x: e.clientX, y: e.clientY }); dragging = true; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => {
      const p = touches.get(e.pointerId);
      if (!p) return;
      const was = touches.size === 2 ? gap() : 0, dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (touches.size === 2) zoomBy((gap() - was) * 0.006);
      else { spin += dx * 0.012; zoomBy(-dy * 0.005); }
    });
    const up = (e) => { touches.delete(e.pointerId); dragging = touches.size > 0; };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoomBy(-e.deltaY * 0.0015); }, { passive: false });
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
    camera.position.set(0, 0.95 + zoom * 0.15, 4.3 - zoom * 2.7);
    camera.lookAt(0, 0.6 + zoom * 0.38, 0);
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }

  // The wardrobe's pictures: thumb(id, piece) gives the picture, or null
  // while it is being made (onThumbs() is called when a batch is done).
  const thumbs = new Map();
  let queue = [], tr = null, tScene = null, tCam = null, pumping = false;
  const loaded = (c) => Promise.race([c.ready, new Promise((r) => setTimeout(r, 8000))]); // (its model downloads)
  const box = new THREE.Box3(), one = new THREE.Box3(), size = new THREE.Vector3(), mid = new THREE.Vector3();
  async function shoot({ id, wear, tee, kind }) {
    const c = createCharacter({ ...DEFAULT_LOOK, ...wear, ...(tee ? { tee } : {}) });
    if (wear?.toy) c.setHeld('gift:' + wear.toy);
    tScene.add(c.root); // (in a scene while it loads: see core/character.js)
    await loaded(c);
    if (wear?.toy) await artReady(); // (the picture on the fan)
    const slot = tee ? 'model' : slotOf(wear), show = SHOW[slot];
    const shown = (o) => { for (let p = o; p && p !== c.root; p = p.parent) if (!p.visible) return false; return true; }; // (and nothing above it hidden)
    const under = (o, g) => { for (let p = o; p; p = p.parent) if (p === g) return true; return false; };
    const keep = (o) => (typeof show === 'string' ? under(o, show === 'held' ? c.heldObject : c.acc[show])
      : show.test(o.name) || (kind === 'dress' && /^(Skirt$|Outfit_Legs)/.test(o.name)) || (tee && under(o, c.acc.body)));
    c.root.traverse((o) => { if (o.isMesh && !keep(o)) o.visible = false; });
    if (c.shadow) c.shadow.visible = false;
    c.root.rotation.y = TURN[slot];
    c.animate?.(0, 0);
    tr.render(tScene, tCam); // (once to pose the bones, then measure what is left in view)
    box.makeEmpty();
    c.root.traverse((o) => { if (o.isMesh && shown(o) && keep(o)) {
      // (this mesh alone: Box3.expandByObject would take its hidden children too)
      if (o.isSkinnedMesh) o.computeBoundingBox(); else if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      box.union(one.copy(o.isSkinnedMesh ? o.boundingBox : o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
    } });
    if (box.isEmpty()) box.setFromCenterAndSize(mid.set(0, 0.6, 0), size.set(1, 1.3, 1));
    box.getSize(size); box.getCenter(mid);
    const view = Math.max(size.x, size.y) * 1.12;
    const d = view / 2 / Math.tan(THREE.MathUtils.degToRad(tCam.fov / 2)) + size.z / 2;
    tCam.position.set(mid.x, mid.y + view * 0.1, mid.z + d);
    tCam.lookAt(mid);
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
      if (l.toy) ch.setHeld('gift:' + l.toy);
      scene.add(ch.root);
    },
  };
  return api;
}
