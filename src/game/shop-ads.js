// Ads for what the shops sell, on the big screens marked "ad": "fashion" in
// region.json (core/wall-screen.js; Yozi 2026-12-27: clothes in Seongsu and
// Hongdae). One item at a time: our own character wearing it on a strong flat
// colour, a big tilted line, then the item's name, price and shop, which are
// read from the item and the shop so an ad can't go out of date.
// A campaign's picture is one sheet of cut-outs side by side, downloaded only
// when a screen near you draws it.
import { ITEMS } from '../core/inventory.js';

const FONT = '"Apple SD Gothic Neo", "Noto Sans KR", "Hiragino Sans", "PingFang SC", system-ui, sans-serif';
const N = (en, ko, ja, zh) => ({ en, ko, ja, zh });
// head: *the words in the accent colour*; bg, edge: the flat colour and its darker band; accent.
export const CAMPAIGNS = {
  fashion: {
    sheet: 'ads/fashion-winter.webp',
    slides: [
      { item: 'outfit-raccoon-white', shop: 'monoroom', bg: '#e5233d', edge: '#a80f2c', accent: '#ffe14a', head: N('Hood up, *winter off!*', '모자 쓰면 *겨울 끝!*', 'かぶれば *冬も平気！*', '戴上帽子，*冬天不怕！*') },
      { item: 'outfit-nordic-red', shop: 'gwajam-club', bg: '#1257d6', edge: '#0a3796', accent: '#ffe14a', head: N('Wear *the snow!*', '눈꽃을 *입었다!*', '雪の花を *着よう！*', '把雪花 *穿上身！*') },
      { item: 'outfit-liner-olive', shop: 'monoroom', bg: '#ff8a00', edge: '#cc5a00', accent: '#1d1d22', head: N('Light and *so warm!*', '가볍고 *따뜻하게!*', '軽くて *あったかい！*', '轻便 *又保暖！*') },
      { item: 'outfit-shacket-camel', shop: 'denim-lab', bg: '#0a8f5b', edge: '#056240', accent: '#ffe14a', head: N('One check, *all set!*', '체크 하나면 *코디 끝!*', 'チェック一枚で *決まり！*', '一件格纹 *就搞定！*') },
      { item: 'outfit-shell-teal', shop: 'haneul-dept', bg: '#e6007e', edge: '#9c0056', accent: '#ffe14a', head: N('Windy? *Go hiking!*', '바람 불면 *산으로!*', '風の日こそ *山へ！*', '起风了，*上山去！*') },
    ],
  },
};
export const SLIDE = 6, FADE = 0.5; // s

// Which slide is up at `t`, and how far it has slid in (0-1).
export const slideAt = (t, n) => ({ i: Math.floor(t / SLIDE) % n, k: Math.min(1, (t % SLIDE) / FADE) });
export const adLang = (lang) => (['ko', 'ja', 'zh'].includes(lang) ? lang : 'en');

// Round letters for the item's name, the shop and the price (Yozi 2026-12-27: prettier
// ones), one font a language and one for prices, cut down to the letters in use by
// scripts/shop-ads/cut-fonts.py; a letter left out comes in the plain font. Downloaded
// with the first ad drawn. (SIL OFL: public/ads/fonts/LICENSE.txt)
const FONTS = {};
const loadFont = (base, id) => {
  if (FONTS[id] || typeof FontFace === 'undefined') return;
  FONTS[id] = new FontFace('shopad-' + id, `url(${base}ads/fonts/${id}.woff2)`);
  FONTS[id].load().then((f) => document.fonts.add(f)).catch(() => {});
};
const priceText = (it) => '₩' + it.price.toLocaleString('en-US');
// Every letter each font has to have.
export function adLetters(shops) {
  const all = (texts) => [...new Set(texts.join(''))].filter((c) => c !== ' ').sort().join(''), slides = Object.values(CAMPAIGNS).flatMap((c) => c.slides);
  const out = { price: all(slides.map((s) => priceText(ITEMS[s.item]))) };
  for (const l of ['en', 'ko', 'ja', 'zh']) out[l] = all(slides.flatMap((s) => { const n = shops.find((x) => x.id === s.shop).name; return [ITEMS[s.item].name[l], n[l] || n.en]; }));
  return out;
}

