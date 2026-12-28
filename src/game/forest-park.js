// What you can do in Seoul Forest's room (core/seoul-forest-room.js), loaded
// with it by game/botanic-near.js: out by any of its gates, into a gallery,
// the ice cream sculptures and the tandem bikes. (Seats, the stamp and the
// picnic lawn work as in any room.)
import { sculptureNear } from '../core/park-art.js';
import { FOREST_ID, GATES } from '../core/seoul-forest-lid.js';
import { getLanguage, localName, t } from '../core/i18n.js';

const near = (p, x, z, r) => Math.hypot(p.x - x, p.z - z) < r;

// game: game/botanic-near.js's.
export function forestAct(p, room, game) {
  const i = GATES.findIndex((g) => near(p, g.x, g.z, g.id === 'main' ? 2.4 : 1.8));
  if (i >= 0) return { key: 'forest-gate:' + i, label: '🚪 ' + t('shop.leave') + ' · ' + localName(GATES[i].name, getLanguage()), run: () => game.leaveBy(game.fronts(FOREST_ID)[i]) };
  if (game.riding()) return null;
  const g = room.forest.galleries.find((q) => near(p, q.dx, q.dz, 1.6)), store = g && game.store(g.id);
  if (store) return { key: 'gallery:' + g.id, label: '🖼️ ' + localName(store.name, getLanguage()), run: () => game.enterInner(store) };
  const ice = sculptureNear(room.forest.items, p.x, p.z);
  return game.rent(p) || (ice ? game.sculpture(ice) : null);
}
