// Modu Dance Academy's rules (game/dance-academy.js): the moves and their
// prices, the lesson's beat check, and who keeps what you paid for: the
// server when signed in (supabase/095_dance.sql), this browser otherwise.
// Loaded with the academy, not in the first download.
import { DANCE_IDS, DANCE_MOVES } from './dance-moves.js';
import { learnedDances, setLearnedDances } from './dance-slots.js';

// level 1 입문 (starter), 2 중급, 3 고급. The server has its own copy of the
// prices (dance_prices) and charges those.
export const DANCE_LEVEL = { step: 1, pump: 1, heart: 1, wave: 2, star: 2, shimmy: 2, spin: 3, freeze: 3 };
export const LEVEL_PRICE = { 1: 50000, 2: 100000, 3: 200000 };
export const DANCE_PRICE = Object.fromEntries(DANCE_IDS.map((m) => [m, LEVEL_PRICE[DANCE_LEVEL[m]]]));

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

// Moves as { move: { paid, passed } } and the prices, from either keeper.
const known = (m) => !!DANCE_MOVES[m];

// Signed out (or no server): the wallet in this browser pays, and the
// moves are kept in mk.danceOwned (paid) and mk.dances (learned).
export class LocalDance {
  constructor(wallet, storage = globalThis.localStorage) {
    Object.assign(this, { wallet, storage });
    this.shared = false;
  }
  _paid() {
    try { const v = JSON.parse(this.storage?.getItem('mk.danceOwned') || '[]'); return Array.isArray(v) ? v.filter(known) : []; } catch { return []; }
  }
  async mine() {
    const passed = new Set(learnedDances(this.storage));
    const moves = {};
    for (const m of new Set([...this._paid(), ...passed])) moves[m] = { paid: true, passed: passed.has(m) };
    return { open: true, moves, prices: { ...DANCE_PRICE } };
  }
  // note: the receipt line ({ k, v }). Asks first (wallet.spend's question).
  async buy(move, note) {
    if (!known(move)) return { error: 'move' };
    if (this._paid().includes(move)) return { error: 'owned' };
    const price = DANCE_PRICE[move];
    if (price > this.wallet.coins) return { error: 'poor' };
    if (!this.wallet.spend(price, note)) return { error: this.wallet.justDeclined ? 'declined' : 'poor' };
    try { this.storage?.setItem('mk.danceOwned', JSON.stringify([...this._paid(), move])); } catch { /* storage blocked */ }
    return { move, price };
  }
  async pass(move) {
    if (!this._paid().includes(move)) return { error: 'unpaid' };
    setLearnedDances([...learnedDances(this.storage), move], this.storage);
    return { move };
  }
}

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
    for (const r of d.moves || []) if (known(r.move)) moves[r.move] = { paid: true, passed: !!r.passed };
    const prices = { ...DANCE_PRICE };
    for (const p of d.prices || []) if (known(p.move)) prices[p.move] = (Number(p.price) || 0) * this._sf();
    // The server's word is what this browser shows on the wheel.
    setLearnedDances(Object.keys(moves).filter((m) => moves[m].passed), this.storage);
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
  async pass(move) {
    const d = await this._call('dance_pass', { p_move: move });
    if (d.error) return d;
    setLearnedDances([...learnedDances(this.storage), move], this.storage);
    return { move };
  }
}
