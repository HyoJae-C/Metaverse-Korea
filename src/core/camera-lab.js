// The camera counter's till, the album and the looks of a print
// (core/camera.js has the cameras). Loaded with the viewfinder or the
// counter's panel, not in the first download.
//
// On the server (supabase/080_cameras.sql) every purchase takes the money and
// writes its receipt in one step, each shot is counted against its roll, and
// the pictures are small JPEGs in the 'photos' storage bucket (one upload a
// photo). Without the server (local play, tests) it all stays in this
// browser.
//
// Every lab:
//   info() → { prices: { item: won }, shots: { item: n }, hours, max, count } | { error }
//   buy({ requestId, item, price }, note) → { charged, shots } | { error, price? }
//   shot({ id, roll, look }) → { left, count } | { error }
//   put(id, dataUrl) → true when the picture is kept
//   develop({ requestId, roll, price }, note) → { ready (ms) } | { error, price? }
//   pickup(roll) → { ok: true } | { error }
//   album() → { photos: [{ id, roll, kind, look, at, ready, src }], rolls: [{ id, kind, shots, used, sent, readyAt }], max, now } | { error }
//   remove(id) → true
//   give({ id, photo, friend }) → { ok: true } | { error }   a copy into a friend's album (mine stays;
//     supabase/230_camera_give.sql). A given photo in album() also has from (the giver's name) and isNew.
//   Every photo in album() has owner and file: where its picture is (a frame at home shows it: core/photo-frames.js).
// error: 'signin' | 'item' | 'coins' | 'price' | 'roll' | 'empty' | 'sent' |
//   'full' | 'none' | 'wait' | 'instant' | 'missing' | 'network'; give: 'photo' | 'self' | 'notfriend' |
//   'has' | 'full' (their album) | 'rate'
import { ALBUM_MAX, CAMERA_ITEMS, DEV_HOURS, DEV_PRICE } from './camera.js';

export const newRequestId = () => (globalThis.crypto?.randomUUID?.() || 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16)));
const LOCAL_KEY = 'mkcam.local'; // not "mk.": stays out of the cloud save
const GIVEN_KEY = 'mkcam.given'; // (this browser's tabs: copies given to each other)
const PENDING_KEY = 'mkcam.pending'; // pictures the server hasn't got yet
export const MAX_SRC = 200000; // characters of a data: URL (a 480×360 JPEG is ~40-70k)
export const okPicture = (s) => typeof s === 'string' && s.length < MAX_SRC && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s);
const defaults = () => ({
  prices: { ...Object.fromEntries(Object.entries(CAMERA_ITEMS).map(([k, v]) => [k, v.price])), dev: DEV_PRICE },
  shots: Object.fromEntries(Object.entries(CAMERA_ITEMS).filter(([, v]) => v.shots).map(([k, v]) => [k, v.shots])),
  hours: DEV_HOURS, max: ALBUM_MAX,
});
const ROLL_KIND = { 'cam-disp': 'disp', 'film-insta': 'insta', 'film-roll': 'roll' };

