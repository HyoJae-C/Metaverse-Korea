// Escape rooms (방탈출): the rules, and where a game is kept. The first
// room is the Euljiro basement, a closed print shop (core/escape-press.js,
// game/escape-room.js). One to four players, 20 minutes, four stages:
//   0  the type case: four pieces of type, each a digit with a dot of ink,
//      and a card with the inks in the order to read them → 4 digits
//   1  three colour plates over a 3 × 3 grid → the cells all three cover
//   2  two levers, pulled together (alone: one after the other, quickly)
//   3  five proof sheets on the drying line, each an arrow and a page
//      number → the arrows in page order
// A team's clues are dealt out between its members (piece i is member
// i mod n's; the order card is the last member's), so they have to talk.
//
// Signed in, the server makes the answers, deals the clues and judges every
// try (supabase/116_escape.sql: the browser never holds an answer it could
// not see). LocalEscape is the same game with no server: alone, and nothing
// is kept from it (no keepsake, no record).
//
// Not in the first download: it comes with game/escape-room.js.

export const ESCAPE = { fee: 5000, mins: 20, hints: 3, max: 4, waitMs: 2000, leverMs: 3000, soloLeverMs: 15000 };
export const ESCAPE_ROOMS = { press: { store: 'eulji-press-escape', item: 'escape-press-proof' } };
export const INKS = ['red', 'blue', 'yellow', 'green'];
export const INK_COLOR = { red: '#e5484d', blue: '#3b82f6', yellow: '#f5c518', green: '#30a46c' };
export const DIRS = ['⬆', '➡', '⬇', '⬅']; // 0 up, 1 right, 2 down, 3 left
export const PLATE_COLOR = ['#22b8cf', '#e64980', '#fcc419']; // cyan, magenta, yellow
export const LOCK_STAGES = [0, 1, 3];

const shuffle = (a, rnd) => {
  const out = [...a];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

// A team's answers (the server's are made the same way: escape_make).
export function makePuzzle(rnd = Math.random) {
  const inks = shuffle(INKS, rnd);
  const types = inks.map((ink) => ({ ink, digit: Math.floor(rnd() * 10) }));
  const order = shuffle(inks, rnd);
  const keep = new Set(shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8], rnd).slice(0, 3));
  const plates = [0, 0, 0];
  for (let i = 0; i < 9; i++) {
    const r = keep.has(i) ? 7 : [0, 1, 2, 4, 3, 5, 6][Math.floor(rnd() * 7)]; // (never all three by chance)
    for (let j = 0; j < 3; j++) if ((r >> j) & 1) plates[j] |= 1 << i;
  }
  const pages = shuffle([1, 2, 3, 4, 5], rnd);
  const sheets = pages.map((page) => ({ page, dir: Math.floor(rnd() * 4) }));
  return { types, order, plates, sheets };
}

// The right answer of a lock stage, as it is sent.
export function answerOf(p, stage) {
  if (stage === 0) return p.order.map((ink) => p.types.find((x) => x.ink === ink).digit).join('');
  if (stage === 1) return String(p.plates[0] & p.plates[1] & p.plates[2]);
  if (stage === 3) return [...p.sheets].sort((a, b) => a.page - b.page).map((s) => s.dir).join('');
  return null;
}

// My pieces of a stage's clue: member `me` of n (away: members whose
// pieces everyone sees). A piece that is not mine is null.
export function cluesFor(p, stage, me, n, away = []) {
  const mine = (i) => i % n === me || away.includes(i % n);
  if (stage === 0) return { types: p.types.map((x, i) => (mine(i) ? x : null)), order: mine(n - 1) ? p.order : null };
  if (stage === 1) return { plates: p.plates.map((x, i) => (mine(i) ? x : null)) };
  if (stage === 3) return { sheets: p.sheets.map((x, i) => (mine(i) ? x : null)) };
  return {};
}

export const starsFor = (hints) => Math.max(1, 3 - hints);
export const clockText = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

