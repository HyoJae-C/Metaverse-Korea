// The weekend farm's keeper (core/farm.js has the rules): my beds, my barn
// and the money. Loaded with the glasshouse.
//
// On the server (supabase/064_farm.sql) the beds, the clock and the money
// are the server's: planting takes the seed's price with a receipt
// (coin_ledger, kind 'farm'), selling pays for the whole barn with one, and
// a request id makes a double tap or a retry move money once. Without the
// server (local play, tests) it all stays in this browser.
//
// Every keeper answers the same:
//   info()                         → { now, beds: [bed|null × n], soil: [tilled empty beds] (null: no hoe on this server yet), barn, seeds, crops } or { error }
//   buySeeds({ requestId, crop, n, price }, note) → { seeds } or { error, price? } (the seed shop; price: for them all)
//   plant({ requestId, bed, crop, price }, note) → { bed: { crop, at, wet, n }, seeds? } or { error, price? }
//     (a crop that is not sold at the farm comes out of the seed pouch: no money, error 'noseed' without one)
//   water(bed)                     → { wet, n } or { error } (once a Korean day)
//   till(bed)                      → {} or { error } (an empty bed; 'done' if already tilled)
//   weed(bed)                      → { pulled } or { error } (all weeds showing; 'noweeds')
//   pick(bed)                      → { crop, fresh, care, barn } or { error, left? }
//   sell({ requestId }, note)      → { paid, sold } or { error }
// error: 'signin' | 'crop' | 'bed' | 'busy' | 'price' | 'nosave' | 'coins' |
//   'noseed' | 'empty' | 'late' | 'wet' | 'unripe' | 'none' | 'done' | 'noweeds' | 'missing' | 'network'
// A bed: { crop, at, wet, n, tl (planted in tilled soil), w (weeds showing) }.
// Times are the keeper's clock in ms; `now` in info() lets the game follow it.
import { CROPS, FARM_BEDS, SEED_PACK_MAX, barnCount, barnKey, barnWorth, bedState, careOf, cropById, kstDayNo, localWeeds } from './farm.js';

export const newRequestId = () => (globalThis.crypto?.randomUUID?.() || `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`);
const LOCAL_KEY = 'mkfarm.local'; // not "mk.": stays out of the cloud save
const crops0 = () => Object.fromEntries(CROPS.map((c) => [c.id, { grow: c.grow, seed: c.seed, sell: c.sell, fresh: c.fresh, care: c.care, from: c.from }]));