// In this browser only.
export class LocalCameraLab {
  // me: () => { uid, name } of this tab (copies given between this browser's tabs).
  constructor(wallet, storage = globalThis.localStorage, me = () => ({ uid: 'me', name: '' })) {
    Object.assign(this, { wallet, storage, me });
    this.shared = false;
  }
  _given() { try { const l = JSON.parse(this.storage.getItem(GIVEN_KEY) || '[]'); return Array.isArray(l) ? l : []; } catch { return []; } }
  _mine() { const me = this.me().uid; return this._given().filter((g) => g.to === me); }
  _load() {
    let s = null;
    try { s = JSON.parse(this.storage.getItem(LOCAL_KEY) || 'null'); } catch { /* broken */ }
    return s && Array.isArray(s.rolls) && Array.isArray(s.photos) ? s : { rolls: [], photos: [], ids: [] };
  }
  _save(s) { try { this.storage.setItem(LOCAL_KEY, JSON.stringify(s)); return true; } catch { return false; } }
  async info() { const s = this._load(); return { ...defaults(), count: s.photos.length + this._mine().length }; }
  async buy({ requestId, item, price }, note, now = Date.now()) {
    const it = CAMERA_ITEMS[item];
    if (!it) return { error: 'item' };
    const s = this._load();
    if (s.ids?.includes(requestId)) return { charged: false, shots: it.shots };
    if (price !== it.price) return { error: 'price', price: it.price };
    if (!this.wallet.spend(price, note, { ask: false })) return { error: 'coins' };
    if (ROLL_KIND[item]) s.rolls.push({ id: requestId, kind: ROLL_KIND[item], shots: it.shots, used: 0, sent: false, readyAt: 0, picked: false, at: now });
    s.ids = [...(s.ids || []), requestId].slice(-40);
    this._save(s);
    return { charged: true, shots: it.shots };
  }
  async shot({ id, roll, look }, now = Date.now()) {
    const s = this._load(), r = s.rolls.find((x) => x.id === roll);
    if (!r) return { error: 'roll' };
    if (s.photos.some((p) => p.id === id)) return { left: r.shots - r.used, count: s.photos.length };
    if (r.sent) return { error: 'sent' };
    if (r.used >= r.shots) return { error: 'empty' };
    if (s.photos.length + this._mine().length >= ALBUM_MAX) return { error: 'full' };
    r.used += 1;
    s.photos.push({ id, roll, look: String(look || '').slice(0, 12), at: now, src: '' });
    this._save(s);
    return { left: r.shots - r.used, count: s.photos.length };
  }
  async put(id, src) {
    const s = this._load(), p = s.photos.find((x) => x.id === id);
    if (!p || !okPicture(src)) return false;
    p.src = src;
    return this._save(s);
  }
  async develop({ requestId, roll, price }, note, now = Date.now()) {
    const s = this._load(), r = s.rolls.find((x) => x.id === roll);
    if (!r) return { error: 'roll' };
    if (r.kind === 'insta') return { error: 'instant' };
    if (r.sent) return { ready: r.readyAt, charged: false };
    if (r.used < 1) return { error: 'none' };
    if (price !== DEV_PRICE) return { error: 'price', price: DEV_PRICE };
    if (!this.wallet.spend(price, note, { ask: false })) return { error: 'coins' };
    r.sent = true;
    r.readyAt = now + DEV_HOURS * 3600000;
    s.ids = [...(s.ids || []), requestId].slice(-40);
    this._save(s);
    return { ready: r.readyAt, charged: true };
  }
  async pickup(roll, now = Date.now()) {
    const s = this._load(), r = s.rolls.find((x) => x.id === roll);
    if (!r) return { error: 'roll' };
    if (r.picked) return { ok: true };
    if (!r.sent) return { error: 'none' };
    if (r.readyAt > now) return { error: 'wait' };
    r.picked = true;
    this._save(s);
    return { ok: true };
  }
  async album(now = Date.now()) {
    const s = this._load(), kind = (id) => s.rolls.find((r) => r.id === id);
    const all = this._given(), me = this.me().uid;
    const got = all.filter((g) => g.to === me).map((g) => ({ id: g.id, roll: null, kind: g.kind, look: g.look, at: g.at, ready: true, src: g.src, from: g.name, isNew: !g.seen, owner: g.key.split('/')[0], file: g.key.split('/')[1] }));
    if (got.some((g) => g.isNew)) { for (const g of all) if (g.to === me) g.seen = true; try { this.storage.setItem(GIVEN_KEY, JSON.stringify(all)); } catch { /* full */ } }
    return {
      max: ALBUM_MAX, now,
      photos: [...got, ...s.photos.map((p) => { const r = kind(p.roll); return { id: p.id, roll: p.roll, kind: r?.kind, look: p.look, at: p.at, ready: r?.kind === 'insta' || !!r?.picked, src: p.src, owner: me, file: p.id }; })].sort((a, b) => b.at - a.at),
      rolls: s.rolls.filter((r) => r.kind !== 'insta' && r.used > 0 && !r.picked).map((r) => ({ id: r.id, kind: r.kind, shots: r.shots, used: r.used, sent: r.sent, readyAt: r.readyAt })).reverse(),
    };
  }
  // The picture '<owner>/<file>' of an album of this browser, or null.
  srcOf(key) {
    const [owner, file] = String(key).split('/');
    return this._given().find((g) => g.key === key)?.src || (owner === this.me().uid && this._load().photos.find((p) => p.id === file)?.src) || null;
  }
  async remove(id) {
    const s = this._load();
    s.photos = s.photos.filter((p) => p.id !== id);
    this._save(s);
    const all = this._given(), me = this.me().uid, left = all.filter((g) => !(g.id === id && g.to === me));
    if (left.length !== all.length) { try { this.storage.setItem(GIVEN_KEY, JSON.stringify(left)); } catch { /* full */ } }
    return true;
  }
  // (the copy holds the picture itself: it stays when mine is deleted)
  async give({ id, photo, friend }, now = Date.now()) {
    const me = this.me(), s = this._load(), all = this._given();
    if (!friend || friend === me.uid) return { error: 'self' };
    if (all.some((g) => g.id === id)) return { ok: true };
    const own = s.photos.find((p) => p.id === photo), got = all.find((g) => g.id === photo && g.to === me.uid);
    if (!own && !got) return { error: 'photo' };
    const r = own && s.rolls.find((x) => x.id === own.roll);
    if (own && !(r?.kind === 'insta' || r?.picked)) return { error: 'wait' };
    const key = got ? got.key : `${me.uid}/${own.id}`; // (which picture it is, whoever passes it on)
    const theirs = all.filter((g) => g.to === friend);
    if (key.startsWith(friend + '/') || theirs.some((g) => g.key === key)) return { error: 'has' };
    if (theirs.length >= ALBUM_MAX) return { error: 'full' };
    all.push({ id, to: friend, key, name: me.name || '?', kind: got ? got.kind : r.kind, look: (got || own).look, at: now, src: (got || own).src, seen: false });
    try { this.storage.setItem(GIVEN_KEY, JSON.stringify(all)); } catch { return { error: 'network' }; }
    return { ok: true, key };
  }
  // An operator's roll is ready at once (supabase/231_camera_rush.sql). In
  // this browser nobody is one, unless a test says so.
  async rush(roll, operator = false) {
    if (!operator) return { error: 'no' };
    const s = this._load(), r = s.rolls.find((x) => x.id === roll);
    if (!r) return { error: 'roll' };
    if (!r.sent) return { error: 'none' };
    r.readyAt = 1;
    this._save(s);
    return { ok: true };
  }
  // (tests: the day at the counter is over)
  skipWait() { const s = this._load(); for (const r of s.rolls) if (r.sent) r.readyAt = 1; this._save(s); }
}

