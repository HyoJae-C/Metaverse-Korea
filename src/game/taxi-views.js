// What you see from the taxi's back seat: three real places in the game out
// of the windshield, one after another (by day, or in the evening at night),
// and the shops' clothes ads (game/shop-ads.js, as on the big screens) on the
// screen behind the front seat, two items a ride. The pictures are taken in
// the game (scripts/taxi-photos.mjs, scripts/taxi-cab/) and are fetched while
// the taxi drives up, only the ones this ride shows.
import { getLanguage } from '../core/i18n.js';
import { CAMPAIGNS, SLIDE, createShopAd } from './shop-ads.js';

export const VIEWS = {
  day: ['day-gwanghwamun', 'day-cityhall', 'day-sungnyemun', 'day-line2', 'day-namsan', 'day-modutower', 'day-63'],
  night: ['eve-modutower', 'eve-namsan', 'eve-63', 'eve-hongdae', 'eve-hongdae-lane'],
};
export const VIEWS_A_RIDE = 3;

// n different ones, those not in `last` (the ride before) first.
export function pickSome(list, n, last = [], rand = Math.random) {
  const mixed = list.map((v) => [last.includes(v) ? 1 : 0, rand(), v]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return mixed.slice(0, n).map((m) => m[2]);
}
// How long the first ad stays (s): the next slides in halfway through the ride.
const FIRST_AD = 2.8;

export function createTaxiViews({ $, shops }) {
  const base = import.meta.env?.BASE_URL || '/';
  const url = (v) => `${base}assets/taxi/view/${v}.webp`;
  const ad = CAMPAIGNS.fashion;
  let views = [], ready = false, slide = Math.floor(Math.random() * ad.slides.length), raf = 0;
  // Pick this ride's pictures and start fetching them.
  function load(night) {
    if (ready) return;
    ready = true;
    views = pickSome(VIEWS[night ? 'night' : 'day'], VIEWS_A_RIDE, views);
    for (const u of [`${base}assets/taxi/seats.webp`, `${base}assets/taxi/mirror.webp`, ...views.map(url), base + ad.sheet]) new Image().src = u;
  }
  function show(night) {
    load(night);
    ready = false; // (the next ride picks again)
    $('taxi-street').replaceChildren(...views.map((v, i) => {
      const e = document.createElement('i');
      e.style.backgroundImage = `url("${url(v)}")`;
      e.style.setProperty('--i', i);
      return e;
    }));
    const g = $('taxi-ad').getContext('2d');
    const draw = createShopAd(ad, { base, lang: getLanguage, shops: shops(), from: (slide + 1) * SLIDE - FIRST_AD });
    slide = (slide + 2) % ad.slides.length;
    const t0 = performance.now();
    const loop = (now) => { draw(g, Math.max(0, now - t0) / 1000); raf = requestAnimationFrame(loop); };
    cancelAnimationFrame(raf);
    loop(t0);
  }
  const hide = () => cancelAnimationFrame(raf);
  return { load, show, hide };
}
