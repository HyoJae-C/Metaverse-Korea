// Christmas carols (Yozi 2026-12-07, data/carol-records.js):
// - in the carol season the street music plays the four carols in turn
//   instead of the lo-fi (core/music.js useSeason); the songs load only then;
// - a carol record bought at Pan Records plays on a record player cabinet or
//   jukebox at home: walk up to it and pick the record. It stays on that piece
//   (game/decor.js keeps it in the layout), so visitors hear it too, and it
//   plays over and over while you're home.
import { CAROL_RECORDS, RECORD_PLAYERS, carolsOnStreet, recordSong } from '../data/carol-records.js';

let songs = null; // data/carols.js, once loaded
const loadSongs = () => (songs ||= import('../data/carols.js').then((m) => m.CAROLS));

export function createCarolMusic(game) {
  const { music, inventory, ITEMS, t, localName, getLanguage } = game;
  const name = (id) => localName(ITEMS[id]?.name, getLanguage()) || id;

  // The street's carols, mixed into the everyday songs' shuffle until the
  // end of 26 December (checked again now and then, so a game left open
  // past then drops them).
  let seasonOn = false;
  function checkSeason() {
    const want = carolsOnStreet();
    if (want === seasonOn) return;
    seasonOn = want;
    if (want) loadSongs().then((list) => { if (seasonOn) music.useSeason(list); }, () => { seasonOn = false; });
    else music.useSeason(null);
  }
  checkSeason();

  // The record player nearest to me at home (mine or a host's).
  const playerNear = (d, p) => d?.items.find((i) => RECORD_PLAYERS.includes(i.id) && Math.hypot(p.x - i.x, p.z - i.z) < 1.8) || null;
  const myRecords = () => inventory.list().filter((id) => ITEMS[id]?.record);

  // Buttons by a record player in my own home: a button per record I have
  // (the one playing: Stop). A guest only listens.
  function acts(p) {
    const d = game.decor();
    if (!d || d.guest || d.editing) return [];
    const it = playerNear(d, p);
    if (!it) return [];
    const mine = myRecords();
    if (!mine.length) return [{ key: 'lp-none', label: '💿 ' + t('carol.play'), run: () => game.toast(t('carol.none'), 6000) }];
    const out = mine.filter((id) => id !== it.lp).map((id) => ({ key: 'lp:' + id, label: '💿 ' + name(id), run: () => put(d, it, id) }));
    if (it.lp) out.unshift({ key: 'lp-stop', label: '⏹️ ' + t('carol.stop'), run: () => put(d, it, null) });
    return out;
  }
  function put(d, it, id) {
    for (const i of d.items) if (i.lp) delete i.lp; // (one record plays in a home)
    if (id) it.lp = id;
    game.saveDecor();
    game.sfx?.pop?.();
    if (id) {
      game.toast('💿 ' + name(id));
      if (!music.on) game.musicOn(); // (picking a record is a tap: the sound may start)
    }
    game.stale?.();
  }

  // Every frame: is a record playing in the home I'm in? Then it is the music
  // (a copy of the song, so it goes round on its own), and what played before
  // comes back when it stops or I leave.
  let before = null, playing = null, waiting = false, at = 0;
  function tick() {
    if (++at % 300 === 0) checkSeason(); // (about every 5 seconds)
    const d = game.decor();
    const lp = d && game.inHome() ? d.items.find((i) => i.lp)?.lp : null;
    const own = lp && (d.guest || inventory.has(lp)) ? lp : null; // (my record gone when its days are up: stops)
    const song = own && recordSong(own);
    if (song && music.on && playing !== song && !waiting) {
      waiting = true;
      loadSongs().then((list) => {
        waiting = false;
        const tr = list.find((s) => s.id === song);
        if (!tr || !music.on) return;
        if (playing === null) before = music.track.id;
        playing = song;
        music.setTrack({ ...tr });
      }, () => { waiting = false; });
    } else if (!song && playing !== null && !waiting) {
      if (music.track.id === playing) music.setTrack(before || 'lofi');
      playing = null;
      before = null;
    }
  }

  return { acts, tick, records: CAROL_RECORDS };
}
