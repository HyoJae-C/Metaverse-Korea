// Metal detecting's keeper (core/dig.js has the rules): my detector, what
// is buried for me now and what I have found. Loaded with game/dig.js.
//
// On the server (supabase/115_dig.sql) the roll, the finds and the money
// are the server's: every find is a line in dig_log, buying the detector and
// selling junk leave a receipt (coin_ledger, kind 'dig'), and a request id
// makes a double tap or a retry move money once. Without the server (local
// play, tests) it all stays in this browser.
//
// Every keeper answers the same:
//   info()              → { now, detector, cfg, prices, seeds: [n], finds: { id: { n, found } } } or { error }
//   buy({ requestId, price }, note) → { detector: true, seeds } or { error, price? }
//   dig(seed)           → { item, first, seeds, finds } or { error, wait?, seeds? }
//   sell({ requestId }, note) → { paid, sold, finds } or { error }
// error: 'signin' | 'nodetector' | 'gone' | 'fast' | 'have' | 'price' |
//   'nosave' | 'coins' | 'none' | 'missing' | 'network'
import { DIG, DIG_ITEMS, junkWorth, newSeed, rollDig } from './dig.js';

export const newRequestId = () => (globalThis.crypto?.randomUUID?.() || `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`);
const LOCAL_KEY = 'mkdig.local'; // not "mk.": stays out of the cloud save
const prices0 = () => Object.fromEntries(DIG_ITEMS.filter((i) => i.kind === 'junk').map((i) => [i.id, i.price]));
const copy = (finds) => Object.fromEntries(Object.entries(finds || {}).map(([k, v]) => [k, { n: Number(v.n) || 0, found: Number(v.found) || 0 }]));

// In this browser only.
export class LocalDig {
  constructor(wallet, storage = globalThis.localStorage, random = Math.random) {
    Object.assign(this, { wallet, storage, random });
    this.shared = false;
  }
  _load() {
    let s = null;
    try { s = JSON.parse(this.storage.getItem(LOCAL_KEY) || 'null'); } catch { /* broken */ }
    return { detector: !!s?.detector, seeds: s?.seeds || [], finds: s?.finds || {}, at: s?.at || 0, ids: s?.ids || [] };
  }
  _save(s) { try { this.storage.setItem(LOCAL_KEY, JSON.stringify(s)); } catch { /* storage blocked */ } }
  _fill(s) { while (s.detector && s.seeds.length < DIG.live) s.seeds.push(newSeed(this.random)); }
  async info(now = Date.now()) {
    const s = this._load();
    if (s.detector && s.seeds.length < DIG.live) { this._fill(s); this._save(s); }
    return { now, detector: s.detector, cfg: { ...DIG }, prices: prices0(), seeds: [...s.seeds], finds: copy(s.finds) };
  }
  async buy({ requestId, price }, note) {
    const s = this._load();
    if (!s.ids.includes(requestId)) {
      if (s.detector) return { error: 'have' };
      if (price !== DIG.price) return { error: 'price', price: DIG.price };
      if (!this.wallet.spend(DIG.price, note, { ask: false })) return { error: 'coins' };
      s.detector = true;
      s.ids = [...s.ids, requestId].slice(-40);
    }
    this._fill(s);
    this._save(s);
    return { detector: true, seeds: [...s.seeds] };
  }
  async dig(seed, now = Date.now()) {
    const s = this._load();
    if (!s.detector) return { error: 'nodetector' };
    if (now < s.at + DIG.gapMs) return { error: 'fast', wait: s.at + DIG.gapMs - now };
    const at = s.seeds.indexOf(seed);
    if (at < 0) return { error: 'gone', seeds: [...s.seeds] };
    const item = rollDig(this.random()).id;
    const f = (s.finds[item] ||= { n: 0, found: 0 });
    const first = !f.found;
    f.n += 1; f.found += 1;
    s.seeds[at] = newSeed(this.random);
    s.at = now;
    this._save(s);
    return { item, first, seeds: [...s.seeds], finds: copy(s.finds) };
  }
  async sell({ requestId }, note) {
    const s = this._load();
    if (s.ids.includes(requestId)) return { paid: 0, sold: 0, finds: copy(s.finds) };
    const { n, paid } = junkWorth(s.finds);
    if (!n) return { error: 'none' };
    for (const i of DIG_ITEMS) if (i.kind === 'junk' && s.finds[i.id]) s.finds[i.id].n = 0;
    s.ids = [...s.ids, requestId].slice(-40);
    this._save(s);
    this.wallet.add(paid, note);
    return { paid, sold: n, finds: copy(s.finds) };
  }
}

// In Supabase. cloud: the game's CloudSave (signed in).
export class SupabaseDig {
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
  _seeds(d) { return Array.isArray(d.seeds) ? d.seeds.map(Number) : []; }
  async info() {
    const d = await this._call('dig_info');
    if (d.error) return d;
    const f = this._sf(), prices = prices0();
    for (const [id, p] of Object.entries(d.items || {})) prices[id] = Number(p) * f;
    const cfg = { ...DIG, price: d.price != null ? Number(d.price) * f : DIG.price, live: Number(d.live) || DIG.live, gapMs: d.gapMs != null ? Number(d.gapMs) : DIG.gapMs };
    return { now: Number(d.now) || Date.now(), detector: !!d.detector, cfg, prices, seeds: this._seeds(d), finds: copy(d.finds) };
  }
  async buy({ requestId, price }, note) {
    if (!(await this._settle())) return { error: 'network' };
    const f = this._sf();
    const d = await this._call('dig_buy', { p_request_id: requestId, p_price: Math.round(price / f) });
    if (d.error) return { error: d.error, price: d.price != null ? d.price * f : undefined };
    if (!this.applied.has(requestId)) {
      this.applied.add(requestId);
      const p = Number(d.price) * f || price;
      if (this.wallet.server && d.ver != null) this.wallet.charged(d.charged ? p : 0, d, note);
      else if (d.charged) this.wallet.add(-p, note);
    }
    return { detector: true, seeds: this._seeds(d) };
  }
  async dig(seed) {
    const d = await this._call('dig_dig', { p_seed: seed });
    if (d.error) return { error: d.error, wait: d.wait, seeds: d.seeds ? this._seeds(d) : undefined };
    return { item: d.item, first: !!d.first, seeds: this._seeds(d), finds: copy(d.finds) };
  }
  async sell({ requestId }, note) {
    if (!(await this._settle())) return { error: 'network' };
    const d = await this._call('dig_sell', { p_request_id: requestId });
    if (d.error) return { error: d.error };
    const paid = Number(d.paid) * this._sf() || 0;
    if (!this.applied.has(requestId)) {
      this.applied.add(requestId);
      if (this.wallet.server && d.ver != null) this.wallet.credited(paid, d, note);
      else if (d.sold) this.wallet.add(paid, note);
    }
    return { paid, sold: Number(d.sold) || 0, finds: copy(d.finds) };
  }
}
