// The arcade games (game/arcade.js: the batting cage, balloon shooting,
// darts, bowling, climbing, the fighting game …) are all played in a room, so
// their code comes with the room builder (game/room-kit.js), not in the first
// download. This stands in for it from the start and passes everything on
// once a room has been built.
import { roomKit } from './interior-loader.js';

const PANELS = ['battingUi', 'bowlingUi', 'climbUi', 'aimUi', 'fightUi', 'galleryUi', 'hauntUi', 'dartsUi'];
const MINE = /^(brawl|brawltv|bowl|darts|dartsgo|dartpin):/; // the messages they send each other

export function createArcadeDoor(game, kit = roomKit) {
  let arcade = null;
  const real = () => (arcade ||= kit()?.createArcade(game) ?? null);
  const panel = (key) => ({ get open() { return !!arcade?.[key].open; }, close() { arcade?.[key].close(); } });
  return {
    ...Object.fromEntries(PANELS.map((key) => [key, panel(key)])),
    get arcade() { return arcade?.arcade ?? {}; },
    // Asked only in a room, where the games are.
    get ARCADE_OPEN() { return real().ARCADE_OPEN; },
    openArcade: (kind) => real().openArcade(kind),
    bowlInvite: () => arcade?.bowlInvite() ?? null,
    freshInvite: () => arcade?.freshInvite() ?? null,
    camOn: () => !!arcade?.camOn(),
    watching: () => !!arcade?.watching(),
    brawl: () => arcade?.brawl() ?? null,
    strike: () => arcade?.strike() ?? null,
    brawlTv: () => arcade?.brawlTv() ?? null,
    camera(dt) { arcade?.camera(dt); },
    // True when it was one of theirs. Before any room there is no game to tell.
    onMsg(from, e) {
      if (typeof e !== 'string' || !MINE.test(e)) return false;
      real()?.onMsg(from, e);
      return true;
    },
  };
}
