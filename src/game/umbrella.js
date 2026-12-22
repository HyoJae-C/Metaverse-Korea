// The umbrella (kept in the bag): no longer opens by itself. When it rains
// or snows and you could hold one up (outdoors, on foot), a ☂️ button shows;
// tap it to open and again to fold. Once the rain stops it folds, so the
// next shower starts with it closed. With more than one (data/umbrellas.js),
// the bag's "Use this one" picks which.
//
// game: { bag (core/bag.js), can() (outdoors, on foot, raining or snowing),
// wet() (raining or snowing at all) }
import { t } from '../core/i18n.js';
import { UMBRELLAS, umbrellaId } from '../data/umbrellas.js';

const PICK_KEY = 'mk.umbrellaPick';

export function createUmbrella(game) {
  const btn = document.getElementById('umb-btn');
  let pick = null;
  try { pick = localStorage.getItem(PICK_KEY); } catch { /* storage blocked */ }
  let up = false, shown = null, lit = null, icon = null;
  btn.onclick = () => { up = !up; update(); };
  const owned = () => game.bag.items.filter((e) => e.kind === 'umbrella').map((e) => umbrellaId(e.u));
  // The one in use: the picked one if it's still in the bag, else the first.
  const style = () => { const list = owned(); return list.length ? (list.includes(pick) ? pick : list[0]) : null; };
  const choose = (id) => { pick = umbrellaId(id); try { localStorage.setItem(PICK_KEY, pick); } catch { /* storage blocked */ } icon = null; };
  // Once a frame: the open umbrella's style, or null.
  function update() {
    if (!game.wet()) up = false;
    const s = game.can() ? style() : null;
    if (!!s !== shown) { shown = !!s; btn.hidden = !s; }
    if (s && s !== icon) { icon = s; btn.querySelector('span').textContent = UMBRELLAS[s].emoji; }
    const on = !!s && up;
    if (on !== lit) {
      lit = on;
      btn.classList.toggle('on', on);
      btn.querySelector('small').textContent = t(on ? 'umb.close' : 'umb.open');
    }
    return on ? s : null;
  }
  return {
    update, choose,
    has: (id) => (id ? owned().includes(umbrellaId(id)) : owned().length > 0),
    // The bag slot's button when you carry more than one.
    actions(e, redraw) {
      const id = umbrellaId(e.u), list = owned();
      if (new Set(list).size < 2) return [];
      const b = document.createElement('button');
      b.className = 'chip';
      if (id === style()) { b.textContent = '✓ ' + t('umb.using'); b.disabled = true; } else {
        b.textContent = '☂️ ' + t('umb.use');
        b.onclick = () => { choose(id); redraw(); };
      }
      return [b];
    },
  };
}
