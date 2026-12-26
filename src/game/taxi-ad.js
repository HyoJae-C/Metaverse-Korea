// The taxi ride's screen: the shops' clothes ads (game/shop-ads.js, as on the
// big screens) over the whole of it, two items a ride (Yozi 2026-12-27: "the
// ad simply fills the front", in place of the drawn back seat). The picture
// is fetched while the taxi drives up.
import { getLanguage } from '../core/i18n.js';
import { CAMPAIGNS, SLIDE, createShopAd } from './shop-ads.js';

export const FIRST_AD = 2.8; // s: the next one slides in halfway through the ride
// Where in the campaign to start, so that `slide` shows for FIRST_AD, then the one after it.
export const adStart = (slide) => (slide + 1) * SLIDE - FIRST_AD;

export function createTaxiAd({ $, shops }) {
  const base = import.meta.env?.BASE_URL || '/';
  const ad = { ...CAMPAIGNS.fashion, sheet: 'ads/fashion-winter-2x.webp' }; // (the big screens' sheet at twice the size)
  let slide = Math.floor(Math.random() * ad.slides.length), raf = 0;
  const load = () => { new Image().src = base + ad.sheet; };
  function show() {
    const c = $('taxi-ad'), g = c.getContext('2d');
    const draw = createShopAd(ad, { base, lang: getLanguage, shops: shops(), from: adStart(slide) });
    slide = (slide + 2) % ad.slides.length;
    const t0 = performance.now();
    const loop = (now) => {
      // (sharp on a phone, but no more than twice the CSS size; turned sideways mid-ride it follows)
      const k = Math.min(2, devicePixelRatio || 1), w = Math.round(c.clientWidth * k), h = Math.round(c.clientHeight * k);
      if (w && h) {
        if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
        draw(g, Math.max(0, now - t0) / 1000);
      }
      raf = requestAnimationFrame(loop);
    };
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
  }
  const hide = () => cancelAnimationFrame(raf);
  return { load, show, hide };
}
