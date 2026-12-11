// Scrap collecting's keeper (core/scrap.js has the rules): my load, my
// handcart and the money. Loaded with game/scrap.js.
//
// On the server (supabase/114_scrap.sql) the piles, the roll, the load and
// the money are the server's; buying the cart and selling the load leave a
// receipt (coin_ledger, kind 'scrap') and a request id makes a double tap or
// a retry move money once. Without the server (local play, tests) it all
// stays in this browser.
//
// Every keeper answers the same:
//   info()                 → { now, win, cart, cfg, prices, bag, picked: [spot ids] } or { error }
//   pick(point)            → { item, bag, n, cap } or { error, wait?, n?, cap? }
//   buyCart({ requestId, price }, note) → { cart: true } or { error, price? }
//   sell({ requestId }, note) → { paid, sold } or { error }
// error: 'signin' | 'point' | 'gone' | 'fast' | 'full' | 'have' | 'price' |
//   'nosave' | 'coins' | 'none' | 'missing' | 'network'
import { SCRAP, SCRAP_ITEMS, bagCount, bagWorth, rollScrap, scrapCap, spotOf, spotOut, windowNo } from './scrap.js';

export const newRequestId = () => (globalThis.crypto?.randomUUID?.() || `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`);
const LOCAL_KEY = 'mkscrap.local'; // not "mk.": stays out of the cloud save
const prices0 = () => Object.fromEntries(SCRAP_ITEMS.map((i) => [i.id, i.price]));

// In this browser only.
export class LocalScrap {
  constructor(wallet, storage = globalThis.localStorage, random = Math.random) {
    Object.assign(this, { wallet, storage, random });
    this.shared = false;
  }
  _load() {
    let s = null;
    try { s = JSON.parse(this.storage.getItem(LOCAL_KEY) || 'null'); } catch { /* broken */ }
    return { cart: !!s?.cart, bag: s?.bag || {}, picked: s?.picked || {}, at: s?.at || 0, ids: s?.ids || [] };
  }
  _save(s) { try { this.storage.setItem(LOCAL_KEY, JSON.stringify(s)); } catch { /* storage blocked */ } }
  async info(now = Date.now()) {
    const s = this._load(), win = windowNo(now);
    return { now, win, cart: s.cart, cfg: { ...SCRAP }, prices: prices0(), bag: { ...s.bag }, picked: Object.keys(s.picked).filter((k) => s.picked[k] === win) };
  }
  async pick(point, now = Date.now()) {
    if (!spotOf(point)) return { error: 'point' };
    const s = this._load(), win = windowNo(now);
    if (!spotOut(point, win) || s.picked[point] === win) return { error: 'gone' };
    if (now < s.at + SCRAP.gapMs) return { error: 'fast', wait: s.at + SCRAP.gapMs - now };
    const n = bagCount(s.bag), cap = scrapCap(s.cart);
    if (n >= cap) return { error: 'full', n, cap };
    const item = rollScrap(this.random()).id;
    s.bag[item] = (s.bag[item] || 0) + 1;
    for (const k of Object.keys(s.picked)) if (s.picked[k] < win - 1) delete s.picked[k];
    s.picked[point] = win;
    s.at = now;
    this._save(s);
    return { item, bag: { ...s.bag }, n: n + 1, cap };
  }
  async buyCart({ requestId, price }, note) {
    const s = this._load();
    if (s.ids.includes(requestId)) return { cart: true };
    if (s.cart) return { error: 'have' };
    if (price !== SCRAP.cartPrice) return { error: 'price', price: SCRAP.cartPrice };
    if (!this.wallet.spend(SCRAP.cartPrice, note, { ask: false })) return { error: 'coins' };
    s.cart = true;
    s.ids = [...s.ids, requestId].slice(-40);
    this._save(s);
    return { cart: true };
  }
  async sell({ requestId }, note) {
    const s = this._load();
    if (s.ids.includes(requestId)) return { paid: 0, sold: 0 };
    const sold = bagCount(s.bag), paid = bagWorth(s.bag);
    if (!sold) return { error: 'none' };
    s.bag = {};
    s.ids = [...s.ids, requestId].slice(-40);
    this._save(s);
    this.wallet.add(paid, note);
    return { paid, sold };
  }
}

