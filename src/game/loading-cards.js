// What covers the screen on the way in and out of a big room (the Botanic
// Park, the Sky Dome, the zoo …): a card with a 3D picture and a line. First
// what to do there, then how something in the game works, then a clothes ad
// (Yozi 2026-12-28). A card stays CARD_S; how many you see is only how long
// the loading really takes, and the cover goes the moment the room is ready.
// The cards change by CSS animation: that goes on while building the room
// holds the page. Downloaded at the door, never with the game's first download.
import './loading-cards.css';
import { getLanguage, localName, t } from '../core/i18n.js';
import { L } from '../ui/pocha-ui.js';
import { CAMPAIGNS, SLIDE, createShopAd } from './shop-ads.js';

export const CARD_S = 2, LATER = 0.45; // s
// Rooms with a picture of their own: public/loading/<store id>.webp
// (scripts/loading-cards/shot.mjs). Without one the card has its words only.
export const PICTURES = new Set(['seoul-botanic-garden', 'seoul-botanic-greenhouse', 'gocheok-sky-dome', 'cgp-zoo']);
// How the game works: a tip (i18n tip.<n>) with its picture, public/loading/<pic>.webp.
export const HOW = [{ tip: 2, pic: 'how-bike' }, { tip: 5, pic: 'how-fishing' }];
export const CARD_TEXT = {
  here: { en: 'What to do here', ko: '여기서 할 일', ja: 'ここでできること', zh: '在这里可以做', es: 'Qué hacer aquí', fr: 'Que faire ici', pt: 'O que fazer aqui', id: 'Yang bisa dilakukan', th: 'ทำอะไรได้ที่นี่', vi: 'Làm gì ở đây', ar: 'ماذا تفعل هنا' },
  how: { en: 'How to play', ko: '게임 방법', ja: '遊び方', zh: '玩法', es: 'Cómo jugar', fr: 'Comment jouer', pt: 'Como jogar', id: 'Cara bermain', th: 'วิธีเล่น', vi: 'Cách chơi', ar: 'طريقة اللعب' },
};

export function createLoadingCards({ box, shops = () => [] }) {
  const base = import.meta.env?.BASE_URL || '/';
  const pics = new Map(); // name -> <img>, kept: decoded before it is wanted
  let how = Math.floor(Math.random() * HOW.length), slide = Math.floor(Math.random() * CAMPAIGNS.fashion.slides.length), ad = null;
  const pic = (name) => {
    if (!pics.has(name)) { const im = new Image(); im.alt = ''; im.src = `${base}loading/${name}.webp`; im.decode?.().catch(() => {}); pics.set(name, im); }
    return pics.get(name);
  };
  const el = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; if (text) e.textContent = text; return e; };
  function card(kind, head, title, text, picture) {
    const c = el('div', 'load-card ' + kind), words = el('div', 'load-words');
    words.append(el('small', '', head));
    if (title) words.append(el('strong', '', title));
    if (text) words.append(el('p', '', text));
    if (picture) { const f = el('div', 'load-pic'); f.append(pic(picture)); c.append(f); }
    c.append(words);
    return c;
  }
  // The game's own line and the ad, each a CARD_S after the one before.
  const nextHow = () => { const h = HOW[how]; how = (how + 1) % HOW.length; return card('how', '💡 ' + L(CARD_TEXT.how), '', t('tip.' + h.tip), h.pic); };
  function put(cards, first = 0) {
    cards.forEach((c, i) => { c.style.animationDelay = `${i ? first + i * CARD_S : first}s`; });
    box.classList.add('cards');
    box.append(...cards, el('i', 'load-bar'));
  }
  const here = (store) => { const lang = getLanguage(); return card('here', '📍 ' + L(CARD_TEXT.here), localName(store.name, lang), localName(store.tagline, lang), PICTURES.has(store.id) && store.id); };
  function adCard() {
    const c = el('canvas', 'load-card ad'), k = Math.min(2, devicePixelRatio || 1);
    c.width = Math.round(innerWidth * k); c.height = Math.round(innerHeight * k);
    ad(c.getContext('2d'), slide * SLIDE + 2); // (one still picture: nothing moves while the page is held)
    slide = (slide + 1) % CAMPAIGNS.fashion.slides.length;
    return c;
  }
  return {
    // At the door: what the next cover shows is on its way.
    warm(store) {
      if (PICTURES.has(store.id)) pic(store.id);
      pic(HOW[how].pic);
      if (!ad) {
        ad = createShopAd(CAMPAIGNS.fashion, { base, lang: getLanguage, shops: shops() });
        const c = document.createElement('canvas'); c.width = c.height = 8;
        ad(c.getContext('2d'), 0); // (its first drawing fetches the clothes' picture and letters)
      }
    },
    // Into `store`: the cards, one after another. later: only if it takes a
    // moment (a room still kept opens at once: just its colour and name).
    show(store, { later = false } = {}) {
      this.warm(store);
      if (later) box.append(el('strong', 'load-name', '📍 ' + localName(store.name, getLanguage())));
      put([here(store), nextHow(), adCard()], later ? LATER : 0);
    },
    // From a room out to the street (to: null) or into the next one: normally
    // over in a blink, so the card comes only if it takes a moment.
    pass(from, to) {
      if (to) { this.show(to, { later: true }); return; }
      this.warm(from);
      box.append(el('strong', 'load-name', '🚪 ' + t('shop.leave')));
      put([nextHow(), adCard()], LATER);
    },
    hide() { box.classList.remove('cards'); box.querySelectorAll('.load-card, .load-bar, .load-name').forEach((e) => e.remove()); },
  };
}