// In this browser only.
export class LocalFarm {
  constructor(wallet, storage = globalThis.localStorage) {
    Object.assign(this, { wallet, storage });
    this.shared = false;
  }
  _load() {
    let s = null;
    try { s = JSON.parse(this.storage.getItem(LOCAL_KEY) || 'null'); } catch { /* broken */ }
    return s && Array.isArray(s.beds) ? { beds: s.beds.slice(0, FARM_BEDS), soil: s.soil || [], barn: s.barn || {}, seeds: s.seeds || {}, ids: s.ids || [] } : { beds: [], soil: [], barn: {}, seeds: {}, ids: [] };
  }
  _save(s) { try { this.storage.setItem(LOCAL_KEY, JSON.stringify(s)); } catch { /* storage blocked */ } }
  _beds(s, now) { return Array.from({ length: FARM_BEDS }, (_, i) => this._bed(s.beds[i], i, now)); }
  _bed(b, i, now = Date.now()) { return b ? { crop: b.crop, at: b.at, wet: b.wet ?? null, n: b.n || 0, tl: !!b.tl, w: Math.max(0, localWeeds(b, i, now) - (b.pulled || 0)) } : null; }
  async info(now = Date.now()) { const s = this._load(); return { now, beds: this._beds(s, now), soil: [...s.soil], barn: { ...s.barn }, seeds: { ...s.seeds }, crops: crops0() }; }
  async till(bed) {
    const s = this._load();
    if (!(bed >= 0 && bed < FARM_BEDS)) return { error: 'bed' };
    if (s.beds[bed]) return { error: 'busy' };
    if (s.soil.includes(bed)) return { error: 'done' };
    s.soil.push(bed);
    this._save(s);
    return {};
  }
  async weed(bed, now = Date.now()) {
    const s = this._load(), b = s.beds[bed];
    if (!b) return { error: 'empty' };
    const all = localWeeds(b, bed, now);
    if (all <= (b.pulled || 0)) return { error: 'noweeds' };
    const pulled = all - (b.pulled || 0);
    b.pulled = all;
    this._save(s);
    return { pulled };
  }
  async buySeeds({ requestId, crop, n, price }, note) {
    const c = cropById(crop), s = this._load();
    if (!c || c.from !== 'shop' || !(Number.isInteger(n) && n >= 1 && n <= SEED_PACK_MAX)) return { error: 'crop' };
    if (s.ids.includes(requestId)) return { seeds: { ...s.seeds } };
    if (price !== c.seed * n) return { error: 'price', price: c.seed * n };
    if (!this.wallet.spend(c.seed * n, note, { ask: false })) return { error: 'coins' };
    s.seeds[crop] = (s.seeds[crop] || 0) + n;
    s.ids = [...s.ids, requestId].slice(-40);
    this._save(s);
    return { seeds: { ...s.seeds } };
  }
  async plant({ requestId, bed, crop, price }, note, now = Date.now()) {
    const c = cropById(crop), s = this._load();
    if (!c) return { error: 'crop' };
    if (!(bed >= 0 && bed < FARM_BEDS)) return { error: 'bed' };
    if (s.ids.includes(requestId)) return { bed: this._bed(s.beds[bed], bed, now) };
    if (s.beds[bed]) return { error: 'busy' };
    if (c.from === 'farm') {
      if (price !== c.seed) return { error: 'price', price: c.seed };
      if (!this.wallet.spend(c.seed, note, { ask: false })) return { error: 'coins' };
    } else {
      if (!(s.seeds[crop] > 0)) return { error: 'noseed' };
      s.seeds[crop] -= 1;
    }
    const tl = s.soil.includes(bed);
    s.soil = s.soil.filter((b) => b !== bed); // (the crop takes the tilled soil)
    s.beds[bed] = { crop, at: now, wet: null, n: 0, tl, pulled: 0 };
    s.ids = [...s.ids, requestId].slice(-40);
    this._save(s);
    return { bed: this._bed(s.beds[bed], bed, now), seeds: { ...s.seeds } };
  }
  async water(bed, now = Date.now()) {
    const s = this._load(), b = s.beds[bed];
    if (!b) return { error: 'empty' };
    const st = bedState(b, now);
    if (st.stage === 'ripe') return { error: 'late' };
    if (st.n >= st.need || (Number.isFinite(b.wet) && kstDayNo(b.wet) === kstDayNo(now))) return { error: 'wet', wet: b.wet, n: st.n };
    b.wet = now; b.n = st.n + 1;
    this._save(s);
    return { wet: now, n: b.n };
  }
  async pick(bed, now = Date.now()) {
    const s = this._load(), b = s.beds[bed];
    if (!b) return { error: 'empty' };
    const st = bedState(this._bed(b, bed, now), now);
    if (st.stage !== 'ripe') return { error: 'unripe', left: st.left };
    const care = st.fresh && st.care;
    const k = barnKey(b.crop, st.fresh, care);
    s.barn[k] = (s.barn[k] || 0) + 1;
    s.beds[bed] = null;
    this._save(s);
    return { crop: b.crop, fresh: st.fresh, care, barn: { ...s.barn } };
  }
  async sell({ requestId }, note) {
    const s = this._load();
    if (s.ids.includes(requestId)) return { paid: 0, sold: 0 };
    const sold = barnCount(s.barn), paid = barnWorth(s.barn);
    if (!sold) return { error: 'none' };
    s.barn = {};
    s.ids = [...s.ids, requestId].slice(-40);
    this._save(s);
    this.wallet.add(paid, note);
    return { paid, sold };
  }
}

const CALL_TIMEOUT = 15000; // ms: a farm call that hasn't answered by then failed