// In Supabase. cloud: the game's CloudSave (signed in).
export class SupabaseScrap {
  constructor(cloud, wallet) {
    this.cloud = cloud;
    this.wallet = wallet;
    this.applied = new Set(); // request ids already shown in the local wallet
    this.shared = true;
  }
  get client() { return this.cloud.client; }
  _sf() { return (this.wallet.server && this.wallet._sf?.()) || 1; } // won per server unit
  _err(error) {
    if (!error) return null;
    if (error.code === '42P01' || error.code === 'PGRST205' || error.code === 'PGRST202' || /does not exist|schema cache|could not find/i.test(error.message || '')) return 'missing';
    return 'network';
  }
  async _call(fn, args) {
    try {
      const { data, error } = await this.client.rpc(fn, args);
      const e = this._err(error);
      if (e) return { error: e };
      if (!data || data.status !== 'ok') return { ...(data || {}), error: data?.status || 'network' };
      return data;
    } catch { return { error: 'network' }; }
  }
  _settle() { return this.wallet.server ? this.wallet.flush() : this.cloud.flush(); } // (what I earned or spent just now reaches the server first)
  async info() {
    const d = await this._call('scrap_info');
    if (d.error) return d;
    const f = this._sf(), prices = prices0();
    for (const [id, p] of Object.entries(d.items || {})) prices[id] = Number(p) * f;
    const cfg = { ...SCRAP, hand: Number(d.hand) || SCRAP.hand, cart: Number(d.cartCap) || SCRAP.cart, cartPrice: d.cartPrice != null ? Number(d.cartPrice) * f : SCRAP.cartPrice,
      windowMin: Number(d.windowMin) || SCRAP.windowMin, share: Number(d.share) || SCRAP.share, gapMs: d.gapMs != null ? Number(d.gapMs) : SCRAP.gapMs };
    return { now: Number(d.now) || Date.now(), win: Number(d.win), cart: !!d.cart, cfg, prices, bag: { ...(d.bag || {}) }, picked: Array.isArray(d.picked) ? d.picked : [] };
  }
  async pick(point) {
    const d = await this._call('scrap_pick', { p_point: point });
    if (d.error) return { error: d.error, wait: d.wait, n: d.n, cap: d.cap };
    return { item: d.item, bag: { ...(d.bag || {}) }, n: Number(d.n) || 0, cap: Number(d.cap) || 0 };
  }
  async buyCart({ requestId, price }, note) {
    if (!(await this._settle())) return { error: 'network' };
    const f = this._sf();
    const d = await this._call('scrap_buy_cart', { p_request_id: requestId, p_price: Math.round(price / f) });
    if (d.error) return { error: d.error, price: d.price != null ? d.price * f : undefined };
    if (!this.applied.has(requestId)) {
      this.applied.add(requestId);
      const p = Number(d.price) * f || price;
      if (this.wallet.server && d.ver != null) this.wallet.charged(d.charged ? p : 0, d, note);
      else if (d.charged) this.wallet.add(-p, note);
    }
    return { cart: true };
  }
  async sell({ requestId }, note) {
    if (!(await this._settle())) return { error: 'network' };
    const d = await this._call('scrap_sell', { p_request_id: requestId });
    if (d.error) return { error: d.error };
    const paid = Number(d.paid) * this._sf() || 0;
    if (!this.applied.has(requestId)) {
      this.applied.add(requestId);
      if (this.wallet.server && d.ver != null) this.wallet.credited(paid, d, note);
      else if (d.sold) this.wallet.add(paid, note);
    }
    return { paid, sold: Number(d.sold) || 0 };
  }
}
