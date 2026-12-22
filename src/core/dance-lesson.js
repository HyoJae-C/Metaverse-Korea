// Modu Dance Academy's rules (game/dance-academy.js): the moves and their
// prices, the lesson's beat check, and who keeps what you paid for: the
// server when signed in (supabase/095_dance.sql), this browser otherwise.
// Loaded with the academy, not in the first download.
import { DANCE_IDS, DANCE_MOVES, DANCE_LEVEL, danceDays } from './dance-moves.js';
import { danceProgress, setDanceProgress } from './dance-slots.js';
import { kstDay } from './country.js';

export { DANCE_LEVEL, danceDays };
// The price of each level. The server has its own copy of the prices
// (dance_prices) and charges those. Paid once; then a lesson a day until
// the move's days are done (dance-moves.js LEVEL_DAYS).
export const LEVEL_PRICE = { 1: 50000, 2: 100000, 3: 200000 };
export const DANCE_PRICE = Object.fromEntries(DANCE_IDS.map((m) => [m, LEVEL_PRICE[DANCE_LEVEL[m]]]));
// The moves taught for now, one per level (Yozi 2026-12-03); the other
// five are made and wait (the server's dance_prices.on_sale says the same).
export const DANCE_OPEN = ['step', 'wave', 'spin'];

// A lesson: the teacher shows the move for WATCH beats, then you dance it
// for TURN beats, tapping on each beat. PASS taps on the beat learn it.
export const LESSON = { WATCH: 8, TURN: 8, PASS: 6, WINDOW: 0.25 }; // WINDOW: how far off the beat a tap may be, in beats

// A tap at musical position pos (beats, with the fraction) in a lesson whose
// turn starts at beat `from`: the beat it lands on (0..TURN-1), or -1 when
// it's off the beat or outside the turn.
export function judgeTap(pos, from, { TURN, WINDOW } = LESSON) {
  const n = Math.round(pos);
  if (Math.abs(pos - n) > WINDOW) return -1;
  const i = n - from;
  return i >= 0 && i < TURN ? i : -1;
}

// The lesson's score: beats hit, less one for each extra tap off the beat
// (so tapping non-stop doesn't pass), never below 0.
export const lessonScore = (hits, off) => Math.max(0, hits - off);

// What happens to a beat: 'hit' (tapped on it), 'miss' (gone by untapped)
// or null (still coming).
export const beatState = (i, hits, pos, from) => (hits.has(i) ? 'hit' : pos > from + i + LESSON.WINDOW ? 'miss' : null);

// Moves as { move: { paid, days, need, today } } (today: today's lesson is
// done) and the prices, from either keeper. pass(move) → { move, days, need }
// or error 'today' (one lesson a day), 'unpaid'.
const known = (m) => !!DANCE_MOVES[m];
const entry = (m, days, today) => ({ paid: true, days, need: danceDays(m), today: !!today });

// Signed out (or no server): the wallet in this browser pays; the moves
// are kept in mk.danceOwned (paid), mk.dances (days) and mk.danceLast (the
// Korean day of each move's last lesson).
export class LocalDance {
  constructor(wallet, storage = globalThis.localStorage, now = () => Date.now()) {
    Object.assign(this, { wallet, storage, now });
    this.shared = false;
  }
  _get(k, d) { try { return JSON.parse(this.storage?.getItem(k) || 'null') ?? d; } catch { return d; } }
  _set(k, v) { try { this.storage?.setItem(k, JSON.stringify(v)); } catch { /* storage blocked */ } }
  _paid() { const v = this._get('mk.danceOwned', []); return Array.isArray(v) ? v.filter(known) : []; }
  async mine() {
    const days = danceProgress(this.storage), last = this._get('mk.danceLast', {}), today = kstDay(this.now());
    const moves = {};
    for (const m of new Set([...this._paid(), ...Object.keys(days)])) moves[m] = entry(m, days[m] || 0, last[m] === today);
    return { open: true, moves, prices: Object.fromEntries(DANCE_OPEN.map((m) => [m, DANCE_PRICE[m]])) };
  }
  // note: the receipt line ({ k, v }). Asks first (wallet.spend's question).
  async buy(move, note) {
    if (!known(move) || !DANCE_OPEN.includes(move)) return { error: 'move' };
    if (this._paid().includes(move)) return { error: 'owned' };
    const price = DANCE_PRICE[move];
    if (price > this.wallet.coins) return { error: 'poor' };
    if (!this.wallet.spend(price, note)) return { error: this.wallet.justDeclined ? 'declined' : 'poor' };
    this._set('mk.danceOwned', [...this._paid(), move]);
    return { move, price };
  }
  async pass(move) {
    if (!this._paid().includes(move)) return { error: 'unpaid' };
    const p = danceProgress(this.storage), last = this._get('mk.danceLast', {}), today = kstDay(this.now());
    const need = danceDays(move);
    if ((p[move] || 0) >= need) return { move, days: need, need };
    if (last[move] === today) return { error: 'today' };
    p[move] = (p[move] || 0) + 1;
    this._set('mk.danceLast', { ...last, [move]: today });
    setDanceProgress(p, this.storage);
    return { move, days: p[move], need };
  }
}

