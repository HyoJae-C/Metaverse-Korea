// What main.js needs only while inside a particular room (the museums' lift
// and paintings, the war memorial's guide, the haunted house's door, the
// pool's lifeguard, the runway's and the vintage rack's words): it comes with the room builder (game/interior-loader.js),
// not in the first download. Read through roomKit() there.
import { clubXmas } from '../core/club-season.js';

export { nearestPainting, museumFloorStore, floorOf } from '../core/museum.js';
export { MUSEUM_TEXT } from '../ui/museum-ui.js';
export { photoFloors } from '../core/photo-show.js';
export { GUIDE_LOOK, MEMORIAL_TEXT, MEMORIAL_FLOORS, HALLS as MEMORIAL_HALLS, DONATED } from '../data/war-memorial.js';
export { HAUNT_STORE, HAUNT_SPOT } from '../core/haunted.js';
export { LIFEGUARD_LOOK } from '../core/pool-hall.js';
export { RUNWAY_TEXT } from '../ui/runway-ui.js';
export { RESALE_TEXT } from '../ui/resale-ui.js';
export { CathedralMass, CATHEDRAL_TEXT } from '../core/cathedral-mass.js';
export { CONFESSION_STORE, CONFESSION_TEXT, ConfessionPriest } from '../core/confession-room.js';
export { StageShow, STAGE_TEXT } from '../core/stage-show.js';
export { createPool } from './pool.js'; // (main.js starts it when the pool hall is first built)
export { POOL_TEXT } from '../data/pool-text.js';
export { createTarot } from './tarot.js'; // (main.js starts it in the first tarot café)
export { createListeningBar, LISTEN_TEXT, nearestStation } from './listening-bar.js'; // (main.js starts it in the first record café)
export { createArcade } from './arcade.js'; // (game/arcade-door.js starts it at the first game or message in a room)
export { DartPins } from '../core/dart-pins.js';
export { createZooVisit } from './zoo-visit.js'; // (main.js starts it when the zoo's room is first built)

// The clubs dressed for Christmas (core/club-season.js). Looked at on every
// way in, and every few seconds inside (game/xmas-clubs.js).
export function xmasClub(built, store) {
  const on = clubXmas();
  if (built.xmas) built.xmas.show(on);
  else if (on) import('./xmas-clubs.js').then((m) => { built.xmas ||= m.dressClub(built, store, clubXmas); }).catch(() => {});
}
