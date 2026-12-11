// The umbrella (bought at a convenience store, kept in the bag): no longer
// opens by itself. When it rains or snows and you could hold it up (outdoors,
// on foot), a ☂️ button shows; tap it to open it and again to fold it. Once
// the rain stops it folds, so the next shower starts with it closed.
//
// game: { has() (one in the bag), can() (outdoors, on foot, raining or
// snowing), wet() (raining or snowing at all) }
import { t } from '../core/i18n.js';

export function createUmbrella(game) {
  const btn = document.getElementById('umb-btn');
  let up = false, shown = null, lit = null;
  btn.onclick = () => { up = !up; update(); };
  function update() {
    if (!game.wet()) up = false;
    const can = game.has() && game.can();
    if (can !== shown) { shown = can; btn.hidden = !can; }
    const on = can && up;
    if (on !== lit) {
      lit = on;
      btn.classList.toggle('on', on);
      btn.querySelector('small').textContent = t(on ? 'umb.close' : 'umb.open');
    }
    return on;
  }
  return { update };
}