// (operators) a move mastered at once, every day done, for testing.
LocalDance.prototype.master = async function (move) {
  if (!known(move)) return { error: 'move' };
  const need = danceDays(move);
  if (!this._paid().includes(move)) this._set('mk.danceOwned', [...this._paid(), move]);
  setDanceProgress({ ...danceProgress(this.storage), [move]: need }, this.storage);
  return { move, days: need, need };
};

// Signed in: the server pays and keeps the receipt (supabase/095_dance.sql).
export class SupabaseDance {
  constructor(cloud, wallet, storage = globalThis.localStorage) {
    Object.assign(this, { cloud, wallet, storage });
    this.shared = true;
  }
  _sf() { return (this.wallet.server && this.wallet._sf?.()) || 1; } // won per server unit
  async _call(fn, args) {
    try {
      const { data, error } = await this.cloud.client.rpc(fn, args);
      if (error) return { error: error.code === 'PGRST202' || error.code === '42P01' || /does not exist|schema cache|could not find/i.test(error.message || '') ? 'missing' : 'network' };
      if (!data || data.status !== 'ok') return { ...(data || {}), error: data?.status || 'network' };
      return data;
    } catch { return { error: 'network' }; }
  }
  async mine() {
    const d = await this._call('dance_mine', {});
    if (d.error) return d;
    const moves = {};
    for (const r of d.moves || []) if (known(r.move)) moves[r.move] = entry(r.move, Number(r.days) || 0, r.today);
    const prices = {}; // (only the moves taught now: dance_prices.on_sale)
    for (const p of d.prices || []) if (known(p.move)) prices[p.move] = (Number(p.price) || 0) * this._sf();
    // The server's word is what this browser shows on the wheel.
    setDanceProgress(Object.fromEntries(Object.entries(moves).map(([m, e]) => [m, e.days])), this.storage);
    return { open: d.open !== false, moves, prices };
  }
  // op: a fresh id for this payment (a retry with the same op pays once).
  async buy(move, note, op) {
    if (this.wallet.server && !(await this.wallet.flush())) return { error: 'network' }; // (what I earned or spent just now reaches the server first)
    const d = await this._call('dance_buy', { p_op: op, p_move: move });
    if (d.error) return d;
    const price = (Number(d.price) || 0) * this._sf();
    if (this.wallet.server && d.ver != null) this.wallet.charged(price, d, note);
    else this.wallet.take?.(price, note);
    return { move, price };
  }
  async master(move) {
    const d = await this._call('dance_master', { p_move: move });
    if (d.error) return d;
    const days = Number(d.days) || danceDays(move);
    setDanceProgress({ ...danceProgress(this.storage), [move]: days }, this.storage);
    return { move, days, need: days };
  }
  async pass(move) {
    const d = await this._call('dance_pass', { p_move: move });
    if (d.error) return d;
    const days = Number(d.days) || 0;
    setDanceProgress({ ...danceProgress(this.storage), [move]: days }, this.storage);
    return { move, days, need: Number(d.need) || danceDays(move) };
  }
}