// A game with no server: alone, in this browser. The same answers come
// back as the server's would (the shape of escape_state's reply).
export class LocalEscape {
  constructor(wallet, { now = () => Date.now(), rnd = Math.random } = {}) {
    Object.assign(this, { wallet, now, rnd });
    this.shared = false;
    this.run = null;
  }
  _view() {
    const r = this.run;
    if (!r) return null;
    if (r.state === 'playing' && this.now() >= r.endsAt) r.state = 'fail';
    return {
      id: r.id, room: r.room, state: r.state, leader: true, me: 0, quit: false, paid: true, names: [''], n: 1,
      stage: r.stage, hints: r.hints, hint_max: ESCAPE.hints, hinted: [...r.hinted], ends_at: r.endsAt,
      wait_ms: Math.max(0, r.waitUntil - this.now()),
      levers: r.leverAt.map((at) => at != null && this.now() - at < ESCAPE.soloLeverMs),
      clue: r.state === 'playing' ? cluesFor(r.puz, r.stage, 0, 1) : null,
      result: r.state === 'clear' ? { ms: r.ms, stars: starsFor(r.hints), hints: r.hints, team: 1, first: false } : null,
    };
  }
  async state() {
    return { open: true, local: true, fee: ESCAPE.fee, mins: ESCAPE.mins, now: this.now(), cleared: false, best_ms: null, lobbies: [], run: this._view() };
  }
  async open(room) {
    this.run = { id: 'local', room, state: 'lobby', stage: 0, hints: 0, hinted: [], endsAt: 0, waitUntil: 0, leverAt: [null, null] };
    return { run: 'local' };
  }
  async join() { return { error: 'gone' }; }
  async leave() {
    if (this.run?.state === 'playing') this.run.state = 'fail';
    else this.run = null;
    return {};
  }
  async begin(_op, _run, note) {
    const r = this.run;
    if (!r || r.state !== 'lobby') return { error: 'gone' };
    if (this.wallet.coins < ESCAPE.fee) return { error: 'poor' };
    this.wallet.take(ESCAPE.fee, note);
    Object.assign(r, { state: 'playing', puz: makePuzzle(this.rnd), stage: 0, hints: 0, hinted: [], startedAt: this.now(), endsAt: this.now() + ESCAPE.mins * 60000, waitUntil: 0, tries: 0, leverAt: [null, null] });
    return { run: r.id, price: ESCAPE.fee };
  }
  async enter() { return { price: 0 }; }
  _playing() {
    const r = this.run;
    if (!r || r.state !== 'playing') return null;
    if (this.now() >= r.endsAt) { r.state = 'fail'; return null; }
    return r;
  }
  async tryLock(_run, answer) {
    const r = this._playing();
    if (!r) return { error: 'gone' };
    if (!LOCK_STAGES.includes(r.stage)) return { error: 'stage' };
    if (this.now() < r.waitUntil) return { error: 'wait', wait_ms: r.waitUntil - this.now() };
    if (String(answer) === answerOf(r.puz, r.stage)) {
      r.stage += 1;
      if (r.stage === 4) { r.state = 'clear'; r.ms = this.now() - r.startedAt; }
      return { right: true, stage: r.stage };
    }
    r.tries += 1;
    const wait = r.tries % 5 === 0 ? 10000 : ESCAPE.waitMs;
    r.waitUntil = this.now() + wait;
    return { right: false, stage: r.stage, wait_ms: wait };
  }
  async lever(_run, i) {
    const r = this._playing();
    if (!r) return { error: 'gone' };
    if (r.stage !== 2) return { error: 'stage' };
    r.leverAt[i] = this.now();
    const open = r.leverAt.every((at) => at != null) && Math.abs(r.leverAt[0] - r.leverAt[1]) <= ESCAPE.soloLeverMs;
    if (open) r.stage = 3;
    return { open, stage: r.stage, ms: ESCAPE.soloLeverMs, two: false };
  }
  async hint() {
    const r = this._playing();
    if (!r) return { error: 'gone' };
    if (r.hinted.includes(r.stage)) return { stage: r.stage, hints: r.hints };
    if (r.hints >= ESCAPE.hints) return { error: 'none' };
    r.hints += 1;
    r.hinted.push(r.stage);
    return { stage: r.stage, hints: r.hints };
  }
}

// The server's game (supabase/116_escape.sql).
export class SupabaseEscape {
  constructor(cloud, wallet) {
    Object.assign(this, { cloud, wallet });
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
  async state(room, run = null) {
    const d = await this._call('escape_state', { p_room: room, p_run: run });
    if (d.error) return d;
    return { ...d, fee: (Number(d.fee) || 0) * this._sf() };
  }
  open(room) { return this._call('escape_open', { p_room: room }); }
  join(run) { return this._call('escape_join', { p_run: run }); }
  leave(run) { return this._call('escape_leave', { p_run: run }); }
  async _paid(fn, op, run, note) {
    if (this.wallet.server && !(await this.wallet.flush())) return { error: 'network' }; // (what I earned or spent just now reaches the server first)
    const d = await this._call(fn, { p_op: op, p_run: run });
    if (d.error) return d;
    const price = (Number(d.price) || 0) * this._sf();
    if (price > 0) {
      if (this.wallet.server && d.ver != null) this.wallet.charged(price, d, note);
      else this.wallet.take?.(price, note);
    }
    return { ...d, price };
  }
  begin(op, run, note) { return this._paid('escape_begin', op, run, note); }
  enter(op, run, note) { return this._paid('escape_enter', op, run, note); }
  tryLock(run, answer) { return this._call('escape_try', { p_run: run, p_answer: String(answer) }); }
  lever(run, i) { return this._call('escape_lever', { p_run: run, p_i: i }); }
  hint(run) { return this._call('escape_hint', { p_run: run }); }
}