// A data: URL as a Blob (no fetch: works offline and in tests).
export function pictureBlob(src) {
  const bin = atob(src.slice(src.indexOf(',') + 1));
  const a = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
  return new Blob([a], { type: 'image/jpeg' });
}

// In Supabase. cloud: the game's CloudSave (signed in).
export class SupabaseCameraLab {
  constructor(cloud, wallet, storage = globalThis.localStorage) {
    Object.assign(this, { cloud, wallet, storage });
    this.applied = new Set(); // request ids already taken from the local wallet
    this.shared = true;
    this.missing = false; // the SQL isn't set up yet
  }
  get client() { return this.cloud.client; }
  get uid() { return this.cloud.user?.id; }
  _sf() { return (this.wallet.server && this.wallet._sf?.()) || 1; } // won per server unit
  _err(error) {
    if (!error) return null;
    if (error.code === '42P01' || error.code === 'PGRST205' || error.code === 'PGRST202' || /does not exist|schema cache|could not find/i.test(error.message || '')) { this.missing = true; return 'missing'; }
    return 'network';
  }
  // Where a picture is (public, by an address nobody can guess).
  url(id, owner = this.uid) { return `${this.cloud.cfg.url}/storage/v1/object/public/photos/${owner}/${id}.jpg`; }
  async info() {
    const { data, error } = await this.client.rpc('camera_info');
    const e = this._err(error);
    if (e) return { error: e };
    const d = defaults(), f = this._sf();
    for (const k of Object.keys(d.prices)) if (Number.isFinite(data?.prices?.[k])) d.prices[k] = data.prices[k] * f;
    for (const k of Object.keys(d.shots)) if (data?.shots?.[k] > 0) d.shots[k] = data.shots[k] | 0;
    return { ...d, hours: Number(data?.hours) || d.hours, max: Number(data?.max) || d.max, count: Number(data?.count) || 0 };
  }
  // Take the money the server took out of the wallet here too, once.
  _paid(requestId, data, price, note) {
    const p = Number(data.price) * this._sf() || price;
    if (this.applied.has(requestId)) return;
    this.applied.add(requestId);
    if (this.wallet.server && data.ver != null) { if (data.charged) this.wallet.charged(p, data, note); else this.wallet.charged(0, data); }
    else this.wallet.add(-p, note);
  }
  async _ready() { return !!(await (this.wallet.server ? this.wallet.flush() : this.cloud.flush())); }
  async buy({ requestId, item, price }, note) {
    if (!CAMERA_ITEMS[item]) return { error: 'item' };
    if (!(await this._ready())) return { error: 'network' };
    const { data, error } = await this.client.rpc('buy_camera', { p_request_id: requestId, p_item: item, p_price: Math.round(price / this._sf()) });
    const e = this._err(error);
    if (e) return { error: e };
    if (!data || data.status !== 'ok') return { error: data?.status || 'network', price: data?.price != null ? data.price * this._sf() : undefined };
    this._paid(requestId, data, price, note);
    return { charged: !!data.charged, shots: data.shots | 0 };
  }
  async shot({ id, roll, look }) {
    const { data, error } = await this.client.rpc('camera_shot', { p_id: id, p_roll: roll, p_look: look || '' });
    const e = this._err(error);
    if (e) return { error: e };
    if (!data || data.status !== 'ok') return { error: data?.status || 'network' };
    return { left: data.left | 0, count: data.count | 0 };
  }
  // The picture, to the bucket. Kept here until it is there (a dropped
  // connection: sent again by flush()).
  async put(id, src) {
    if (!okPicture(src)) return false;
    const { error } = await this.client.storage.from('photos').upload(`${this.uid}/${id}.jpg`, pictureBlob(src), { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false });
    const ok = !error || /exists|duplicate/i.test(error.message || '') || error.statusCode === '409';
    const list = this._pending().filter((p) => p.id !== id);
    if (!ok) list.push({ id, src });
    this._keep(list);
    return ok;
  }
  _pending() { try { const l = JSON.parse(this.storage.getItem(PENDING_KEY) || '[]'); return Array.isArray(l) ? l.filter((p) => p && typeof p.id === 'string' && okPicture(p.src)) : []; } catch { return []; } }
  _keep(list) { try { if (list.length) this.storage.setItem(PENDING_KEY, JSON.stringify(list.slice(-12))); else this.storage.removeItem(PENDING_KEY); } catch { /* storage full: the picture is lost */ } }
  pending(id) { return this._pending().find((p) => p.id === id)?.src || null; }
  async flush() { for (const p of this._pending()) if (!(await this.put(p.id, p.src))) break; }
  async develop({ requestId, roll, price }, note) {
    if (!(await this._ready())) return { error: 'network' };
    const { data, error } = await this.client.rpc('camera_develop', { p_request_id: requestId, p_roll: roll, p_price: Math.round(price / this._sf()) });
    const e = this._err(error);
    if (e) return { error: e };
    if (!data || data.status !== 'ok') return { error: data?.status || 'network', price: data?.price != null ? data.price * this._sf() : undefined };
    this._paid(requestId, data, price, note);
    return { ready: Date.parse(data.ready) || Date.now() + DEV_HOURS * 3600000, charged: !!data.charged };
  }
  async rush(roll) {
    if (!(await this._ready())) return { error: 'network' };
    const { data, error } = await this.client.rpc('camera_rush', { p_roll: roll });
    const e = this._err(error);
    if (e) return { error: e };
    return data === 'ok' ? { ok: true } : { error: data || 'network' };
  }
  async pickup(roll) {
    const { data, error } = await this.client.rpc('camera_pickup', { p_roll: roll });
    const e = this._err(error);
    if (e) return { error: e };
    return data === 'ok' ? { ok: true } : { error: data || 'network' };
  }
  async album() {
    const { data, error } = await this.client.rpc('camera_album');
    const e = this._err(error);
    if (e) return { error: e };
    if (!data || data.status !== 'ok') return { error: data?.status || 'network' };
    return {
      max: Number(data.max) || ALBUM_MAX, now: Date.parse(data.now) || Date.now(),
      photos: (data.photos || []).map((p) => ({ id: p.id, roll: p.roll, kind: p.kind, look: p.look, at: Date.parse(p.at) || 0, ready: !!p.ready, src: this.pending(p.id) || this.url(p.file || p.id, p.owner || this.uid), owner: p.owner || this.uid, file: p.file || p.id, ...(p.from != null ? { from: String(p.from), isNew: !!p.new } : {}) })),
      rolls: (data.rolls || []).map((r) => ({ id: r.id, kind: r.kind, shots: r.shots | 0, used: r.used | 0, sent: !!r.sent, readyAt: r.ready_at ? Date.parse(r.ready_at) : 0 })),
    };
  }
  async remove(id) {
    const { data, error } = await this.client.rpc('camera_delete', { p_id: id });
    if (this._err(error) || data !== 'ok') return false;
    // (the row is gone either way; the server keeps the file while a friend's album still shows it,
    // and a copy given to me has no file of mine: nothing goes then)
    this.client.storage.from('photos').remove([`${this.uid}/${id}.jpg`]).catch(() => {});
    this._keep(this._pending().filter((p) => p.id !== id));
    return true;
  }
  async give({ id, photo, friend }) {
    const { data, error } = await this.client.rpc('camera_give', { p_id: id, p_photo: photo, p_friend: friend });
    const e = this._err(error);
    if (e) return { error: e };
    // (msg: the line it left in our talk, once 233 SQL is in)
    return data?.status === 'ok' ? { ok: true, ...(data.msg ? { msg: data.msg } : {}) } : { error: data?.status || 'network' };
  }
  srcOf(key) { const [owner, file] = String(key).split('/'); return owner && file ? this.url(file, owner) : null; }
}

