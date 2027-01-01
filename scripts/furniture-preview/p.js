// Pictures of home pieces with people sat in them the way the game sits them.
import * as THREE from 'three';
import { createCharacter } from '../../src/core/character.js';
import { buildInterior } from '../../src/core/interior.js';
import { buildFurniture, furnitureSeats } from '../../src/core/furniture.js';
import '../../src/core/furniture-shop.js';
import './drafts.js';
import { createSeatFit } from '../../src/game/seat-fit.js';
import { SIT_UNDER, SIT_KNEE } from '../../src/core/model-pack.js';
import { skyAt } from '../../src/core/sky-deck.js';
const real = Date.now.bind(Date);
const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
R.outputColorSpace = THREE.SRGBColorSpace; document.body.append(R.domElement);
const fitTo = createSeatFit({ under: SIT_UNDER, knee: SIT_KNEE });
window.shot = async ({ id, cam, at, fov = 38, w = 1200, h = 900, night, off, sit = [], dim = 1, warm, ry = 0, z = -1.6, pose }) => {
  if (pose) window.__recline = pose;
  let t = real(); const want = night ? 'night' : 'day'; while (skyAt(t).phase !== want || skyAt(t + 9e5).phase !== want) t += 3e5; Date.now = () => t;
  const r = buildInterior({ id: 'home', category: 'home', size: 'medium', roomDims: { w: 9, d: 8, h: 3.4 }, name: { en: 'Home' }, colors: { accent: '#eadcc6', awning: '#b9c9b0', sign: '#446' }, products: [] });
  r.animate?.(5);
  const s = r.scene;
  if (dim !== 1) s.traverse((o) => { if (o.isLight) o.intensity *= dim; });
  const g = buildFurniture(id, { off }); g.position.set(0, 0, z); g.rotation.y = ry; s.add(g); s.updateMatrixWorld(true);
  if (warm) { const l = new THREE.PointLight(0xff9a4a, warm[3], 5); l.position.set(...warm.slice(0, 3)); g.add(l); }
  const seats = furnitureSeats({ id, x: 0, z, ry, mesh: g }), cs = [];
  for (const p of sit) {
    const seat = p.stand ? { x: p.stand[0], z: p.stand[1], ry: p.stand[2] } : seats[p.i], fit = p.stand ? null : fitTo(s, seat, cs.map(([c]) => c.root));
    const c = createCharacter({ skin: 'fair', hair: 'espresso', shirt: 'cream', pants: 'denim', model: p.model || 'basic', ...p.look });
    c.activity?.(p.stand ? null : seat.recline ? 'recline' : seat.mat ? (seat.lie ? 'mat' : 'matsit') : seat.lie ? 'lie' : null);
    c.root.position.set(fit?.x ?? seat.x, p.y ?? fit?.y ?? (seat.y || 0), fit?.z ?? seat.z); c.root.rotation.y = seat.ry; s.add(c.root); cs.push([c, !p.stand, p.play]); if (p.y > 0.2) c.root.traverse((o) => { if (o.geometry?.type === 'CircleGeometry') o.visible = false; });
  }
  const C = new THREE.PerspectiveCamera(fov, w / h, 0.05, 60); C.position.set(...cam); C.lookAt(...at); R.setSize(w, h);
  for (let i = 0; i < 40; i++) { for (const [c, on, play] of cs) { if (play && i === 24) c.play(play); c.animate(0.05, 0, on); } await new Promise((q) => setTimeout(q, i < 12 ? 100 : 10)); }
  R.render(s, C); return { calls: R.info.render.calls };
};
window.ready = true;
