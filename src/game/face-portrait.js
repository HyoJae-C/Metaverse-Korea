// "My character" as a profile face (Yozi 2026-12-08): the friends panel shows
// a friend's own character's head, drawn on this device from what they
// wear (their look, kept on the server by supabase/110_profile_faces.sql),
// never a picture someone uploaded. Each head is drawn once, off screen,
// with the game's renderer into a small render target, and kept by look,
// so 200 friends cost 200 small draws at most, only as their rows show.
// Loaded the first time a character face is needed (game/chat.js).
import * as THREE from 'three';
import { createCharacter } from '../core/character.js';
import { sanitizeLook } from '../data/appearance.js';

const SIZE = 128; // drawn at 128 px, shown at 38–54 px (sharp on phones)
const WAIT_MS = 10000; // the model download; after that, the emoji stays

// What a profile face keeps of a look: everything the character is drawn
// from, nothing of the name tag (emblem, colour, title, operator badge).
export function faceLook(raw) {
  const look = sanitizeLook(raw);
  for (const k of ['emblem', 'nameColor', 'op', 'ttl', 'glow']) delete look[k];
  return look;
}
// The same look gives the same key (the order of fields doesn't matter).
export const lookKey = (look) => JSON.stringify(Object.keys(look).sort().map((k) => [k, look[k]]));

export function createFacePortraits(renderer) {
  const cache = new Map(); // key → Promise<data: URL or null>
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd8cfc0, 2.4));
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(1.2, 2, 3);
  scene.add(sun);
  const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 10);
  let queue = Promise.resolve(); // one draw at a time
  const head = new THREE.Vector3();

  async function draw(raw) {
    const ch = createCharacter(faceLook(raw));
    ch.shadow.visible = false;
    ch.root.userData.noSnow = true;
    scene.add(ch.root);
    try {
      const on = await Promise.race([ch.ready.then(() => true), new Promise((r) => setTimeout(() => r(false), WAIT_MS))]);
      if (!on) return null;
      ch.shadow.visible = false;
      ch.animate?.(0.016, 0); // (the idle pose)
      ch.root.updateMatrixWorld(true);
      ch.head.getWorldPosition(head);
      cam.position.set(head.x, head.y + 0.05, head.z + 1.55);
      cam.lookAt(head.x, head.y - 0.06, head.z);
      const rt = new THREE.WebGLRenderTarget(SIZE, SIZE, { colorSpace: THREE.SRGBColorSpace });
      const clear = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
      const px = new Uint8Array(SIZE * SIZE * 4);
      try {
        renderer.setRenderTarget(rt);
        renderer.setClearColor(0x000000, 0);
        renderer.clear();
        renderer.render(scene, cam);
        renderer.readRenderTargetPixels(rt, 0, 0, SIZE, SIZE, px);
      } finally {
        renderer.setRenderTarget(null);
        renderer.setClearColor(clear, alpha);
        rt.dispose();
      }
      const c = document.createElement('canvas');
      c.width = c.height = SIZE;
      const g = c.getContext('2d'), img = g.createImageData(SIZE, SIZE);
      for (let y = 0; y < SIZE; y++) img.data.set(px.subarray((SIZE - 1 - y) * SIZE * 4, (SIZE - y) * SIZE * 4), y * SIZE * 4); // (rows come bottom first)
      g.putImageData(img, 0, 0);
      const url = c.toDataURL('image/png');
      c.width = c.height = 0; // (iPhone: give the canvas memory back now)
      return url;
    } catch {
      return null;
    } finally {
      scene.remove(ch.root);
    }
  }

  return {
    // A data: URL of this look's head, or null (could not draw it).
    get(raw) {
      const key = lookKey(faceLook(raw));
      if (!cache.has(key)) {
        const p = queue.then(() => draw(raw));
        queue = p.catch(() => null);
        cache.set(key, p);
        p.then((u) => { if (!u) cache.delete(key); }); // (try again next time)
      }
      return cache.get(key);
    },
  };
}