// shops: stores.json's stores; from: seconds on, so screens side by side show different items.
export function createShopAd(campaign, { base = '/', lang = () => 'en', shops = [], from = 0 }) {
  const { sheet, slides } = campaign;
  let im = null;
  const names = Object.fromEntries(shops.map((s) => [s.id, s.name]));
  const fit = (g, text, px, maxW, face = '') => { do g.font = `${face ? 400 : 900} ${px}px ${face && `"shopad-${face}", `}${FONT}`; while (g.measureText(text).width > maxW && (px -= 2) > 10); return px; };
  // One big line, its *words* in the accent colour, on a thick dark edge.
  const headline = (g, text, x, y, px, maxW, s) => {
    const bits = text.split('*'), all = bits.join('');
    px = fit(g, all, px, maxW);
    let at = x;
    g.lineJoin = 'round'; g.lineWidth = px * 0.2; g.strokeStyle = s.edge;
    g.strokeText(all, x, y);
    bits.forEach((b, i) => { g.fillStyle = i % 2 ? s.accent : '#fff'; g.fillText(b, at, y); at += g.measureText(b).width; });
  };
  return function draw(g, t) {
    if (!im) { im = new Image(); im.src = base + sheet; }
    const { width: W, height: H } = g.canvas, tall = H > W * 0.75, long = W > H * 3, u = (tall ? Math.min(W, H * 0.8) : H) / 100; // (nearly square: smaller words, so the clothes still show)
    const { i, k } = slideAt(t + from, slides.length), s = slides[i], it = ITEMS[s.item], l = adLang(lang());
    loadFont(base, l); loadFont(base, 'price');
    const ease = 1 - (1 - k) ** 3;
    g.fillStyle = s.bg; g.fillRect(0, 0, W, H);
    // A slanted band and a disc behind the model.
    const mx = tall ? W / 2 : W * 0.77, my = tall ? Math.max(u * 59, H * 0.36) : H * 0.05, mh = tall ? H - my + u * 8 : H * 1.24;
    g.fillStyle = s.edge;
    g.beginPath(); g.moveTo(mx - mh * 0.12, 0); g.lineTo(mx + mh * 0.5, 0); g.lineTo(mx + mh * 0.2, H); g.lineTo(mx - mh * 0.42, H); g.fill();
    g.fillStyle = 'rgba(255,255,255,.16)';
    for (let n = 0; n < 7; n++) { const y = ((n / 7 + t * 0.03) % 1) * H * 1.2 - H * 0.1; g.beginPath(); g.arc(((n * 0.41) % 1) * W, y, u * (2 + (n % 3) * 2), 0, 7); g.fill(); }
    if (im.naturalWidth) {
      const cw = im.naturalWidth / slides.length, ch = im.naturalHeight, w = mh * cw / ch;
      const bob = Math.sin(t * 2.2) * mh * 0.008;
      g.drawImage(im, i * cw, 0, cw, ch, mx - w / 2 + (1 - ease) * W * 0.4, my + bob, w, mh);
    }
    g.textBaseline = 'middle'; g.textAlign = 'left';
    const x = tall ? W * 0.06 : W * 0.05, max = tall ? W * 0.86 : W * 0.54;
    const name = it.name[l] || it.name.en, shop = names[s.shop]?.[l] || names[s.shop]?.en || '';
    g.save(); g.translate(x - (1 - ease) * W * 0.3, 0);
    // The line in one row on a long screen, in two on the others.
    const [y1, y2, nameY, big, small] = tall ? [16, 36, 53, 18, 9] : long ? [31, 0, 56, 32, 14] : [22, 45, 65, 22, 11];
    const [a, b] = s.head[l].split('*');
    g.save(); g.translate(0, u * y1); g.rotate(-0.05);
    if (long) headline(g, s.head[l], 0, 0, u * big, max, s); else { headline(g, a.trim(), 0, 0, u * big, max, s); headline(g, `*${b}*`, 0, u * (y2 - y1), u * big * 1.12, max, s); }
    g.restore();
    g.fillStyle = '#fff';
    fit(g, name, u * small * 1.12, max, l); g.fillText(name, 0, u * nameY);
    // The price, large and in the slide's own colour, and the shop on a white label.
    const price = priceText(it), pad = u * small * 0.5, gap = u * small * 0.45;
    let px = u * small, pw, sw;
    do { fit(g, price, px, max, 'price'); pw = g.measureText(price).width; fit(g, shop, px * 0.8, max, l); sw = g.measureText(shop).width; } while (pw + sw + gap + pad * 2 > max && (px -= 2) > 10);
    const lw = pw + sw + gap + pad * 2, lh = px * 1.55, ly = tall ? H - u * 9 : u * (long ? 81 : 84);
    g.fillStyle = '#fff'; g.beginPath(); g.roundRect(0, ly - lh / 2, lw, lh, lh / 2); g.fill();
    g.fillStyle = s.edge; fit(g, price, px, max, 'price'); g.fillText(price, pad, ly + px * 0.05);
    g.fillStyle = '#2b2b33'; fit(g, shop, px * 0.8, max, l); g.fillText(shop, pad + pw + gap, ly + px * 0.05);
    g.restore();
  };
}

// screens: every wall screen; the ones marked with a campaign's name show it.
export function shopAds(screens, opts) {
  for (const [name, c] of Object.entries(CAMPAIGNS)) screens.filter((w) => w.ad === name).forEach((w, n) => { w.draw = createShopAd(c, { ...opts, from: n * SLIDE }); });
}
