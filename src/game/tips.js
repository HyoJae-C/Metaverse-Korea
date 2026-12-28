// Game tips (i18n keys tip.1 … tip.8), shown while you wait: on the taxi's
// back seat and while a room is being set up. A different one each time,
// never the same twice in a row.
import { t } from '../core/i18n.js';

export const TIP_COUNT = 8;
let last = -1;
export function nextTip(rand = Math.random) {
  let i = Math.floor(rand() * (TIP_COUNT - 1));
  if (i >= last && last >= 0) i++; // (skip the one shown last)
  last = i;
  return t(`tip.${i + 1}`);
}

// The big rooms: their cover shows cards with pictures (game/loading-cards.js),
// and coming out has a short one too. A new big room is added here by its
// `workshop` or `category`; its card is its name and tagline, and its picture
// public/loading/<store id>.webp.
export const PLACES = new Set(['themegarden', 'greenhouse', 'seoulforest', 'gocheok', 'dome', 'zoo', 'zoo-sea', 'themepark', 'aquarium', 'museum', 'memorial', 'opera', 'concert', 'icerink', 'ddp-hall']);
export const isPlace = (s) => !!s && !s.open && !s.hanpark && (PLACES.has(s.workshop) || PLACES.has(s.category));

// Resolves once the page draws steadily again: three frames in a row without
// a long stop (signs, shaders), at most `max` ms.
export function steady({ max = 2500, gap = 180, frame = (f) => requestAnimationFrame(f), now = () => performance.now() } = {}) {
  return new Promise((done) => {
    const t0 = now();
    let last = t0, ok = 0;
    const tick = () => {
      const t = now();
      ok = t - last < gap ? ok + 1 : 0;
      last = t;
      if (ok >= 3 || t - t0 > max) done(); else frame(tick);
    };
    frame(tick);
  });
}

// A room you haven't been into yet (or one let go to save memory) is built
// when you walk in, which can take a moment on a phone: cover the screen
// with a tip until it's ready, instead of a frozen street.
// enterStore(item): main.js's; built(store): whether its room is ready.
// shops(): the stores (the ad card's shop names).
export function createRoomTips({ $, enterStore, built, shops }) {
  const MIN_MS = 900; // long enough to read a line
  const OUT_MS = 200; // the cover's own fade (loading-cards.css .going)
  let busy = false, cards = null, loading = null;
  // Two frames: the cover is on screen before the build holds the page.
  const drawn = () => new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(r)); });
  const load = () => (loading ||= import('./loading-cards.js').then((m) => (cards = m.createLoadingCards({ box: $('room-loading'), shops })), () => { loading = null; }));
  // The cover up, `go` done behind it, and off as soon as the page draws steadily.
  async function behind(go, { min = 0, big = false } = {}) {
    const box = $('room-loading'), shown = performance.now();
    box.hidden = false;
    await drawn();
    try { await go(); } catch (e) { console.warn('room', e); }
    if (big) await steady();
    const wait = min - (performance.now() - shown);
    if (wait > 0) await new Promise((r) => { setTimeout(r, wait); });
    if (big) { box.classList.add('going'); await new Promise((r) => { setTimeout(r, OUT_MS); }); cards.hide(); }
    box.classList.remove('going');
    box.hidden = true;
    busy = false;
  }
  return {
    // Standing at a big room's door: its cards are on their way.
    warm(store) { if (isPlace(store)) { if (cards) cards.warm(store); else load().then(() => cards?.warm(store)); } },
    enter(item) {
      const s = item.store;
      if (busy) return;
      const big = isPlace(s) && !!cards, ready = built(s);
      if (s.hanpark || s.carts || (ready && !big)) { enterStore(item); return; }
      busy = true;
      $('room-loading-tip').textContent = nextTip();
      if (big) cards.show(s, { later: ready });
      // (enterStore returns a promise while the room's code downloads: the
      // cover stays up until it's built)
      behind(() => enterStore(item), { min: ready ? 0 : MIN_MS, big });
    },
    // From room to room, or out (from: the room you leave): `go` behind the cover.
    pass(from, to, go) {
      if (busy) return;
      if (!cards || !isPlace(from)) { go(); return; }
      busy = true;
      cards.pass(from, to);
      behind(go, { big: true });
    },
  };
}