// ---------- How a print looks ----------
// The Pro's filters (Yozi 2026-11-30). On RGBA pixels, in place.
//   sat: colour (1 = as it is), con: contrast, tint: [r, g, b] multiplied
//   in, fade: lifted blacks, grain: film grain, vig: a dark edge.
// css: nearly the same in the viewfinder (a CSS filter on the game's view).
export const LOOKS = {
  none: { sat: 1.05, con: 1.04, tint: [1, 1, 1], fade: 0, grain: 0, vig: 0.1, css: '' },
  bw: { sat: 0, con: 1.18, tint: [1, 1, 1], fade: 0.02, grain: 0.03, vig: 0.25, css: 'grayscale(1) contrast(1.18)' },
  film: { sat: 0.85, con: 0.96, tint: [1.06, 1, 0.88], fade: 0.06, grain: 0.035, vig: 0.3, css: 'sepia(0.28) saturate(0.95) contrast(0.96) brightness(1.03)' },
  vivid: { sat: 1.5, con: 1.14, tint: [1, 1, 1], fade: 0, grain: 0, vig: 0.12, css: 'saturate(1.5) contrast(1.14)' },
  cool: { sat: 1.05, con: 1.06, tint: [0.9, 1, 1.14], fade: 0.01, grain: 0, vig: 0.18, css: 'saturate(1.05) contrast(1.06) hue-rotate(-12deg) brightness(1.02)' },
  sunset: { sat: 1.2, con: 1.05, tint: [1.14, 0.98, 0.82], fade: 0.02, grain: 0, vig: 0.22, css: 'sepia(0.35) saturate(1.5) contrast(1.05)' },
  // Four more (Yozi 2026-12-24).
  pastel: { sat: 0.8, con: 0.86, tint: [1.05, 1, 1.04], fade: 0.14, grain: 0, vig: 0.06, css: 'saturate(0.8) contrast(0.86) brightness(1.12)' },
  noir: { sat: 0, con: 1.45, tint: [1, 1, 1], fade: 0, grain: 0.05, vig: 0.5, css: 'grayscale(1) contrast(1.45) brightness(0.95)' },
  retro: { sat: 1.15, con: 1.1, tint: [1.1, 1.0, 0.8], fade: 0.09, grain: 0.03, vig: 0.34, css: 'sepia(0.45) saturate(1.3) contrast(1.1) hue-rotate(-8deg)' },
  mint: { sat: 0.95, con: 1.02, tint: [0.92, 1.07, 1.02], fade: 0.05, grain: 0, vig: 0.14, css: 'saturate(0.95) contrast(1.02) hue-rotate(18deg) brightness(1.03)' },
};
// The Pro's fine tuning (Yozi 2026-12-24), each from -1 to 1 with 0 as the
// filter left alone: bri (brightness), con (contrast), warm (colour
// temperature), sat (colour). blur is the background's, 0 to 1 (bokeh below).
export const ADJUST = ['bri', 'con', 'warm', 'sat'];
const one = (v) => (Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) : 0);
export function adjusted(look, a) {
  if (!a) return look;
  const bri = one(a.bri), con = one(a.con), warm = one(a.warm), sat = one(a.sat);
  if (!bri && !con && !warm && !sat) return look;
  const css = [look.css, `brightness(${(1 + 0.4 * bri).toFixed(2)})`, `contrast(${(1 + 0.35 * con).toFixed(2)})`, `saturate(${(1 + 0.6 * sat).toFixed(2)})`,
    warm > 0 ? `sepia(${(0.5 * warm).toFixed(2)})` : warm < 0 ? `hue-rotate(${Math.round(20 * warm)}deg)` : ''].filter(Boolean).join(' ');
  return { ...look, bri: (look.bri ?? 1) * (1 + 0.4 * bri), con: look.con * (1 + 0.35 * con), sat: look.sat * (1 + 0.6 * sat),
    tint: [look.tint[0] * (1 + 0.22 * warm), look.tint[1], look.tint[2] * (1 - 0.22 * warm)], css };
}

