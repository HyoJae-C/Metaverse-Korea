// Cameras in the bag and the hand (core/camera.js). Small on purpose: this
// is in the first download. The viewfinder, the counter and the album
// (game/camera.js) load the first time a camera is used or bought.
//
// game: { cloud, wallet, bag, held (getter), setHeld(h), toast(m), ... } and
// what game/camera.js needs (see there).
import { addStrings, getLanguage, onLanguageChange, t } from '../core/i18n.js';
import { CAMERAS, cameraEntry, cantLoad, filmEntry, loaded } from '../core/camera.js';

const WAIT_KEY = 'mkcam.wait'; // when my prints are ready (ms), to say so once

export function createCameraKit(game) {
  let full = null, pending = null;
  // Their words come with them: English and the language in use (zht reads zh).
  const LANGS = ['en', 'ko', 'ja', 'zh', 'es', 'fr', 'pt', 'id', 'vi', 'th', 'ar'];
  const words = () => {
    const now = getLanguage(), l = now === 'zht' ? 'zh' : now;
    const get = (x) => import(`../i18n/camera/${x}.js`).then((m) => m.default);
    return Promise.all([get('en'), l !== 'en' && LANGS.includes(l) ? get(l).catch(() => null) : null]).then(([en, mine]) => addStrings(mine ? { en, [l]: mine } : { en }));
  };
  const load = () => (pending ??= Promise.all([import('./camera.js'), words()]).then(([m]) => (full = m.createCamera(game, api))).catch((e) => { pending = null; game.toast(t('cam.network')); throw e; }));
  const run = (f) => { load().then(f, () => {}); };
  onLanguageChange(() => { if (pending) words().catch(() => {}); }); // (another language picked after they loaded)

  function describe(e) {
    if (e.kind === 'film') return { emoji: '🎞️', name: t('cam.film.' + e.f), desc: t('cam.filmDesc', { n: e.left }), canHold: false };
    const c = CAMERAS[e.c];
    return { emoji: c.icon, name: t('cam.name.' + e.c), desc: e.roll && e.left > 0 ? t('cam.left', { n: e.left }) : t(e.c === 'disp' ? 'cam.usedUp' : 'cam.noFilm'), canHold: true };
  }

  // Put a pack from the bag (slot i) into my camera: the one in my hand
  // first, then one in the bag.
  function loadFilm(i) {
    const film = filmEntry(game.bag.list()[i]);
    if (!film) return false;
    const hand = cameraEntry(game.held), at = game.bag.list().findIndex((e) => e.kind === 'camera' && !cantLoad(e, film));
    const inHand = hand && !cantLoad(hand, film);
    if (!inHand && at < 0) {
      const any = [hand, ...game.bag.list()].find((e) => e?.kind === 'camera' && CAMERAS[e.c].film === film.f);
      game.toast(t(any ? 'cam.stillLoaded' : 'cam.needCamera', { name: t('cam.name.' + (film.f === 'insta' ? 'insta' : 'pro')) }));
      return false;
    }
    if (inHand) { game.bag.take(i); game.setHeld(loaded(hand, film)); }
    else { game.bag.swap(at, loaded(game.bag.list()[at], film)); game.bag.take(i); }
    game.sfx?.pop?.();
    game.toast(t('cam.loaded', { n: film.left }));
    full?.refresh();
    return true;
  }

  // The bag's buttons for a camera or a pack of film.
  function actions(e, done, redraw) {
    const btn = (label, fn, on) => { const b = document.createElement('button'); b.className = 'chip' + (on ? ' on' : ''); b.textContent = label; b.onclick = fn; return b; };
    if (e.kind === 'film') return [btn('🎞️ ' + t('cam.load'), () => { const i = game.bag.list().findIndex((x) => x.kind === 'film' && x.roll === e.roll); if (loadFilm(i)) redraw(); }, true)];
    if (e.kind === 'camera') return [btn('📒 ' + t('cam.album'), () => { done(); run((f) => f.showAlbum()); })];
    return [];
  }

  // Notes › Album: my photos, with or without a camera in the bag.
  // (The button is made here, not in index.html: the start screen's download stays small.)
  const after = document.getElementById('farmlog-btn');
  if (after) {
    const albumBtn = document.createElement('button');
    albumBtn.className = 'chip notes-item';
    albumBtn.id = 'album-btn';
    const label = document.createElement('span');
    label.textContent = t('cam.album');
    albumBtn.append('📷 ', label);
    albumBtn.onclick = () => { document.getElementById('notes-panel').hidden = true; run((f) => f.showAlbum()); };
    after.after(albumBtn);
  }

  // My prints are ready: say so once, a little after the game starts.
  setTimeout(() => {
    try {
      const at = Number(localStorage.getItem(WAIT_KEY));
      if (at && at <= Date.now()) { localStorage.removeItem(WAIT_KEY); game.toast(t('cam.readyToast')); }
    } catch { /* storage blocked */ }
  }, 25000);

  const api = {
    describe, actions, loadFilm,
    label: () => t('cam.use'),
    // The use button with a camera in the hand: look through it.
    use: () => run((f) => f.open()),
    // A product of the camera corner (stores.json "camera": an item, or
    // "lab" for the developing counter). Never closes the product sheet.
    buy: (product) => { run((f) => (product.camera === 'lab' ? f.showLab() : f.buy(product))); return false; },
    album: () => run((f) => f.showAlbum()),
    // MODUTALK (game/chat.js): send a print to a friend { uid, name }; pick
    // one (→ the photo or null); where the picture '<owner>/<file>' is.
    sendTo: (friend) => run((f) => f.sendTo(friend)),
    pick: () => load().then((f) => f.pick()),
    view: (key) => run((f) => f.view(key)),
    srcOf: (key) => load().then((f) => f.srcOf(key)),
    // Someone near me took a photo: a flash at their camera (root: their figure).
    flash: (root) => { if (root) run((f) => f.flashAt(root)); },
    waitFor: (ms) => { try { const was = Number(localStorage.getItem(WAIT_KEY)) || 0; localStorage.setItem(WAIT_KEY, String(Math.max(was, ms))); } catch { /* storage blocked */ } },
    // Each frame, and right after the frame is drawn (main.js).
    update: () => full?.update(),
    afterRender: () => full?.afterRender(),
    // The panels, for "close everything" and "is a panel open".
    ui: { get open() { return !!full?.panelOpen; }, close: () => full?.closePanels() },
    get viewing() { return !!full?.viewing; },
    close: () => full?.close(),
    ready: load,
  };
  return api;
}
