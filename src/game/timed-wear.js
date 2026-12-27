// Limited-time clothes (core/timed-wear.js) and the skin clinic's 7-day shine: the clock starts when you buy
// one; when its days are up it leaves the closet (taken off first if worn),
// with a note. Checked now and every 5 seconds.
import { loadTimed, saveTimed, startTimed, dueTimed, daysLeft, canExtend, extendTimed } from '../core/timed-wear.js';
import { ITEMS, isWorn, unownedWorn } from '../core/inventory.js';
import { saveLook } from '../core/look-editor.js';
import { t, getLanguage, localName } from '../core/i18n.js';
import { BODY_SKINS } from '../core/bike-garage.js';
import { glowOver } from '../core/glow.js';

export function createTimedWear(game) {
  const { inventory, receipts, setLook, shop } = game;
  let map = loadTimed();
  function tick(now = Date.now()) {
    // The skin clinic's shine (core/glow.js) is over: it leaves the face (and
    // others' screens, with the look).
    const plain = glowOver(game.myLook, now);
    if (plain) {
      game.myLook = plain;
      saveLook(plain);
      setLook(plain);
      shop.toast(t('derm.over'));
    }
    const r = dueTimed(map, inventory.list(), ITEMS, now);
    if (r.map !== map) { map = r.map; saveTimed(map); }
    // Worn but not in the closet any more (the server took it out of the
    // account's save, supabase/058_timed_clothes.sql): take it off.
    for (const [id, it] of Object.entries(ITEMS)) {
      if (it.secs && it.off && !inventory.has(id) && isWorn(it, game.myLook)) {
        game.myLook = { ...game.myLook, ...it.off };
        saveLook(game.myLook);
        setLook(game.myLook);
      }
    }
    for (const id of r.gone) {
      const it = ITEMS[id];
      if (isWorn(it, game.myLook) && it.off) {
        game.myLook = { ...game.myLook, ...it.off };
        saveLook(game.myLook);
        setLook(game.myLook);
      }
      inventory.remove(id);
      receipts.forget(id);
      if (it.pet) game.petGone?.(id); // (Santa's reindeer: off the walk, back to the North Pole)
      if (it.xmas || it.furniture) game.timedHomeGone?.(); // (a Christmas or winter piece standing at home goes from the room: game/decor.js)
      shop.closeProduct?.(); // (an open shop card would still say Take off)
      shop.toast(t('timed.gone', { name: localName(it.name, getLanguage()) }));
      game.refreshItems?.();
    }
  }
  // The Christmas sleigh bike skin (core/bike-garage.js BODY_SKINS) runs
  // out the same way.
  function tickRides(now = Date.now()) {
    for (const id of game.garage?.expireBodies(now) || []) {
      game.reRide?.();
      shop.toast(t('timed.gone', { name: localName(BODY_SKINS[id].name, getLanguage()) }));
    }
  }
  setTimeout(() => { tick(); tickRides(); }, 0);
  // Once, after the save and any returned clothes have come in: a bag or a
  // hat worn but not in the closet comes off (it had no Take off button).
  setTimeout(() => {
    const ids = unownedWorn(game.myLook, ITEMS, (id) => inventory.has(id));
    if (!ids.length) return;
    game.myLook = ids.reduce((look, id) => ({ ...look, ...ITEMS[id].off }), game.myLook);
    saveLook(game.myLook);
    setLook(game.myLook);
  }, 15000);
  setInterval(() => { tick(); tickRides(); }, 5000);
  return {
    // (main.js: a limited item was just bought)
    // left: seconds it has left, when it was got earlier (a level reward: game/level-prize.js).
    bought(id, left = ITEMS[id]?.secs) {
      if (!ITEMS[id]?.secs) return;
      map = startTimed(map, id, left);
      saveTimed(map);
    },
    left: (id) => daysLeft(map, id),
    // A Christmas home piece bought again: 7 more days, once (core/timed-wear.js).
    canExtend: (id) => !!ITEMS[id]?.secs && canExtend(map, id, ITEMS[id].secs),
    extend(id) {
      const secs = ITEMS[id]?.secs;
      if (!secs) return;
      map = extendTimed(map, id, secs);
      saveTimed(map);
    },
    tick,
  };
}