// A blurred background (the Pro's, Yozi 2026-12-24). data: RGBA pixels, in
// place; depth: how far each pixel is (metres, one a pixel); strength 0 to
// 1. What is as far as the middle of the picture stays sharp, and the
// further a thing is from that distance the more it blurs. A sharp pixel
// is left out of its neighbours' blur, so the one in focus has no glow.
export function focusDepth(depth, w, h) {
  const near = [], cx = w >> 1, cy = h >> 1;
  for (let y = cy - 2; y <= cy + 2; y++) for (let x = cx - 2; x <= cx + 2; x++) if (x >= 0 && y >= 0 && x < w && y < h) near.push(depth[y * w + x]);
  near.sort((a, b) => a - b);
  return near[near.length >> 1] || 1;
}
export const blurAt = (z, focus) => Math.max(0, Math.min(1, (Math.abs(1 - focus / Math.max(z, 0.01)) - 0.12) * 1.8));
function boxBlur(src, wt, w, h, r) { // weighted, both ways; src: Float32 r,g,b a pixel (times its weight)
  const n = w * h, tmp = new Float32Array(n * 3), tw = new Float32Array(n), out = new Float32Array(n * 3), ow = new Float32Array(n);
  const pass = (a, aw, b, bw, len, lines, step, lineStep) => {
    for (let l = 0; l < lines; l++) {
      let sr = 0, sg = 0, sb = 0, sw = 0;
      const at = (i) => l * lineStep + i * step;
      for (let i = -r; i <= r; i++) { const k = at(Math.max(0, Math.min(len - 1, i))); sr += a[k * 3]; sg += a[k * 3 + 1]; sb += a[k * 3 + 2]; sw += aw[k]; }
      for (let i = 0; i < len; i++) {
        const k = at(i);
        b[k * 3] = sr; b[k * 3 + 1] = sg; b[k * 3 + 2] = sb; bw[k] = sw;
        const add = at(Math.min(len - 1, i + r + 1)), sub = at(Math.max(0, i - r));
        sr += a[add * 3] - a[sub * 3]; sg += a[add * 3 + 1] - a[sub * 3 + 1]; sb += a[add * 3 + 2] - a[sub * 3 + 2]; sw += aw[add] - aw[sub];
      }
    }
  };
  pass(src, wt, tmp, tw, w, h, 1, w);
  pass(tmp, tw, out, ow, h, w, w, 1);
  return [out, ow];
}
export function bokeh(data, w, h, depth, strength, focus) {
  const s = Math.max(0, Math.min(1, strength || 0));
  if (!s || !depth || depth.length < w * h) return data;
  focus ??= focusDepth(depth, w, h);
  const n = w * h, coc = new Float32Array(n), col = new Float32Array(n * 3), wt = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const c = blurAt(depth[i], focus) * s, k = c + 0.02; // (a sharp pixel hardly counts in a blur)
    coc[i] = c; wt[i] = k;
    col[i * 3] = data[i * 4] * k; col[i * 3 + 1] = data[i * 4 + 1] * k; col[i * 3 + 2] = data[i * 4 + 2] * k;
  }
  const R = Math.max(1, Math.round(w * 0.016));
  const [a, aw] = boxBlur(col, wt, w, h, Math.max(1, R >> 1)), [b, bw] = boxBlur(a, aw, w, h, R);
  for (let i = 0; i < n; i++) {
    const c = coc[i];
    if (c <= 0.001) continue;
    for (let k = 0; k < 3; k++) {
      const sharp = data[i * 4 + k], m = a[i * 3 + k] / aw[i], f = b[i * 3 + k] / bw[i];
      data[i * 4 + k] = c < 0.5 ? sharp + (m - sharp) * c * 2 : m + (f - m) * (c - 0.5) * 2;
    }
  }
  return data;
}
export const LOOK_IDS = Object.keys(LOOKS);
// What each camera's own print looks like (not a choice).
export const CAMERA_LOOK = {
  disp: { sat: 0.9, con: 1, tint: [1.07, 1.02, 0.92], fade: 0.06, grain: 0.04, vig: 0.28, css: 'sepia(0.3) saturate(0.9) contrast(0.95)' },
  insta: { sat: 0.92, con: 0.94, tint: [1.02, 1.01, 0.95], fade: 0.08, grain: 0.02, vig: 0.2, css: 'saturate(0.92) contrast(0.94) brightness(1.05)' },
};
export function applyLook(data, w, h, look, rnd = Math.random) {
  const { sat, con, tint, fade, grain, vig, bri = 1 } = look;
  const cx = w / 2, cy = h / 2, r2 = cx * cx + cy * cy;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      let r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255;
      const l = 0.3 * r + 0.59 * g + 0.11 * b;
      r = l + (r - l) * sat; g = l + (g - l) * sat; b = l + (b - l) * sat;
      r = ((r - 0.5) * con + 0.5) * bri; g = ((g - 0.5) * con + 0.5) * bri; b = ((b - 0.5) * con + 0.5) * bri;
      r = fade + r * tint[0] * (1 - fade); g = fade + g * tint[1] * (1 - fade); b = fade + b * tint[2] * (1 - fade);
      const dx = x - cx, dy = y - cy;
      const v = (1 - vig * Math.pow((dx * dx + dy * dy) / r2, 1.3)) * 255, n = grain ? (rnd() - 0.5) * grain * 255 : 0;
      data[i] = Math.max(0, Math.min(255, r * v + n));
      data[i + 1] = Math.max(0, Math.min(255, g * v + n));
      data[i + 2] = Math.max(0, Math.min(255, b * v + n));
      data[i + 3] = 255;
    }
  }
  return data;
}

// The viewfinder's zoom: the lens angle for a zoom of z from the game's own
// angle (degrees), and the angle of the part of the screen that is the
// photo (frac: the frame's height over the screen's).
export const zoomFov = (base, z) => (2 * Math.atan(Math.tan((base * Math.PI) / 360) / z) * 180) / Math.PI;
export const frameFov = (fov, frac) => (2 * Math.atan(Math.tan((fov * Math.PI) / 360) * frac) * 180) / Math.PI;
// The biggest w:h frame in a screen, with room round it: [width, height] px.
export function frameSize(sw, sh, w, h, pad = 0.82) {
  const k = Math.min((sw * pad) / w, (sh * pad) / h);
  return [Math.round(w * k), Math.round(h * k)];
}
