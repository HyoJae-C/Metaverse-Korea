// Hugging a body pillow (Kkuljam Pajamas, Yozi 2026-12-10; core/body-pillow.js).
// Lie down on a bed that has a body pillow on it and you hug it on your
// side (activity 'hug'/'hugg', which others see too: core/model-pack.js
// holds the pillow in the arms). The pillow on the bed is hidden meanwhile,
// on every screen: for each body pillow on a bed, one person lying on that
// bed in a hug takes it.
import { BODY_PILLOWS, HUGS, isBodyPillow } from '../core/body-pillow.js';
import { furnitureById, topUnder } from '../core/furniture.js';

// Is (x, z) over the piece's footprint?
function over(it, x, z) {
  const f = furnitureById(it.id);
  if (!f) return false;
  const c = Math.cos(it.ry), s = Math.sin(it.ry), dx = x - it.x, dz = z - it.z;
  return Math.abs(dx * c - dz * s) <= f.size[0] / 2 && Math.abs(dx * s + dz * c) <= f.size[1] / 2;
}

// game: { decor() (the home's decor, or null), seated (my seat), others }
export function createBodyPillow(game) {
  let t = 0;
  // The beds that have body pillows on them: [{ bed, pillows }].
  const beds = () => {
    const items = game.decor()?.items || [];
    const out = new Map();
    for (const it of items) {
      if (!isBodyPillow(it.id) || !it.y) continue;
      const bed = topUnder(it, items)?.on;
      if (!bed) continue;
      if (!out.has(bed)) out.set(bed, []);
      out.get(bed).push(it);
    }
    return [...out].map(([bed, pillows]) => ({ bed, pillows }));
  };
  return {
    // The hug activity for where I lie (a bed's spot), or null.
    hug(seat) {
      if (!seat?.bed) return null;
      const b = beds().find((q) => over(q.bed, seat.x, seat.z));
      return b ? BODY_PILLOWS[b.pillows[0].id].hug : null;
    },
    // A few times a second: the pillows being hugged are hidden on their beds.
    tick(dt) {
      if ((t += dt) < 0.25) return;
      t = 0;
      const list = beds();
      if (!list.length) return;
      const huggers = [];
      if (this.hug(game.seated)) huggers.push([game.seated.x, game.seated.z]);
      for (const [, o] of game.others?.players || []) {
        if (!o.hidden && HUGS[o.target?.ac] && o.ch?.root) huggers.push([o.ch.root.position.x, o.ch.root.position.z]);
      }
      for (const { bed, pillows } of list) {
        const n = huggers.filter(([x, z]) => over(bed, x, z)).length;
        pillows.forEach((p, i) => { if (p.mesh) p.mesh.visible = i >= n; });
      }
    },
  };
}