// In Supabase. cloud: the game's CloudSave (signed in).
export class SupabaseFarm {
  constructor(cloud, wallet) {
    this.cloud = cloud;
    this.wallet = wallet;
    this.applied = new Set(); // request ids already shown in the local wallet
    this.shared = true;
    this.missing = false; // the SQL isn't set up yet
    this.timeout = CALL_TIMEOUT;
  }
  get client() { return this.cloud.client; }
  _sf() { return (this.wallet.server && this.wallet._sf?.()) || 1; } // won per server unit
  _err(error) {
    if (!error) return null;
    if (error.code === '42P01' || error.code === 'PGRST205' || error.code === 'PGRST202' || /does not exist|schema cache|could not find/i.test(error.message || '')) { this.missing = true; return 'missing'; }
    return 'network';
  }
  async _call(fn, args) {
    try {
      // (a call that never answers, e.g. after the computer slept, must not
      // leave the farm busy for good: the stall's buttons stayed dead, 12-25)
      const { data, error } = await Promise.race([
        this.client.rpc(fn, args),
        new Promise((ok) => setTimeout(() => ok({ error: { message: 'timeout' } }), this.timeout)),
      ]);
      const e = this._err(error);
      if (e) return { error: e };
      if (!data || data.status !== 'ok') return { ...(data || {}), error: data?.status || 'network' };
      return data;
    } catch { return { error: 'network' }; }
  }
  _settle() { return this.wallet.server ? this.wallet.flush() : this.cloud.flush(); } // (what I earned or spent just now reaches the server first)
  async info() {
    const d = await this._call('farm_info');
    if (d.error) return d;
    const f = this._sf(), n = Number(d.beds) || FARM_BEDS;
    const beds = Array.from({ length: n }, () => null);
    for (const b of d.mine || []) if (b.bed >= 0 && b.bed < n) beds[b.bed] = { crop: b.crop, at: b.at, wet: b.wet ?? null, n: Number(b.n) || 0, tl: !!b.tl, w: Number(b.w) || 0 };
    const crops = crops0();
    for (const [id, c] of Object.entries(d.crops || {})) if (crops[id]) crops[id] = { from: c.from || crops[id].from, grow: Number(c.grow) || crops[id].grow, seed: c.seed * f, sell: c.sell * f, fresh: (Number(c.fresh) || Math.round(c.sell * (Number(d.fresh) || 1.5))) * f };
    for (const [id, c] of Object.entries(d.crops || {})) if (crops[id]) crops[id].care = (Number(c.care) || careOf(crops[id].fresh / f)) * f;
    return { now: Number(d.now) || Date.now(), beds, soil: Array.isArray(d.soil) ? d.soil.map(Number) : null, barn: { ...(d.barn || {}) }, seeds: { ...(d.seeds || {}) }, crops }; // (soil null: the server has no hoe yet, 153_farm_care.sql)
  }
  async plant({ requestId, bed, crop, price }, note) {
    if (!cropById(crop)) return { error: 'crop' };
    if (!(await this._settle())) return { error: 'network' };
    const f = this._sf();
    const d = await this._call('farm_plant', { p_request_id: requestId, p_bed: bed, p_crop: crop, p_price: Math.round(price / f) });
    if (d.error) return { error: d.error, price: d.price != null ? d.price * f : undefined };
    if (!this.applied.has(requestId)) {
      this.applied.add(requestId);
      const p = Number(d.price) * f || price;
      if (this.wallet.server && d.ver != null) this.wallet.charged(d.charged ? p : 0, d, note);
      else if (d.charged) this.wallet.add(-p, note);
    }
    return { bed: d.bed ? { crop: d.bed.crop, at: d.bed.at, wet: d.bed.wet ?? null, n: 0 } : null, seeds: d.seeds ? { ...d.seeds } : undefined }; // (tilled or not: the game knew its soil)
  }
  async buySeeds({ requestId, crop, n, price }, note) {
    if (cropById(crop)?.from !== 'shop') return { error: 'crop' };
    if (!(await this._settle())) return { error: 'network' };
    const f = this._sf();
    const d = await this._call('farm_seed_buy', { p_request_id: requestId, p_crop: crop, p_n: n, p_price: Math.round(price / f) });
    if (d.error) return { error: d.error, price: d.price != null ? d.price * f : undefined };
    if (!this.applied.has(requestId)) {
      this.applied.add(requestId);
      const p = Number(d.price) * f || price;
      if (this.wallet.server && d.ver != null) this.wallet.charged(d.charged ? p : 0, d, note);
      else if (d.charged) this.wallet.add(-p, note);
    }
    return { seeds: { ...(d.seeds || {}) } };
  }
  async water(bed) {
    const d = await this._call('farm_water', { p_bed: bed });
    return d.error ? { error: d.error, wet: d.wet, n: d.n } : { wet: d.wet, n: Number(d.n) || 1 };
  }
  async till(bed) {
    const d = await this._call('farm_till', { p_bed: bed });
    return d.error ? { error: d.error } : {};
  }
  async weed(bed) {
    const d = await this._call('farm_weed', { p_bed: bed });
    return d.error ? { error: d.error } : { pulled: Number(d.pulled) || 0 };
  }
  async pick(bed) {
    const d = await this._call('farm_pick', { p_bed: bed });
    return d.error ? { error: d.error, left: d.left } : { crop: d.crop, fresh: !!d.fresh, care: !!d.care, barn: { ...(d.barn || {}) } };
  }
  async sell({ requestId }, note) {
    if (!(await this._settle())) return { error: 'network' };
    const d = await this._call('farm_sell', { p_request_id: requestId });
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
